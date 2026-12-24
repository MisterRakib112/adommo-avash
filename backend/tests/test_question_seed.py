"""The questions of seed/questions.json and the migration that put them on the live site."""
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
from questions.models import Question
from questions.seed import FILE
from questions.serializers import QuestionSerializer

from .test_api import ADMIN, Base

FIGURE = re.compile(r"!\[[^\]]+\]\((/question-figures/[\w/.-]+)\)")


class SeedQuestionTests(Base):
    def test_every_question_passes_the_rules_of_the_form(self):
        context = {"request": SimpleNamespace(user=User.objects.get(phone=ADMIN[0]))}
        for q in Question.objects.filter(created_by=None).select_related("subject").prefetch_related("options"):
            form = QuestionSerializer(data=QuestionSerializer(q).data, context=context)
            self.assertTrue(form.is_valid(), (q.text, form.errors))

    def test_every_figure_exists(self):
        found = FIGURE.findall(FILE.read_text(encoding="utf-8"))
        self.assertEqual(FILE.read_text(encoding="utf-8").count("!["), len(found))
        for path in found:
            self.assertTrue(Path(settings.BASE_DIR).parent.joinpath("public", path[1:]).is_file(), path)

    def test_bank_shows_them_in_the_order_of_the_file(self):
        self.login(ADMIN)
        rows = self.client.get("/api/questions/?version=bn").json()
        self.assertEqual([q["text"] for q in rows], [q["text"] for q in json.loads(FILE.read_text(encoding="utf-8"))])


class ReplaceDemoTests(Base):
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
        self.assertEqual(new.count(), len(json.loads(FILE.read_text(encoding="utf-8"))))
        self.assertEqual(set(Question.objects.exclude(id__in=new).values_list("id", flat=True)), own | {demo[0].id})
