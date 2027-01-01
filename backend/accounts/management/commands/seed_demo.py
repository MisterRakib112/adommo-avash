"""python manage.py seed_demo [--reset]

Fills an empty database with the demo data used in the frontend: the demo accounts,
batches, subjects, rooms, the weekly routine (published), questions and an availability request.
--reset deletes ALL existing data first. It only works on a database on this computer, so it can never empty the live one.
"""
import json
from datetime import datetime
from pathlib import Path

from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from django.utils import timezone

from academics.models import Batch, Room, Subject
from accounts.models import StudentProfile, TeacherProfile, User
from availability.models import AvailabilityRequest, AvailabilityResponse, AvailabilitySlot
from questions.models import CqPart, McqOption, Question
from questions.seed import (HSC_CIRCLE, HSC_COMPLEX_NUMBERS, HSC_ICT_NUMBER_SYSTEMS_CQ, HSC_STRAIGHT_LINE, SSC_GENERAL_MATH,
                            add_cqs, add_questions)
from routine.models import ClassSession, RoutinePublication
from routine.views import current_snapshot

SEED_DIR = Path(__file__).resolve().parents[3] / "seed"


def load(name):
    return json.loads((SEED_DIR / name).read_text(encoding="utf-8"))


def aware(text):
    return timezone.make_aware(datetime.fromisoformat(text))


class Command(BaseCommand):
    help = "Load demo data (accounts, routine, questions, availability)."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete all data first")

    @transaction.atomic
    def handle(self, *args, **options):
        if options["reset"]:
            if connection.vendor != "sqlite" and connection.settings_dict["HOST"] not in ("localhost", "127.0.0.1", "::1"):
                raise CommandError("--reset only works on a database on this computer. Nothing was changed.")
            call_command("flush", interactive=False)
        elif User.objects.exists():
            raise CommandError("The database already has users. Run with --reset to start again (this deletes all data).")

        # ---- Subjects, batches, rooms ----
        subjects = {}
        for name, ssc, hsc in [("Physics", 1, 1), ("Chemistry", 1, 1), ("Biology", 1, 1), ("Higher Math", 1, 1),
                               ("General Math", 1, 0), ("ICT", 1, 1), ("English", 1, 1)]:
            subjects[name] = Subject.objects.create(name=name, for_ssc=bool(ssc), for_hsc=bool(hsc))

        batches = {
            "hsc26-a": Batch.objects.create(name="HSC 26 - Section A", level="hsc", version="bn"),
            "hsc26-b": Batch.objects.create(name="HSC 26 - Section B", level="hsc", version="bn"),
            "hsc27-a": Batch.objects.create(name="HSC 27 - Section A", level="hsc", version="bn"),
            "ssc26-a": Batch.objects.create(name="SSC 26 - Section A", level="ssc", version="bn"),
            "ssc26-en": Batch.objects.create(name="SSC 26 - English Version", level="ssc", version="en"),
        }

        routine = load("routine.json")
        rooms = {r["id"]: Room.objects.create(name=r["name"], capacity=40) for r in routine["rooms"]}

        # ---- People (same phone numbers and passwords as the demo buttons on the login page) ----
        admin = User.objects.create_superuser(phone="01700000001", password="admin123", name="Avash Sir")
        teachers = {}
        for t, phone in zip(routine["teachers"], ["01700000002", "01700000004", "01700000005", "01700000006"]):
            user = User.objects.create_user(phone=phone, password="teacher123", name=t["name"], role="teacher")
            TeacherProfile.objects.create(user=user).subjects.set([subjects[s] for s in t["subjects"]])
            teachers[t["id"]] = user

        for name, phone, batch in [("Rafi Ahmed", "01700000003", "hsc26-a"), ("Nila Akter", "01700000007", "ssc26-a"),
                                   ("Tanvir Hasan", "01700000008", "ssc26-a"), ("Sara Khan", "01700000009", "ssc26-en"),
                                   ("Imran Hossain", "01700000010", "hsc26-b")]:
            user = User.objects.create_user(phone=phone, password="student123", name=name, role="student")
            StudentProfile.objects.create(user=user, batch=batches[batch])

        # ---- Routine, then publish it ----
        for s in routine["sessions"]:
            ClassSession.objects.create(day=s["day"], start_time=s["startTime"], end_time=s["endTime"],
                                        batch=batches[s["batchId"]], subject=subjects[s["subject"]],
                                        teacher=teachers[s["teacherId"]], room=rooms[s["roomId"]])
        RoutinePublication.objects.create(published_by=admin, sessions=current_snapshot())

        # ---- Questions ----
        add_questions(Question, McqOption, subjects)
        add_questions(Question, McqOption, subjects, HSC_STRAIGHT_LINE)
        add_questions(Question, McqOption, subjects, HSC_CIRCLE)
        add_questions(Question, McqOption, subjects, HSC_COMPLEX_NUMBERS)
        add_questions(Question, McqOption, subjects, SSC_GENERAL_MATH)
        add_cqs(Question, CqPart, subjects, HSC_ICT_NUMBER_SYSTEMS_CQ)

        # ---- Availability ----
        avail = load("availability.json")
        requests = {}
        for r in avail["requests"]:
            req = AvailabilityRequest.objects.create(title=r["title"], note=r["note"], days=r["days"], status=r["status"],
                                                     subject=subjects.get(r["subject"]), created_by=admin)
            AvailabilityRequest.objects.filter(id=req.id).update(created_at=aware(r["createdAt"]))
            requests[r["id"]] = req
        for r in avail["responses"]:
            resp = AvailabilityResponse.objects.create(request=requests[r["requestId"]], teacher=teachers[r["teacherId"]],
                                                       status=r["status"], note=r["note"])
            for s in r["slots"]:
                AvailabilitySlot.objects.create(response=resp, day=s["day"], whole_day=s["wholeDay"],
                                                start_time=s.get("startTime"), end_time=s.get("endTime"))

        self.stdout.write(self.style.SUCCESS(
            f"Demo data loaded: {User.objects.count()} users, {ClassSession.objects.count()} classes, "
            f"{Question.objects.count()} questions. Admin login: 01700000001 / admin123"
        ))
