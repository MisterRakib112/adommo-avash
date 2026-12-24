"""Practice sets, the mistake book and bookmarks. Uses the fixed clock of test_progress."""
import json

from django.db import connection
from django.test.utils import CaptureQueriesContext

from academics.models import Subject
from accounts.models import User
from exams.models import Exam, ExamQuestion
from progress.models import Bookmark, DailyActivity, Mistake, PracticeAnswer
from questions.models import McqOption, Question

from .test_api import ADMIN, KARIM
from .test_progress import TUE, ProgressBase, dhaka


class PracticeBase(ProgressBase):
    def setUp(self):
        super().setUp()
        self.sara = User.objects.get(phone="01700000009")  # SSC, English version
        self.physics = Subject.objects.get(name="Physics")
        self.add_questions(12)
        self.client.force_authenticate(self.sara)

    def add_questions(self, count, chapter="Light", **fields):
        for i in range(count):
            q = Question.objects.create(**{"version": "en", "level": "ssc", "category": "advanced", "subject": self.physics,
                                           "chapter": chapter, "text": f"Q{i}", "explanation": "SECRET", **fields})
            McqOption.objects.bulk_create([McqOption(question=q, label=x, text=x, is_correct=x == "b") for x in "abcd"])

    def send(self, method, path, status, **data):
        res = getattr(self.client, method)(f"/api/student/{path}", data, format="json")
        self.assertEqual(res.status_code, status, res.content)
        return res.json() if res.content else None

    def start(self, status=201, **data):
        return self.send("post", "practice/sets/", status, **(data or {"subject": self.physics.id, "chapter": "Light"}))

    def answer(self, practice_set, question, option="b", status=200, seconds=0):
        return self.send("post", f"practice/sets/{practice_set['id']}/answer/", status,
                         question=question["id"], option=option, seconds=seconds)

    def today(self):
        day = DailyActivity.objects.filter(student=self.sara, date=TUE).first()
        return (day.questions_answered, day.questions_correct, day.practice_seconds) if day else (0, 0, 0)


class PracticeAccessTests(PracticeBase):
    def test_students_only(self):
        calls = [("get", "practice/"), ("post", "practice/sets/"), ("post", "practice/sets/1/answer/"), ("get", "mistakes/"),
                 ("get", "bookmarks/"), ("put", "bookmarks/1/"), ("delete", "bookmarks/1/")]
        self.client.force_authenticate(None)
        for who, status in ((None, 401), (ADMIN, 403), (KARIM, 403)):
            if who:
                self.login(who)
            for method, path in calls:
                self.send(method, path, status)

    def test_another_student_gets_nothing_of_it(self):
        mine = self.start()
        question = mine["questions"][0]
        self.answer(mine, question, "a")
        self.send("put", f"bookmarks/{question['id']}/", 200)
        self.client.force_authenticate(User.objects.get(phone="01700000007"))
        self.answer(mine, mine["questions"][1], status=404)
        self.send("put", f"bookmarks/{question['id']}/", 404)
        self.send("delete", f"bookmarks/{question['id']}/", 204)
        self.start(400, source="mistakes")
        self.start(400, source="bookmarks")
        for path in ("mistakes/", "bookmarks/"):
            self.assertEqual(self.get(path), {"count": 0, "questions": []})
        self.assertTrue(Bookmark.objects.filter(student=self.sara).exists())


class MenuTests(PracticeBase):
    def test_only_the_level_and_version_of_the_student(self):
        self.add_questions(1, chapter="Bangla", version="bn")
        self.add_questions(1, chapter="HSC", level="hsc")
        self.add_questions(1, chapter="Creative", type="cq")
        data = self.get("practice/")
        self.assertTrue(data["isOpen"])
        chapters = {s["name"]: {c["name"]: c["questionCount"] for c in s["chapters"]} for s in data["subjects"]}
        self.assertEqual(chapters["Physics"], {"Force": 1, "Light": 12})
        self.assertEqual(chapters["Biology"], {})
        for chapter in ("Bangla", "HSC", "Creative"):
            self.start(400, subject=self.physics.id, chapter=chapter)

    def test_hsc_and_students_without_a_batch(self):
        self.client.force_authenticate(self.rafi)
        self.add_questions(1, level="hsc", version="bn")
        data = self.get("practice/")
        self.assertEqual((data["level"], data["isOpen"]), ("hsc", True))
        self.assertEqual({s["name"]: s["chapters"] for s in data["subjects"]}["Physics"], [{"name": "Light", "questionCount": 1}])
        self.assertEqual(len(self.start()["questions"]), 1)
        self.client.force_authenticate(User.objects.create_user(phone="01811111111", password="secret1", name="New"))
        self.assertFalse(self.get("practice/")["isOpen"])
        self.start(400)

    def test_questions_of_an_exam_are_held_back_until_it_is_over(self):
        exam = Exam.objects.create(title="Soon", version="en", level="ssc", subject=self.physics,
                                   start_at=dhaka(TUE, "13:00"), duration_minutes=60)
        for i, q in enumerate(Question.objects.filter(chapter="Light")):
            ExamQuestion.objects.create(exam=exam, question=q, order=i)
        self.start(400)
        self.at(TUE, "14:00")
        self.start(400)
        self.at(TUE, "17:00")
        self.assertEqual(len(self.start()["questions"]), 10)

    def test_bad_requests(self):
        self.start(400, source="everything")
        self.start(400, subject="abc", chapter="Light")
        self.start(400, subject=self.physics.id)


class AnswerTests(PracticeBase):
    def test_the_answer_is_never_sent_before_answering(self):
        practice_set = self.start()
        self.assertEqual(len(practice_set["questions"]), 10)
        text = json.dumps([practice_set, self.get("practice/")]).lower()
        for secret in ("secret", "correct", "explanation"):
            self.assertNotIn(secret, text)
        question = practice_set["questions"][0]
        self.assertEqual(question["options"][0], {"id": "a", "text": "a"})
        # Saving a question before answering it does not show the answer either
        self.send("put", f"bookmarks/{question['id']}/", 200)
        self.assertIsNone(self.get("bookmarks/")["questions"][0]["answer"])
        self.answer(practice_set, question)
        self.assertEqual(self.get("bookmarks/")["questions"][0]["answer"], {"correctOption": "b", "explanation": "SECRET"})

    def test_right_and_wrong(self):
        practice_set = self.start()
        first, second = practice_set["questions"][:2]
        self.assertEqual(self.answer(practice_set, first),
                         {"isCorrect": True, "chosen": "b", "correctOption": "b", "explanation": "SECRET"})
        self.assertEqual(self.answer(practice_set, second, "c"),
                         {"isCorrect": False, "chosen": "c", "correctOption": "b", "explanation": "SECRET"})
        self.assertEqual(self.today()[:2], (2, 1))
        numbers = Question.objects.in_bulk([first["id"], second["id"]])
        self.assertEqual((numbers[first["id"]].attempts, numbers[first["id"]].correct), (1, 1))
        self.assertEqual((numbers[second["id"]].attempts, numbers[second["id"]].correct), (1, 0))
        overview = self.get()["today"]
        self.assertEqual((overview["questionsAnswered"], overview["questionsCorrect"]), (2, 1))

    def test_the_same_answer_twice_counts_once(self):
        practice_set = self.start()
        question = practice_set["questions"][0]
        self.at(TUE, "12:30")
        first = self.answer(practice_set, question, "a", seconds=30)
        self.assertEqual(self.answer(practice_set, question, "a", seconds=30), first)
        self.assertEqual(self.answer(practice_set, question, "b", seconds=30), first)  # no second try
        self.assertEqual(self.today(), (1, 0, 30))
        self.assertEqual(Question.objects.get(id=question["id"]).attempts, 1)
        self.assertEqual(Mistake.objects.count(), 1)

    def test_seconds_are_capped(self):
        practice_set = self.start()
        one, two, three, four = practice_set["questions"][:4]
        self.at(TUE, "12:03")  # 180 seconds after the set was started
        self.answer(practice_set, one, seconds=99999)
        self.assertEqual(self.today()[2], 120)
        self.answer(practice_set, two, seconds=100)
        self.assertEqual(self.today()[2], 180)
        self.answer(practice_set, three, seconds=10)
        self.assertEqual(self.today()[2], 180)
        self.answer(practice_set, four, status=400, seconds=-5)

    def test_bad_answers(self):
        practice_set = self.start()
        self.answer(practice_set, practice_set["questions"][0], "e", status=400)
        self.answer(practice_set, {"id": Question.objects.get(chapter="Force", version="en").id}, status=404)
        self.answer({"id": 999}, practice_set["questions"][0], status=404)
        self.assertEqual(self.today(), (0, 0, 0))

    def test_new_questions_come_first(self):
        done = self.start()
        for q in done["questions"]:
            self.answer(done, q)
        new = {q["id"] for q in self.start()["questions"]} - {q["id"] for q in done["questions"]}
        self.assertEqual(len(new), 2)

    def test_a_question_in_use_can_still_be_deleted(self):
        practice_set = self.start()
        self.answer(practice_set, practice_set["questions"][0], "a")
        self.client.force_authenticate(User.objects.get(phone=ADMIN[0]))
        self.assertEqual(self.client.delete(f"/api/questions/{practice_set['questions'][0]['id']}/").status_code, 204)


class MistakeBookTests(PracticeBase):
    def test_in_after_a_wrong_answer_out_after_a_correct_one(self):
        practice_set = self.start()
        one, two = practice_set["questions"][:2]
        self.answer(practice_set, one, "a")
        self.at(TUE, "12:10")
        self.answer(practice_set, two, "a")
        book = self.get("mistakes/")
        self.assertEqual((book["count"], [q["id"] for q in book["questions"]]), (2, [two["id"], one["id"]]))
        self.assertEqual(book["questions"][0]["answer"]["correctOption"], "b")
        self.assertEqual(self.get("practice/")["mistakeCount"], 2)

        self.at(TUE, "12:20")
        retry = self.start(source="mistakes")
        self.assertEqual([q["id"] for q in retry["questions"]], [one["id"], two["id"]])  # oldest first
        self.assertNotIn("answer", retry["questions"][0])
        self.answer(retry, one, "b")
        self.answer(retry, two, "c")
        self.assertEqual([q["id"] for q in self.get("mistakes/")["questions"]], [two["id"]])
        self.assertEqual(self.today()[:2], (4, 1))


class BookmarkTests(PracticeBase):
    def test_add_list_practise_remove(self):
        question = self.start()["questions"][0]
        path = f"bookmarks/{question['id']}/"
        self.send("put", path, 200)
        self.send("put", path, 200)
        self.assertEqual(self.get("bookmarks/")["count"], 1)
        self.assertTrue(self.start(source="bookmarks")["questions"][0]["bookmarked"])
        self.send("delete", path, 204)
        self.send("delete", path, 204)
        self.assertEqual(self.get("bookmarks/")["count"], 0)

    def test_only_questions_the_student_was_given(self):
        self.send("put", f"bookmarks/{Question.objects.filter(version='bn').first().id}/", 404)
        self.send("put", "bookmarks/99999/", 404)


class QueryCountTests(PracticeBase):
    def count(self, call):
        with CaptureQueriesContext(connection) as queries:
            call()
        return len(queries)

    def test_same_number_of_queries_with_more_data(self):
        practice_set = self.start()
        calls = {
            "menu": lambda: self.get("practice/"),
            "set": lambda: self.start(source="mistakes"),
            "mistakes": lambda: self.get("mistakes/"),
            "bookmarks": lambda: self.get("bookmarks/"),
        }

        def add(questions):
            for q in questions:
                self.answer(practice_set, q, "a")
                self.send("put", f"bookmarks/{q['id']}/", 200)

        add(practice_set["questions"][:1])
        few = {name: self.count(call) for name, call in calls.items()}
        add(practice_set["questions"][1:])
        self.add_questions(3, chapter="Sound")
        self.assertEqual({name: self.count(call) for name, call in calls.items()}, few)
        self.assertLessEqual(max(few.values()), 10)
        self.assertEqual(PracticeAnswer.objects.filter(answered_at__isnull=False).count(), 10)
