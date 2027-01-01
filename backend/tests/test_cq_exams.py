"""CQ exams: photos of the paper, the PDF, a teacher's marks and the result. Same exam times as test_exams: Tuesday 13:00
to 13:30, so photos are taken until 13:45."""
import base64
import json
import struct
from unittest.mock import patch

from accounts.models import User
from doubts.models import Doubt
from exams import services
from exams.models import AnswerPage, ExamAttempt
from exams.pdf import jpeg_size, photos_to_pdf
from exams.services import count_finished_exams
from notifications.models import Notification
from progress.models import DailyActivity, Mistake
from questions.models import CqPart, Question

from .test_api import ADMIN, KARIM, NUSRAT
from .test_exams import ExamBase
from .test_progress import TUE, WED, dhaka

SECRET = "Model answer"


def jpeg(name="", width=30, height=40, channels=3):
    """Only the headers, which is all the server reads. name makes each photo different."""
    note = b"\xff\xfe" + struct.pack(">H", len(name) + 2) + name.encode()
    size = b"\xff\xc0" + struct.pack(">HBHHB", 8 + 3 * channels, 8, height, width, channels) + b"\x01\x11\x00" * channels
    return b"\xff\xd8" + note + size + b"\xff\xd9"


class PdfTests(ExamBase):
    def test_size(self):
        self.assertEqual(jpeg_size(jpeg("x")), (30, 40, 3))
        self.assertEqual(jpeg_size(jpeg(channels=1)), (30, 40, 1))
        for bad in (b"", b"\xff\xd8", b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n" + b"0" * 40, jpeg()[:12], jpeg(width=0), jpeg(channels=4)):
            self.assertIsNone(jpeg_size(bad), bad)

    def test_every_object_is_where_the_table_says(self):
        photos = [jpeg("one"), jpeg("two", channels=1)]
        pdf = photos_to_pdf(photos)
        table = int(pdf.split(b"startxref\n")[1].split()[0])
        self.assertTrue(pdf[table:].startswith(b"xref\n0 9\n"))
        for number, row in enumerate(pdf[table:].split(b"\n")[3:11], 1):
            self.assertTrue(pdf[int(row[:10]):].startswith(b"%d 0 obj" % number))
        self.assertIn(b"/Count 2", pdf)
        for photo in photos:
            self.assertIn(photo, pdf)


class CqExamBase(ExamBase):
    def setUp(self):
        super().setUp()
        self.cqs = []
        for marks in ((1, 2, 3, 4), (2, 4, 4)):
            q = Question.objects.create(version="en", level="ssc", type="cq", category="advanced", subject=self.physics,
                                        chapter="Force", text=f"Stem {len(marks)}")
            CqPart.objects.bulk_create([CqPart(question=q, label=x, text=f"Part {x}?", marks=m, model_answer=f"{SECRET} {x}")
                                        for x, m in zip("abcd", marks)])
            self.cqs.append(q)
        self.questions = self.cqs
        self.exam = self.make_exam(type="cq", count=2, created_by=User.objects.get(phone=ADMIN[0]))
        self.exam.exam_questions.update(marks=10)

    def add(self, photo, status=200):
        return self.call("pages/", status, image=base64.b64encode(photo).decode())

    def hand_in(self, *names):
        self.at(TUE, "13:05")
        self.call("start/")
        for name in names:
            self.add(jpeg(name))
        self.call("submit/")

    def staff(self, login):
        self.client.force_authenticate(User.objects.get(phone=login[0]))

    def review(self, path="", status=200, method="get", **data):
        res = getattr(self.client, method)(f"/api/cq-review/{path}", data or None, format="json")
        self.assertEqual(res.status_code, status, res.content)
        return res.json() if res.content and "json" in res["Content-Type"] else res.content

    def mark(self, marks="1234" + "244", status=200, attempt=None):
        keys = [(q.id, p.label) for q in self.cqs for p in q.parts.all()]
        rows = [{"question": q, "part": p, "marks": int(m)} for (q, p), m in zip(keys, marks)]
        attempt = attempt or ExamAttempt.objects.get(exam=self.exam, student=self.sara)
        return self.review(f"papers/{attempt.id}/marks/", status, "put", marks=rows)


class PaperTests(CqExamBase):
    def test_from_start_to_handing_in(self):
        self.at(TUE, "13:05")
        self.add(jpeg(), 404)  # not started
        exam = self.call("start/")
        self.assertNotIn(SECRET, json.dumps(exam))
        self.assertEqual([[p["label"] for p in q["parts"]] for q in exam["questions"]], [list("abcd"), list("abc")])
        self.assertEqual((exam["totalMarks"], exam["pageLimit"], exam["pages"]), (20, 6, []))
        self.call("submit/", 400)  # no photos yet

        self.add(jpeg("one"))
        self.add(jpeg("one"))  # sent again after a lost reply
        pages = self.add(jpeg("two"))["pages"]
        self.assertEqual(len(pages), 2)
        self.assertEqual(self.send("delete", f"exams/{self.exam.id}/pages/{pages[0]}/", 200)["pages"], pages[1:])
        self.add(jpeg("three"))

        done = self.call("submit/")
        self.assertEqual((done["submitted"], done["questions"], done["pages"], done["pageCount"]), (True, None, [], 2))
        self.add(jpeg("late"), 409)
        self.send("delete", f"exams/{self.exam.id}/pages/{pages[1]}/", 409)
        pdf = self.client.get(f"/api/student/exams/{self.exam.id}/pdf/")
        self.assertEqual(pdf["Content-Type"], "application/pdf")
        self.assertLess(pdf.content.index(b"two"), pdf.content.index(b"three"))

    def test_only_a_few_small_jpegs(self):
        self.at(TUE, "13:05")
        self.call("start/")
        for bad in (b"\x89PNG\r\n\x1a\n" + b"0" * 40, b"text", jpeg() + b"0" * 301 * 1024):
            self.assertIn("image", self.add(bad, 400))
        for i in range(6):
            self.add(jpeg(str(i)))
        self.assertIn("6 photos", self.add(jpeg("7"), 400)["image"][0])

    def test_photos_after_the_end(self):
        self.at(TUE, "13:05")
        self.call("start/")
        self.at(TUE, "13:44")
        self.assertEqual(self.get("exams/")["exams"][0]["status"], "running")
        self.assertEqual(len(self.add(jpeg("in time"))["questions"]), 2)
        self.at(TUE, "13:45")
        self.add(jpeg("late"), 409)
        after = self.call()
        self.assertEqual((after["status"], after["hasResult"], after["resultsAt"], after["pageCount"]), ("finished", False, None, 1))

    def test_starting_ends_with_the_writing_time(self):
        self.at(TUE, "13:31")
        self.call("start/", 409)
        self.assertEqual(self.call()["status"], "finished")

    def test_an_mcq_exam_takes_no_photos(self):
        self.questions = list(Question.objects.filter(chapter="Light"))
        self.exam = self.make_exam()
        self.at(TUE, "13:05")
        self.call("start/")
        self.add(jpeg(), 409)

    def test_nobody_else_gets_the_photos(self):
        self.hand_in("one")
        paper = ExamAttempt.objects.get().id
        self.client.force_authenticate(self.student("Mina", "01811111112"))
        self.call("pdf/", 405)
        self.assertEqual(self.client.get(f"/api/student/exams/{self.exam.id}/pdf/").status_code, 404)
        for path in ("", f"{self.exam.id}/", f"papers/{paper}/pdf/"):
            self.review(path, 403)
        self.client.force_authenticate(None)
        self.review(f"papers/{paper}/pdf/", 401)


class ReviewTests(CqExamBase):
    def test_marks_and_result(self):
        self.hand_in("one", "two")
        self.staff(ADMIN)
        self.at(WED)
        self.assertEqual([(e["open"], e["waiting"], e["marked"], e["photos"]) for e in self.review()], [(True, 1, 0, 2)])
        self.client.force_authenticate(self.sara)
        self.assertEqual(self.get("results/"), [])
        self.result(404)

        self.staff(ADMIN)
        self.assertIn(SECRET, json.dumps(self.review(f"{self.exam.id}/")))
        for bad in ("123424", "2234244"):  # a part without marks; 2 of 1
            self.assertIn("marks", self.mark(bad, 400))
        paper = self.mark("1230044")["papers"][0]
        self.assertEqual((paper["score"], paper["markedBy"], len(paper["marks"])), (14, User.objects.get(phone=ADMIN[0]).name, 7))
        self.mark("1234044")  # corrected
        self.assertEqual(Notification.objects.filter(user=self.sara, title__contains="marked").count(), 1)

        self.client.force_authenticate(self.sara)
        result = self.result()
        self.assertEqual((result["score"], result["totalMarks"], result["rank"], result["pageCount"]), (18, 20, None, 2))
        self.assertEqual([p["given"] for q in result["questions"] for p in q["parts"]], [1, 2, 3, 4, 0, 4, 4])
        self.assertEqual(result["questions"][1]["parts"][0]["modelAnswer"], f"{SECRET} a")
        self.assertTrue(self.call()["hasResult"])

        # The same CQ in an exam that is not over: its model answer waits
        self.make_exam(type="cq", count=1, start=dhaka(WED, "20:00"))
        parts = [q["parts"][0]["modelAnswer"] for q in self.result()["questions"]]
        self.assertEqual(parts, [None, f"{SECRET} a"])

    def test_a_paper_handed_in_early(self):
        mina = self.student("Mina", "01811111112")
        self.hand_in("one")
        self.client.force_authenticate(mina)
        self.call("start/")
        self.add(jpeg("mina"))  # not handed in
        self.staff(ADMIN)
        self.assertEqual([(e["open"], e["waiting"], e["photos"]) for e in self.review()], [(False, 1, 2)])
        self.assertEqual([p["student"] for p in self.review(f"{self.exam.id}/")["papers"]], [self.sara.name])
        self.mark(status=409, attempt=ExamAttempt.objects.get(student=mina))
        self.mark()
        self.review(f"{self.exam.id}/photos/", 400, "delete")  # Mina is still sending hers
        self.assertIn("from 01:45 PM", Notification.objects.get(user=self.sara, title__contains="marked").body)
        self.assertEqual(self.client.post(f"/api/exams/{self.exam.id}/unpublish/").status_code, 400)

        # Sara sees nothing while others can still write
        self.client.force_authenticate(self.sara)
        self.assertFalse(self.call()["hasResult"])
        self.assertEqual(self.get("results/"), [])
        self.result(404)
        self.at(TUE, "13:45")
        self.assertEqual(self.result()["score"], 20)
        self.staff(ADMIN)
        self.assertEqual([(e["open"], e["waiting"], e["marked"]) for e in self.review()], [(True, 1, 1)])

    def test_nothing_else_counts_the_marks(self):
        self.hand_in("one")
        self.at(WED)
        self.staff(ADMIN)
        self.mark()
        count_finished_exams(self.sara)
        self.client.force_authenticate(self.sara)
        self.assertEqual(self.get("leaderboard/?period=monthly")["rows"], [])
        self.assertFalse(Mistake.objects.exists())
        self.assertEqual(DailyActivity.objects.get(student=self.sara, date=TUE).questions_answered, 0)
        # Correcting the text of a CQ must not touch the marks, as correcting an MCQ does
        self.staff(ADMIN)
        res = self.client.patch(f"/api/questions/{self.cqs[0].id}/", {"text": "Better"}, format="json")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(ExamAttempt.objects.get().score, 20)

    def test_teachers_of_the_subject(self):
        self.hand_in("one")
        self.at(WED)
        self.staff(KARIM)  # teaches Physics; the admin made the exam
        self.assertIn(b"%PDF", self.review(f"papers/{ExamAttempt.objects.get().id}/pdf/"))
        self.mark()
        self.staff(NUSRAT)
        self.assertEqual(self.review(), [])
        self.review(f"{self.exam.id}/", 404)
        self.mark(status=404)

    def test_no_new_exam_when_photos_fill_the_database(self):
        self.hand_in("one", "two")
        Doubt.objects.create(student=self.sara, subject=self.physics, text="?", photo=b"x" * 1000, photo_type="image/webp")
        Doubt.objects.create(student=self.sara, subject=self.physics, text="No photo")
        bytes_used = len(jpeg("one")) + len(jpeg("two")) + 1000
        self.assertAlmostEqual(services.photo_mb() * 1024 ** 2, bytes_used)
        self.staff(ADMIN)
        cq, mcq = (self.make_exam(type=kind, count=1, status="draft", start=dhaka(WED)) for kind in ("cq", "mcq"))
        with patch("exams.views.MAX_PHOTO_MB", 0):
            res = self.client.post(f"/api/exams/{cq.id}/publish/")
            self.assertEqual(res.status_code, 400)
            self.assertIn("delete the photos", res.json()["detail"])
            self.assertEqual(self.client.post(f"/api/exams/{mcq.id}/publish/").status_code, 200)
        self.assertEqual(self.client.post(f"/api/exams/{cq.id}/publish/").status_code, 200)

    def test_photos_go_only_when_all_are_marked(self):
        self.hand_in("one")
        self.at(WED)
        path = f"{self.exam.id}/photos/"
        self.staff(KARIM)
        self.review(path, 403, "delete")
        self.staff(ADMIN)
        self.review(path, 400, "delete")
        self.mark()
        self.review(path, 204, "delete")
        self.assertFalse(AnswerPage.objects.exists())
        self.client.force_authenticate(self.sara)
        self.assertEqual((self.result()["score"], self.result()["pageCount"]), (20, 0))
