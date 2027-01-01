"""API tests. Run with:  python manage.py test

Each test starts from the demo data (seed_demo) in a fresh test database.
"""
from datetime import datetime, timedelta
from unittest.mock import patch

from django.core.management import CommandError, call_command
from django.db import connection
from django.utils import timezone
from rest_framework.test import APITestCase

from academics.models import Subject
from accounts.models import User
from availability.models import AvailabilityRequest, AvailabilityResponse
from doubts.models import Doubt
from exams.models import Exam
from notifications.models import Notification
from progress.models import DailyActivity
from questions.models import McqOption, Question
from routine.models import ClassSession

ADMIN = ("01700000001", "admin123")
KARIM = ("01700000002", "teacher123")  # Physics + ICT
NUSRAT = ("01700000004", "teacher123")  # Higher Math
RAFI = ("01700000003", "student123")  # HSC 26 - A


# For tests that open pages of /django-admin/: the real storage needs collectstatic first
PLAIN_STATIC = {"staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"}}


class Base(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", verbosity=0)
        # The question bank of seed_demo has no author and only one subject, so the tests bring their own
        for phone, subject, chapter, numbers in ((KARIM[0], "Physics", "Force", {"attempts": 40, "correct": 10}),
                                                 (NUSRAT[0], "Higher Math", "Trigonometry", {})):
            q = Question.objects.create(version="en", level="ssc", category="advanced", chapter=chapter, text="Which one?",
                                        subject=Subject.objects.get(name=subject), created_by=User.objects.get(phone=phone), **numbers)
            McqOption.objects.bulk_create([McqOption(question=q, label=x, text=x, is_correct=x == "b") for x in "abcd"])

    def login(self, who):
        res = self.client.post("/api/auth/login/", {"phone": who[0], "password": who[1]}, format="json")
        self.assertEqual(res.status_code, 200, res.content)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.json()['access']}")
        return res.json()["user"]

    def ids(self):
        b = {x["name"]: x["id"] for x in self.client.get("/api/batches/").json()}
        s = {x["name"]: x["id"] for x in self.client.get("/api/subjects/").json()}
        r = {x["name"]: x["id"] for x in self.client.get("/api/rooms/").json()}
        return b, s, r


class HealthTests(Base):
    def test_health_does_not_use_the_database(self):
        with self.assertNumQueries(0):
            self.assertEqual(self.client.get("/api/health/").status_code, 200)


class SeedDemoTests(Base):
    def test_reset_refuses_a_database_elsewhere(self):
        with (patch.object(connection, "vendor", "postgresql"), patch.dict(connection.settings_dict, HOST="db.example.com"),
              self.assertRaisesMessage(CommandError, "on this computer")):
            call_command("seed_demo", reset=True)
        self.assertTrue(Question.objects.filter(chapter="Force").exists())  # not part of seed_demo, so nothing was deleted


class AuthTests(Base):
    def test_login_and_me(self):
        user = self.login(ADMIN)
        self.assertEqual(user["role"], "admin")
        self.assertEqual(self.client.get("/api/auth/me/").json()["name"], "Avash Sir")

    def test_wrong_password(self):
        res = self.client.post("/api/auth/login/", {"phone": ADMIN[0], "password": "nope"}, format="json")
        self.assertEqual(res.status_code, 401)

    def test_password_is_hashed(self):
        self.assertTrue(User.objects.get(phone=ADMIN[0]).password.startswith("pbkdf2_"))

    def test_register_creates_student(self):
        batch = self.client.get("/api/batches/").json()[0]["id"]  # public list
        res = self.client.post("/api/auth/register/", {"name": "New", "phone": "01811111111", "password": "mango-tree-7", "batch": batch}, format="json")
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.json()["user"]["role"], "student")

    def test_register_bad_phone_and_duplicate(self):
        batch = self.client.get("/api/batches/").json()[0]["id"]
        bad = self.client.post("/api/auth/register/", {"name": "X", "phone": "12345", "password": "mango-tree-7", "batch": batch}, format="json")
        self.assertIn("phone", bad.json())
        dup = self.client.post("/api/auth/register/", {"name": "X", "phone": ADMIN[0], "password": "mango-tree-7", "batch": batch}, format="json")
        self.assertIn("phone", dup.json())

    def test_common_password_is_refused(self):
        batch = self.client.get("/api/batches/").json()[0]["id"]
        person = {"name": "X", "phone": "01811111111", "password": "123456", "batch": batch}
        self.assertIn("password", self.client.post("/api/auth/register/", person, format="json").json())
        self.login(ADMIN)
        self.assertIn("password", self.client.post("/api/students/", person, format="json").json())
        self.assertIn("password", self.client.post("/api/teachers/", {**person, "subjects": []}, format="json").json())
        self.assertFalse(User.objects.filter(phone=person["phone"]).exists())

    def test_needs_login(self):
        self.assertEqual(self.client.get("/api/students/").status_code, 401)


class PeopleTests(Base):
    def test_teacher_cannot_manage_students(self):
        self.login(KARIM)
        self.assertEqual(self.client.get("/api/students/").status_code, 403)

    def test_admin_adds_edits_and_deactivates_student(self):
        self.login(ADMIN)
        batches, _, _ = self.ids()
        res = self.client.post("/api/students/", {"name": "Mim", "phone": "01922222222", "password": "mango-tree-7", "batch": batches["SSC 26 - Section A"]}, format="json")
        self.assertEqual(res.status_code, 201, res.content)
        sid = res.json()["id"]
        self.client.patch(f"/api/students/{sid}/", {"name": "Mim Akter"}, format="json")
        self.assertEqual(self.client.get(f"/api/students/{sid}/").json()["name"], "Mim Akter")
        self.client.delete(f"/api/students/{sid}/")
        self.assertFalse(User.objects.get(id=sid).is_active)  # kept, only deactivated
        # a deactivated student cannot log in
        res = self.client.post("/api/auth/login/", {"phone": "01922222222", "password": "mango-tree-7"}, format="json")
        self.assertEqual(res.status_code, 401)

    def test_admin_adds_teacher_with_subjects(self):
        self.login(ADMIN)
        _, subjects, _ = self.ids()
        res = self.client.post("/api/teachers/", {"name": "Mr. Rahim", "phone": "01933333333", "password": "mango-tree-7", "subjects": [subjects["Biology"]]}, format="json")
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.json()["subjectNames"], ["Biology"])

    def test_student_list_by_batch(self):
        self.login(ADMIN)
        batches, _, _ = self.ids()
        everyone = len(self.client.get("/api/students/").json())
        self.assertLess(len(self.client.get(f"/api/students/?batch={batches['HSC 26 - Section A']}").json()), everyone)
        self.assertEqual(len(self.client.get("/api/students/?batch=abc").json()), everyone)  # not a batch, so no filter

    def test_only_the_admin_sees_student_counts(self):
        self.assertNotIn("studentCount", self.client.get("/api/batches/").json()[0])
        self.login(ADMIN)
        self.assertIn("studentCount", self.client.get("/api/batches/").json()[0])

    def test_batch_with_students_cannot_be_deleted(self):
        self.login(ADMIN)
        batches, _, _ = self.ids()
        res = self.client.delete(f"/api/batches/{batches['HSC 26 - Section A']}/")
        self.assertEqual(res.status_code, 400)


class RoutineTests(Base):
    def new_class(self, **change):
        batches, subjects, rooms = self.ids()
        karim = User.objects.get(phone=KARIM[0]).id
        data = {"day": "mon", "startTime": "13:00", "endTime": "14:00", "batch": batches["HSC 26 - Section B"],
                "subject": subjects["Physics"], "teacher": karim, "room": rooms["Room 102"]}
        data.update(change)
        return self.client.post("/api/routine/sessions/", data, format="json")

    def test_add_class_without_clash(self):
        self.login(ADMIN)
        res = self.new_class()
        self.assertEqual(res.status_code, 201, res.content)
        self.assertTrue(self.client.get("/api/routine/status/").json()["hasChanges"])

    def test_teacher_and_room_clash(self):
        self.login(ADMIN)
        batches, subjects, rooms = self.ids()
        nusrat = User.objects.get(phone=NUSRAT[0]).id
        # Ms. Nusrat teaches HSC 26-A Higher Math on Monday 9:00-10:30 in Room 101
        res = self.new_class(startTime="09:30", endTime="10:30", subject=subjects["Higher Math"], teacher=nusrat, room=rooms["Room 101"])
        self.assertEqual(res.status_code, 400)
        joined = " ".join(res.json()["clashes"])
        self.assertIn("Teacher clash", joined)
        self.assertIn("Room clash", joined)

    def test_back_to_back_is_allowed(self):
        self.login(ADMIN)
        _, subjects, rooms = self.ids()
        nusrat = User.objects.get(phone=NUSRAT[0]).id
        res = self.new_class(startTime="10:30", endTime="11:00", subject=subjects["Higher Math"], teacher=nusrat, room=rooms["Room 102"])
        self.assertEqual(res.status_code, 201, res.content)

    def test_teacher_must_teach_subject(self):
        self.login(ADMIN)
        _, subjects, _ = self.ids()
        res = self.new_class(subject=subjects["Chemistry"])  # Mr. Karim does not teach Chemistry
        self.assertIn("teacher", res.json())

    def test_draft_hidden_until_publish(self):
        self.login(ADMIN)
        self.new_class()
        self.login(KARIM)
        before = len(self.client.get("/api/routine/published/").json()["sessions"])
        self.login(ADMIN)
        res = self.client.post("/api/routine/publish/")
        self.assertGreater(res.json()["notified"], 0)
        self.login(KARIM)
        after = len(self.client.get("/api/routine/published/").json()["sessions"])
        self.assertEqual(after, before + 1)

    def test_discard_restores_published(self):
        self.login(ADMIN)
        count = self.client.get("/api/routine/status/").json()["sessionCount"]
        self.new_class()
        self.client.post("/api/routine/discard/")
        status = self.client.get("/api/routine/status/").json()
        self.assertEqual(status["sessionCount"], count)
        self.assertFalse(status["hasChanges"])

    def test_discard_after_a_room_was_deleted(self):
        self.login(ADMIN)
        room = ClassSession.objects.first().room
        ClassSession.objects.filter(room=room).delete()
        left = ClassSession.objects.count()
        self.assertEqual(self.client.delete(f"/api/rooms/{room.id}/").status_code, 204)
        res = self.client.post("/api/routine/discard/")
        self.assertEqual(res.status_code, 400)
        self.assertIn(f"a room that was deleted: {room.name}.", res.json()["detail"])
        self.assertEqual(ClassSession.objects.count(), left)

    def test_student_sees_only_own_batch(self):
        self.login(RAFI)
        sessions = self.client.get("/api/routine/published/").json()["sessions"]
        self.assertTrue(sessions)
        self.assertEqual({s["batchName"] for s in sessions}, {"HSC 26 - Section A"})


class AvailabilityTests(Base):
    def test_request_reply_and_close(self):
        self.login(ADMIN)
        res = self.client.post("/api/availability/requests/", {"title": "Cover class", "days": ["mon", "sun", "mon"]}, format="json")
        self.assertEqual(res.status_code, 201, res.content)
        rid = res.json()["id"]
        self.assertEqual(res.json()["days"], ["sun", "mon"])  # week order, no duplicates
        karim = User.objects.get(phone=KARIM[0])
        self.assertTrue(Notification.objects.filter(user=karim, title="Availability request").exists())

        self.login(KARIM)
        bad = self.client.put(f"/api/availability/requests/{rid}/respond/", {"status": "free", "slots": []}, format="json")
        self.assertEqual(bad.status_code, 400)
        overlap = self.client.put(f"/api/availability/requests/{rid}/respond/", {"status": "free", "slots": [
            {"day": "sun", "startTime": "10:00", "endTime": "12:00"}, {"day": "sun", "startTime": "11:00", "endTime": "13:00"}]}, format="json")
        self.assertEqual(overlap.status_code, 400)
        ok = self.client.put(f"/api/availability/requests/{rid}/respond/", {"status": "free", "slots": [
            {"day": "sun", "startTime": "10:00", "endTime": "12:00"}, {"day": "mon", "wholeDay": True}]}, format="json")
        self.assertEqual(ok.status_code, 200, ok.content)
        # replying again replaces the reply (one per teacher)
        self.client.put(f"/api/availability/requests/{rid}/respond/", {"status": "not_free"}, format="json")
        self.login(ADMIN)
        responses = self.client.get(f"/api/availability/requests/{rid}/").json()["responses"]
        self.assertEqual(len(responses), 1)
        self.assertEqual(responses[0]["status"], "not_free")
        self.client.post(f"/api/availability/requests/{rid}/close/")
        self.login(KARIM)
        closed = self.client.put(f"/api/availability/requests/{rid}/respond/", {"status": "not_free"}, format="json")
        self.assertEqual(closed.status_code, 400)

    def test_teacher_sees_only_own_reply(self):
        self.login(KARIM)
        for req in self.client.get("/api/availability/requests/").json():
            self.assertTrue(all(r["teacherName"] == "Mr. Karim" for r in req["responses"]))


def mcq(**change):
    data = {"version": "en", "level": "ssc", "type": "mcq", "category": "board", "board": "Dhaka", "year": "2024",
            "subject": "Physics", "chapter": "Motion", "text": "Unit of force?", "explanation": "",
            "options": [{"id": "a", "text": "N", "isCorrect": True}, {"id": "b", "text": "J", "isCorrect": False},
                        {"id": "c", "text": "W", "isCorrect": False}, {"id": "d", "text": "Pa", "isCorrect": False}]}
    data.update(change)
    return data


def cq(marks=(1, 2, 3, 4), **change):
    data = {**mcq(type="cq"), "text": "A car moves.",
            "parts": [{"label": x, "text": f"Part {x}?", "marks": m, "modelAnswer": f"Because {x}."} for x, m in zip("abcde", marks)]}
    del data["options"]
    return {**data, **change}


class QuestionTests(Base):
    def test_teacher_made_in_django_admin_has_no_subjects_yet(self):
        User.objects.create_user("01955555555", "mango-tree-7", name="No Profile", role="teacher")
        self.login(("01955555555", "mango-tree-7"))
        self.assertIn("subject", self.client.post("/api/questions/", mcq(), format="json").json())
        batches, _, _ = self.ids()
        exam = {"title": "x", "kind": "daily", "version": "en", "level": "ssc", "subject": "Physics", "durationMinutes": 20,
                "batches": [batches["SSC 26 - English Version"]], "startAt": timezone.now().isoformat()}
        self.assertIn("subject", self.client.post("/api/exams/", exam, format="json").json())

    def test_create_and_rules(self):
        self.login(KARIM)
        self.assertEqual(self.client.post("/api/questions/", mcq(), format="json").status_code, 201)
        self.assertIn("board", self.client.post("/api/questions/", mcq(board=""), format="json").json())
        self.assertEqual(self.client.post("/api/questions/", mcq(level="hsc"), format="json").status_code, 201)
        self.assertIn("category", self.client.post("/api/questions/", mcq(level="hsc", category="school"), format="json").json())
        self.assertIn("institution", self.client.post("/api/questions/", mcq(level="hsc", category="varsity"), format="json").json())
        self.assertIn("subject", self.client.post("/api/questions/", mcq(subject="Chemistry"), format="json").json())  # not his subject
        dup = mcq()
        dup["options"][1]["text"] = "N"
        self.assertIn("options", self.client.post("/api/questions/", dup, format="json").json())

    def test_cq(self):
        self.login(KARIM)
        send = lambda **data: self.client.post("/api/questions/", cq(**data), format="json")
        res = send()
        self.assertEqual(res.status_code, 201, res.content)
        saved = res.json()
        self.assertEqual((saved["parts"], saved["options"]), (cq()["parts"], []))
        self.assertEqual(send(marks=(2, 4, 4)).status_code, 201)

        for marks in ((1, 2, 3, 3), (5, 5), (2, 2, 2, 2, 2), (0, 3, 3, 4)):
            self.assertIn("parts", send(marks=marks).json(), marks)
        for field in ("text", "modelAnswer"):
            parts = cq()["parts"]
            parts[1][field] = " "
            self.assertIn("parts", send(parts=parts).json(), field)
        self.assertIn("parts", send(parts=cq()["parts"][::-1]).json())
        self.assertIn("parts", self.client.post("/api/questions/", mcq(type="cq"), format="json").json())
        self.assertIn("options", self.client.post("/api/questions/", cq(type="mcq"), format="json").json())

        path = f"/api/questions/{saved['id']}/"
        self.assertEqual(self.client.put(path, cq(marks=(2, 4, 4)), format="json").json()["parts"], cq(marks=(2, 4, 4))["parts"])
        self.assertEqual(len(self.client.patch(path, {"chapter": "Force"}, format="json").json()["parts"]), 3)
        self.assertIn("type", self.client.put(path, mcq(), format="json").json())
        self.assertEqual([q["id"] for q in self.client.get("/api/questions/?type=cq&chapter=Force").json()], [saved["id"]])
        self.login(NUSRAT)
        self.assertEqual(self.client.patch(path, {"chapter": "X"}, format="json").status_code, 403)
        self.login(KARIM)
        self.assertEqual(self.client.delete(path).status_code, 204)

    def test_students_do_not_get_a_cq(self):
        self.login(KARIM)
        question = self.client.post("/api/questions/", cq(chapter="Only a CQ"), format="json").json()["id"]
        self.login(("01700000009", "student123"))  # Sara, SSC English version
        chapters = [c["name"] for s in self.client.get("/api/student/practice/").json()["subjects"] for c in s["chapters"]]
        self.assertIn("Force", chapters)
        self.assertNotIn("Only a CQ", chapters)
        self.assertEqual(self.client.put(f"/api/student/bookmarks/{question}/").status_code, 404)

    def test_only_author_or_admin_can_edit(self):
        nusrat_q = Question.objects.filter(created_by__phone=NUSRAT[0]).first()
        self.login(KARIM)
        self.assertEqual(self.client.patch(f"/api/questions/{nusrat_q.id}/", {"chapter": "X"}, format="json").status_code, 403)
        self.login(ADMIN)
        self.assertEqual(self.client.patch(f"/api/questions/{nusrat_q.id}/", {"chapter": "X"}, format="json").status_code, 200)

    def test_difficulty_filter(self):
        self.login(ADMIN)
        self.assertEqual([q["difficulty"] for q in self.client.get("/api/questions/?difficulty=hard").json()], ["hard"])
        self.assertTrue(self.client.get("/api/questions/?difficulty=unmeasured").json())

    def test_students_cannot_see_bank(self):
        self.login(RAFI)
        self.assertEqual(self.client.get("/api/questions/").status_code, 403)


class ExamTests(Base):
    def exam(self, **change):
        batches, _, _ = self.ids()
        qids = list(Question.objects.filter(version="en", level="ssc", subject__name="Physics").values_list("id", flat=True))
        data = {"title": "Physics daily 1", "kind": "daily", "version": "en", "level": "ssc", "subject": "Physics",
                "batches": [batches["SSC 26 - English Version"]], "startAt": (timezone.now() + timedelta(days=1)).isoformat(),
                "durationMinutes": 20, "questionIds": qids}
        data.update(change)
        return self.client.post("/api/exams/", data, format="json")

    def test_create_publish_and_lock(self):
        self.login(ADMIN)
        res = self.exam()
        self.assertEqual(res.status_code, 201, res.content)
        eid = res.json()["id"]
        self.assertEqual(res.json()["totalMarks"], len(res.json()["questions"]))
        pub = self.client.post(f"/api/exams/{eid}/publish/")
        self.assertEqual(pub.status_code, 200, pub.content)
        self.assertEqual(pub.json()["notified"], 1)  # Sara is the only student in SSC 26 - English Version
        self.assertEqual(self.client.patch(f"/api/exams/{eid}/", {"title": "x"}, format="json").status_code, 400)
        self.assertEqual(self.client.delete(f"/api/exams/{eid}/").status_code, 403)
        # As a draft it can be changed again; the students hear about it
        draft = self.client.post(f"/api/exams/{eid}/unpublish/")
        self.assertEqual((draft.status_code, draft.json()["status"], draft.json()["publishedAt"]), (200, "draft", None), draft.content)
        self.assertEqual(self.client.post(f"/api/exams/{eid}/unpublish/").status_code, 400)
        self.assertEqual(Notification.objects.filter(title__startswith="Exam on hold").count(), 1)
        self.assertEqual(self.client.patch(f"/api/exams/{eid}/", {"title": "x"}, format="json").status_code, 200)
        self.assertEqual(self.client.post(f"/api/exams/{eid}/publish/").status_code, 200)
        # a question used in an exam cannot be deleted
        used = res.json()["questions"][0]
        self.assertEqual(self.client.delete(f"/api/questions/{used}/").status_code, 400)

    def test_wrong_batch_and_wrong_questions(self):
        self.login(ADMIN)
        batches, _, _ = self.ids()
        self.assertIn("batches", self.exam(batches=[batches["HSC 26 - Section A"]]).json())
        draft = self.exam(questionIds=[]).json()["id"]  # a new level must fit the batches it already has
        self.assertEqual(self.client.patch(f"/api/exams/{draft}/", {"level": "hsc"}, format="json").status_code, 400)
        bangla_q = Question.objects.filter(version="bn").first().id
        self.assertIn("questionIds", self.exam(questionIds=[bangla_q]).json())
        a_cq = self.client.post("/api/questions/", cq(), format="json").json()["id"]
        self.assertIn("is a CQ", self.exam(questionIds=[a_cq]).json()["questionIds"][0])

    def test_cq_exam(self):
        self.login(ADMIN)
        an_mcq, a_cq = (self.client.post("/api/questions/", q, format="json").json()["id"] for q in (mcq(), cq()))
        self.assertIn("is an MCQ", self.exam(type="cq", questionIds=[a_cq, an_mcq]).json()["questionIds"][0])
        exam = self.exam(type="cq", questionIds=[a_cq]).json()
        self.assertEqual((exam["type"], exam["totalMarks"]), ("cq", 10))
        path = f"/api/exams/{exam['id']}/"
        self.assertIn("questionIds", self.client.patch(path, {"type": "mcq"}, format="json").json())
        self.assertEqual(self.client.put(f"/api/questions/{a_cq}/", cq(marks=(2, 4, 4)), format="json").status_code, 200)
        self.assertEqual(self.client.post(path + "publish/").status_code, 200)
        self.assertIn("published exam", self.client.put(f"/api/questions/{a_cq}/", cq(), format="json").json()["parts"][0])
        self.assertEqual(self.client.put(f"/api/questions/{a_cq}/", cq(marks=(2, 4, 4), text="A bus moves."), format="json").status_code, 200)

    def test_publish_rules(self):
        self.login(ADMIN)
        empty = self.exam(questionIds=[]).json()["id"]
        self.assertEqual(self.client.post(f"/api/exams/{empty}/publish/").status_code, 400)
        past = self.exam(startAt=(timezone.now() - timedelta(hours=1)).isoformat()).json()["id"]
        self.assertEqual(self.client.post(f"/api/exams/{past}/publish/").status_code, 400)


    def test_teacher_makes_exams_for_own_subjects_only(self):
        self.login(ADMIN)
        other = self.exam(title="Made by the admin").json()["id"]
        self.login(KARIM)
        res = self.exam()
        self.assertEqual((res.status_code, res.json()["createdByName"]), (201, "Mr. Karim"), res.content)
        mine = f"/api/exams/{res.json()['id']}/"
        self.assertEqual([e["id"] for e in self.client.get("/api/exams/").json()], [res.json()["id"]])
        self.assertIn("subject", self.exam(subject="Chemistry", questionIds=[]).json())
        self.assertIn("subject", self.client.patch(mine, {"subject": "Chemistry", "questionIds": []}, format="json").json())
        self.assertEqual(self.client.patch(mine, {"title": "Better title"}, format="json").status_code, 200)
        for method, path in (("get", ""), ("patch", ""), ("delete", ""), ("post", "publish/"), ("post", "unpublish/")):
            self.assertEqual(getattr(self.client, method)(f"/api/exams/{other}/{path}").status_code, 404, method)
        self.login(NUSRAT)
        self.assertEqual(self.client.post(f"{mine}publish/").status_code, 404)
        self.login(KARIM)
        self.assertEqual(self.client.post(f"{mine}publish/").json()["notified"], 1)
        self.login(RAFI)
        self.assertEqual(self.client.get("/api/exams/").status_code, 403)


class DashboardTests(Base):
    def test_admin_and_teacher_dashboard(self):
        self.login(ADMIN)
        labels = [s["label"] for s in self.client.get("/api/dashboard/").json()["stats"]]
        self.assertIn("Active students", labels)
        self.login(KARIM)
        data = self.client.get("/api/dashboard/").json()
        pending = next(s for s in data["stats"] if s.get("key") == "pendingAvailability")
        self.assertEqual(pending["value"], 1)  # the open Physics request he has not answered

    def admin(self):
        return self.client.get("/api/dashboard/").json()

    def test_what_waits_for_the_admin(self):
        self.login(ADMIN)
        before = self.admin()["waiting"]
        self.assertFalse(before["routineChanged"])
        self.assertEqual((before["questions"], before["oldestQuestionAt"], before["draftExams"]), (0, None, 0))

        rafi, karim = User.objects.get(phone=RAFI[0]), User.objects.get(phone=KARIM[0])
        physics = Subject.objects.get(name="Physics")
        waiting = Doubt.objects.create(student=rafi, subject=physics, text="Why?")
        Doubt.objects.create(student=rafi, subject=physics, text="How?", answer="Like this", answered_by=karim, answered_at=timezone.now())
        request = AvailabilityRequest.objects.filter(status="open").exclude(responses__teacher=karim).get()
        AvailabilityResponse.objects.create(request=request, teacher=karim, status="not_free")
        ClassSession.objects.first().delete()
        for title, days, status in (("Soon", 2, "draft"), ("Later", 30, "draft"), ("Out", 2, "published")):
            Exam.objects.create(title=title, version="en", level="ssc", subject=physics, duration_minutes=20, status=status,
                                start_at=timezone.now() + timedelta(days=days))

        after = self.admin()["waiting"]
        self.assertTrue(after["routineChanged"])
        self.assertEqual((after["questions"], after["draftExams"]), (1, 1))
        self.assertEqual(datetime.fromisoformat(after["oldestQuestionAt"]), waiting.created_at)
        self.assertEqual(after["missingReplies"], before["missingReplies"] - 1)

    def test_next_exams_for_the_admin(self):
        now = timezone.now()
        for title, start, status in (("Over", -60, "published"), ("Live", -10, "published"), ("Next", 60, "published"), ("Draft", 30, "draft")):
            Exam.objects.create(title=title, version="en", level="ssc", subject=Subject.objects.get(name="Physics"), duration_minutes=20,
                                status=status, start_at=now + timedelta(minutes=start))
        self.login(ADMIN)
        self.assertEqual([e["title"] for e in self.admin()["nextExams"]], ["Live", "Next"])

    def test_students_per_day(self):
        today = timezone.localdate()
        students = list(User.objects.filter(role="student")[:4])
        day = lambda student, ago=0, **data: DailyActivity.objects.create(student=student, date=today - timedelta(days=ago), **data)
        day(students[0], questions_answered=1)
        day(students[1], active_seconds=400, focus_seconds=200)
        day(students[2], active_seconds=599)  # only looked around
        day(students[0], ago=13, video_seconds=600)
        day(students[0], ago=14, questions_answered=5)  # too long ago
        self.login(ADMIN)
        days = self.admin()["studentsPerDay"]
        self.assertEqual([d["students"] for d in days], [1] + [0] * 12 + [2])
        self.assertEqual(days[-1]["date"], today.isoformat())

    def test_only_the_admin_gets_the_overview(self):
        for who in (KARIM, RAFI):
            self.login(who)
            self.assertFalse({"waiting", "nextExams", "studentsPerDay"} & set(self.admin()), who)
