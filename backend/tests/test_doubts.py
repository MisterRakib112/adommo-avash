"""Ask a teacher: who can ask, see and answer, the photo, and the notifications."""
import base64

from django.db import connection
from django.test.utils import CaptureQueriesContext

from academics.models import Subject
from accounts.models import StudentProfile, User
from doubts.models import Doubt
from doubts.views import MAX_PER_DAY
from notifications.models import Notification

from .test_api import ADMIN, KARIM, NUSRAT, RAFI
from .test_progress import WED, ProgressBase

JPG = b"\xff\xd8\xff" + b"x" * 50


class DoubtBase(ProgressBase):
    def setUp(self):
        super().setUp()
        self.physics = Subject.objects.get(name="Physics")  # Karim teaches it, Nusrat does not
        self.karim = User.objects.get(phone=KARIM[0])

    def call(self, method, path="", body=None, status=200):
        res = getattr(self.client, method)(f"/api/doubts/{path}", body, format="json")
        self.assertEqual(res.status_code, status, res.content)
        return res.json() if res.content else None

    def ask(self, status=201, **data):
        return self.call("post", "", {"subject": self.physics.id, "text": "Why?", **data}, status)

    def list(self, query=""):
        return [d["id"] for d in self.call("get", query)]

    def doubt(self, student=None, **data):
        return Doubt.objects.create(**{"student": student or self.rafi, "subject": self.physics, "text": "Why?", **data})


class AskTests(DoubtBase):
    def test_ask_with_photo(self):
        self.login(RAFI)
        row = self.ask(text="", image=base64.b64encode(JPG).decode())
        self.assertTrue(row["hasPhoto"])
        self.assertEqual((row["studentName"], row["batchName"], row["subjectName"]), ("Rafi Ahmed", "HSC 26 - Section A", "Physics"))
        self.assertNotIn("017", str(row))  # no phone number
        self.assertEqual(self.call("get", f"{row['id']}/photo/")["image"], "data:image/jpeg;base64," + base64.b64encode(JPG).decode())
        self.call("get", f"{self.ask()['id']}/photo/", status=404)

    def test_bad_questions(self):
        self.login(RAFI)
        self.assertIn("text", self.ask(400, text="  "))
        self.assertIn("text", self.ask(400, text="x" * 2001))
        self.assertIn("subject", self.ask(400, subject=None))
        self.assertIn("subject", self.ask(400, subject=Subject.objects.create(name="Only SSC", for_hsc=False).id))
        self.assertIn("image", self.ask(400, image=base64.b64encode(b"<svg>").decode()))
        self.assertIn("image", self.ask(400, image=base64.b64encode(JPG * 10_000).decode()))
        self.assertEqual(Doubt.objects.count(), 0)

    def test_needs_a_batch(self):
        StudentProfile.objects.filter(user=self.rafi).delete()
        self.login(RAFI)
        self.ask(400)
        self.doubt()
        self.assertFalse(self.call("get")[0]["batchName"])

    def test_daily_limit(self):
        for _ in range(MAX_PER_DAY):
            self.doubt()
        self.login(RAFI)
        self.assertIn("tomorrow", self.ask(400)["detail"])
        self.at(WED, "00:01")
        self.login(RAFI)
        self.ask()

    def test_who_is_told(self):
        self.login(RAFI)
        self.ask(text="y" * 500)
        told = Notification.objects.filter(link="/teacher/doubts")
        self.assertEqual([n.user for n in told], [self.karim])
        self.karim.is_active = False
        self.karim.save()
        User.objects.filter(role="teacher", teacher_profile__subjects=self.physics).update(is_active=False)
        self.ask()
        self.assertEqual(Notification.objects.get(link="/admin/doubts").user.phone, ADMIN[0])


class AccessTests(DoubtBase):
    def test_only_the_right_people(self):
        mine, other = self.doubt(photo=JPG, photo_type="image/jpeg"), self.doubt(self.other, photo=JPG, photo_type="image/jpeg")
        self.client.credentials()
        self.call("get", status=401)
        self.call("get", f"{mine.id}/photo/", status=401)
        for who, sees in ((RAFI, [mine.id]), (KARIM, [other.id, mine.id]), (NUSRAT, []), (ADMIN, [other.id, mine.id])):
            self.login(who)
            self.assertEqual(self.list(), sees, who)
            self.call("get", f"{other.id}/photo/", status=200 if other.id in sees else 404)
        self.login(RAFI)
        self.call("put", f"{mine.id}/answer/", {"answer": "Me"}, 403)
        self.call("delete", f"{other.id}/", status=404)
        self.login(NUSRAT)
        self.call("put", f"{mine.id}/answer/", {"answer": "Not my subject"}, 404)
        for who in (KARIM, ADMIN):
            self.login(who)
            self.ask(403)

    def test_delete(self):
        waiting, answered = self.doubt(), self.doubt(answer="So.", answered_by=self.karim, answered_at="2026-12-15T06:00:00Z")
        self.login(KARIM)
        self.call("delete", f"{waiting.id}/", status=403)
        self.login(RAFI)
        self.call("delete", f"{waiting.id}/", status=204)
        self.call("delete", f"{answered.id}/", status=400)
        self.login(ADMIN)
        self.call("delete", f"{answered.id}/", status=204)
        self.assertEqual(Doubt.objects.count(), 0)

    def test_list_is_light(self):
        self.login(ADMIN)
        self.doubt(photo=JPG, photo_type="image/jpeg")
        with CaptureQueriesContext(connection) as one:
            self.list()
        for _ in range(5):
            self.doubt(photo=JPG, photo_type="image/jpeg")
        with CaptureQueriesContext(connection) as six:
            self.list()
        self.assertEqual(len(one), len(six))
        self.assertFalse([q for q in six if '"doubts_doubt"."photo",' in q["sql"]])


class AnswerTests(DoubtBase):
    def test_answer_then_correct_it(self):
        first, second = self.doubt(), self.doubt()
        self.login(KARIM)
        waiting = lambda: next(s["value"] for s in self.client.get("/api/dashboard/").json()["stats"] if s["label"] == "Student questions to answer")
        self.assertEqual(self.list("?status=waiting"), [first.id, second.id])  # longest waiting first
        self.assertEqual(waiting(), 2)
        self.call("put", f"{first.id}/answer/", {"answer": " "}, 400)
        row = self.call("put", f"{first.id}/answer/", {"answer": "Because $F=ma$"})
        self.assertEqual((row["answer"], row["answeredByName"], row["answeredBy"]), ("Because $F=ma$", self.karim.name, self.karim.id))
        self.assertEqual((self.list("?status=waiting"), self.list("?status=answered"), waiting()), ([second.id], [first.id], 1))

        self.call("put", f"{first.id}/answer/", {"answer": "Corrected"})
        told = Notification.objects.get(user=self.rafi)  # once, not again for a correction
        self.assertEqual(told.link, "/student/ask")
        self.login(RAFI)
        self.assertEqual(self.call("get")[-1]["answer"], "Corrected")

    def test_first_answer_wins(self):
        doubt = self.doubt(answer="First", answered_by=self.karim, answered_at="2026-12-15T06:00:00Z")
        User.objects.get(phone=NUSRAT[0]).teacher_profile.subjects.add(self.physics)
        self.login(NUSRAT)
        self.call("put", f"{doubt.id}/answer/", {"answer": "Second"}, 400)
        doubt.refresh_from_db()
        self.assertEqual(doubt.answer, "First")
        self.login(ADMIN)
        self.assertEqual(self.call("put", f"{doubt.id}/answer/", {"answer": "Admin"})["answeredByName"], "Avash Sir")
