"""The question files in seed/ and the migrations that put them on the live site."""
import json
import re
from importlib import import_module
from pathlib import Path
from types import SimpleNamespace

from django.apps import apps
from django.conf import settings
from django.utils import timezone

from academics.models import Subject
from accounts.models import User
from exams.models import Exam, ExamQuestion
from questions.models import CqPart, McqOption, Question
from questions.seed import (HSC_CIRCLE, HSC_COMPLEX_NUMBERS, HSC_ICT_NUMBER_SYSTEMS_CQ, HSC_STRAIGHT_LINE, SEED_DIR, SSC_GENERAL_MATH,
                            SSC_HIGHER_MATH)
from questions.serializers import QuestionSerializer

from .test_api import ADMIN, Base

FIGURE = re.compile(r"!\[[^\]]+\]\((/question-figures/[\w/.-]+)\)")



def rows(file):
    return json.loads((SEED_DIR / file).read_text(encoding="utf-8"))


class SeedQuestionTests(Base):
    def test_every_question_passes_the_rules_of_the_form(self):
        context = {"request": SimpleNamespace(user=User.objects.get(phone=ADMIN[0]))}
        for q in Question.objects.filter(created_by=None).select_related("subject").prefetch_related("options", "parts"):
            form = QuestionSerializer(data=QuestionSerializer(q).data, context=context)
            self.assertTrue(form.is_valid(), (q.text, form.errors))

    def test_every_figure_exists(self):
        text = "".join((SEED_DIR / file).read_text(encoding="utf-8") for file in (SSC_HIGHER_MATH, HSC_STRAIGHT_LINE, HSC_CIRCLE, HSC_COMPLEX_NUMBERS, SSC_GENERAL_MATH, HSC_ICT_NUMBER_SYSTEMS_CQ))
        found = FIGURE.findall(text)
        self.assertEqual(text.count("!["), len(found))
        for path in found:
            self.assertTrue(Path(settings.BASE_DIR).parent.joinpath("public", path[1:]).is_file(), path)

    def test_bank_shows_them_in_the_order_of_the_file(self):
        self.login(ADMIN)
        for level, expected in (("ssc", rows(SSC_GENERAL_MATH) + rows(SSC_HIGHER_MATH)), ("hsc", rows(HSC_ICT_NUMBER_SYSTEMS_CQ) + rows(HSC_COMPLEX_NUMBERS) + rows(HSC_CIRCLE) + rows(HSC_STRAIGHT_LINE))):  # newest file first
            bank = self.client.get(f"/api/questions/?version=bn&level={level}").json()
            self.assertEqual([q["text"] for q in bank], [q["text"] for q in expected])


class MigrationTests(Base):
    def test_a_chapter_adds_only_its_own_file(self):
        Question.objects.filter(level="hsc").delete()
        for add, chapter, count in (
            (import_module("questions.migrations.0003_hsc_straight_line").add_straight_line, "সরলরেখা", 284),
            (import_module("questions.migrations.0004_hsc_circle").add_circle, "বৃত্ত", 177),
            (import_module("questions.migrations.0006_hsc_complex_numbers").add_complex_numbers, "জটিল সংখ্যা", 72),
        ):
            before = set(Question.objects.values_list("id", flat=True))
            add(apps, None)
            new = Question.objects.exclude(id__in=before)
            self.assertEqual((new.count(), new.filter(level="hsc", chapter=chapter).count()), (count, count))
            self.assertEqual(McqOption.objects.filter(question__in=new, is_correct=True).count(), count)

    def test_general_math_adds_only_its_own_file(self):
        Question.objects.filter(subject__name="General Math").delete()
        before = set(Question.objects.values_list("id", flat=True))
        import_module("questions.migrations.0007_ssc_general_math").add_general_math(apps, None)
        new = Question.objects.exclude(id__in=before)
        self.assertEqual((new.count(), new.filter(level="ssc", version="bn", subject__name="General Math").count()), (450, 450))
        self.assertEqual(new.values("chapter").distinct().count(), 17)
        self.assertEqual(McqOption.objects.filter(question__in=new, is_correct=True).count(), 450)

    def test_ict_adds_only_its_own_cqs(self):
        Question.objects.filter(type="cq").delete()
        before = set(Question.objects.values_list("id", flat=True))
        import_module("questions.migrations.0009_hsc_ict_number_systems_cq").add_number_systems(apps, None)
        new = Question.objects.exclude(id__in=before)
        self.assertEqual((new.count(), new.filter(type="cq", level="hsc", version="bn", subject__name="ICT").count()), (32, 32))
        self.assertEqual(CqPart.objects.filter(question__in=new).count(), 128)

    def test_demo_questions_go_and_other_questions_stay(self):
        migration = import_module("questions.migrations.0002_replace_demo_questions")
        Question.objects.filter(created_by=None).delete()
        own = set(Question.objects.values_list("id", flat=True))
        physics = Subject.objects.get(name="Physics")
        demo = [Question.objects.create(version="en", level="ssc", category="advanced", subject=physics, chapter="Demo", text=text)
                for text in migration.DEMO]
        exam = Exam.objects.create(title="Uses one", version="en", level="ssc", subject=physics, start_at=timezone.now(), duration_minutes=10)
        ExamQuestion.objects.create(exam=exam, question=demo[0], order=1)

        migration.replace_demo(apps, None)

        new = Question.objects.filter(created_by=None).exclude(chapter="Demo")
        self.assertEqual(new.count(), len(rows(SSC_HIGHER_MATH)))
        self.assertEqual(set(Question.objects.exclude(id__in=new).values_list("id", flat=True)), own | {demo[0].id})
