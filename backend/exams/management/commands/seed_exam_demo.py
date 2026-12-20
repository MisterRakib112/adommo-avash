"""python manage.py seed_exam_demo [--minutes 10]

Made-up exams for the demo students: finished ones with marks, one that is running now and one for tomorrow.
Run it after seed_demo and seed_activity_demo. Running it again makes the exams new.
Only works on a local SQLite database, so it can never reach the live one.
"""
import random
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from django.utils import timezone

from academics.models import Batch, Subject
from accounts.models import StudentProfile, User
from exams.models import Exam, ExamAnswer, ExamAttempt, ExamQuestion
from questions.models import McqOption, Question

CHAPTER = "Demo sums"
MATES = ["Arif Demo", "Bithi Demo", "Chanchal Demo", "Dola Demo", "Emon Demo", "Faria Demo"]
# (title, kind, days ago, questions)
FINISHED = [("Demo monthly test", "monthly", 20, 12), ("Demo weekly test 1", "weekly", 13, 10),
            ("Demo weekly test 2", "weekly", 6, 10), ("Demo daily test 1", "daily", 2, 8),
            ("Demo daily test 2", "daily", 1, 8), ("Demo daily test 3", "daily", 0, 8)]


class Command(BaseCommand):
    help = "Made-up exams, marks and ranks for the demo students (SQLite only)."

    def add_arguments(self, parser):
        parser.add_argument("--minutes", type=int, default=10, help="how long the running exam lasts")

    @transaction.atomic
    def handle(self, *args, minutes, **options):
        if connection.vendor != "sqlite":
            raise CommandError("This only runs on a local SQLite database. Nothing was changed.")
        old = Exam.objects.filter(title__startswith="Demo ")
        ExamAttempt.objects.filter(exam__in=old).delete()
        old.delete()
        Question.objects.filter(chapter=CHAPTER).delete()
        now = timezone.now()
        students = User.objects.filter(role=User.Role.STUDENT, phone__startswith="017000000")
        students.update(date_joined=now - timedelta(days=60))
        subject = Subject.objects.get(name="Higher Math")
        groups = Batch.objects.filter(students__user__in=students).order_by().values_list("level", "version").distinct()
        for number, (level, version) in enumerate(sorted(groups)):
            batches = Batch.objects.filter(level=level, version=version, is_active=True)
            for i, name in enumerate(MATES):
                mate, _ = User.objects.get_or_create(phone=f"0180000{number}{i:03}", defaults={"name": name, "password": "!"})
                StudentProfile.objects.get_or_create(user=mate, defaults={"batch": batches[i % len(batches)]})
            questions = [self.question(level, version, subject, a, a + 5) for a in range(4, 38)]

            # The running and the next exam have their own questions, or the old results would hide the answers to them
            def exam(title, kind, start_at, length, count, first=0):
                row = Exam.objects.create(title=title, kind=kind, version=version, level=level, subject=subject, start_at=start_at,
                                          duration_minutes=length, status="published", published_at=start_at - timedelta(days=2))
                row.batches.set(batches)
                ExamQuestion.objects.bulk_create([ExamQuestion(exam=row, question=q, order=n) for n, q in enumerate(questions[first:first + count], 1)])
                return row

            for title, kind, ago, count in FINISHED:
                self.take(exam(title, kind, now - timedelta(days=ago, hours=1), 20, count), batches)
            exam("Demo exam not taken", "daily", now - timedelta(days=3), 20, 8)
            exam("Demo running test", "daily", now - timedelta(minutes=1), minutes + 1, 12, first=12)
            exam("Demo test tomorrow", "weekly", now + timedelta(days=1), 30, 10, first=24)
        self.stdout.write(self.style.SUCCESS(f"Demo exams made. The running one ends in {minutes} minutes."))

    def question(self, level, version, subject, a, b):
        q = Question.objects.create(version=version, level=level, category="board", subject=subject, chapter=CHAPTER,
                                    text=f"What is ${a} \\times {b}$?", explanation=f"${a} \\times {b} = {a * b}$")
        values = [a * b, a * b + a, a * b - b, a * b + 2 * a + 1]
        McqOption.objects.bulk_create([McqOption(question=q, label=x, text=f"${v}$", is_correct=v == a * b) for x, v in zip("bacd", values)])
        return q

    def take(self, exam, batches):
        rows = list(exam.exam_questions.all())
        for student in User.objects.filter(student_profile__batch__in=batches).select_related("student_profile"):
            rng = random.Random(f"{student.phone}{exam.title}")  # the same marks every time
            share = rng.uniform(0.35, 0.95)
            end = exam.start_at + timedelta(minutes=rng.randint(8, 19))
            attempt = ExamAttempt.objects.create(exam=exam, student=student, batch=student.student_profile.batch, started_at=exam.start_at,
                                                 last_saved_at=end, submitted_at=end)
            answers = [ExamAnswer(attempt=attempt, exam_question=r, chosen="b" if rng.random() < share else rng.choice("acd"), is_correct=False)
                       for r in rows if rng.random() < 0.95]
            for a in answers:
                a.is_correct = a.chosen == "b"
            ExamAnswer.objects.bulk_create(answers)
            attempt.score = sum(a.is_correct for a in answers)
            attempt.save(update_fields=["score"])
