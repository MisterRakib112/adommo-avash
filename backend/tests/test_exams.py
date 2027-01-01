"""Taking exams, results, ranks and the leaderboard. Uses the fixed clock of test_progress."""
import json
from datetime import timedelta
from unittest import skipUnless
from unittest.mock import patch

from django.core.management import CommandError, call_command
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext

from academics.models import Batch
from accounts.models import StudentProfile, User
from exams.models import Exam, ExamAttempt, ExamQuestion
from progress.models import DailyActivity, Mistake
from progress.services import streak
from questions.models import Question

from .test_api import ADMIN, KARIM, PLAIN_STATIC
from .test_practice import PracticeBase
from .test_progress import FRI, MON, SAT, THU, TUE, WED, dhaka

SECRETS = ("secret", "correct", "explanation", "score", "rank", "marks\":")


class ExamBase(PracticeBase):
    """An exam for the English SSC batch: Tuesday 13:00 to 13:30, 4 questions, b is always right."""

    def setUp(self):
        super().setUp()
        self.sara.date_joined = dhaka(MON)  # seed_demo uses the real date
        self.batch = Batch.objects.get(name="SSC 26 - English Version")
        self.questions = list(Question.objects.filter(chapter="Light").order_by("id"))
        self.exam = self.make_exam()

    def make_exam(self, start=None, count=4, batch=None, first=0, **fields):
        batch = batch or self.batch
        exam = Exam.objects.create(**{"title": "Light test", "version": batch.version, "level": batch.level,
                                      "subject": self.physics, "start_at": start or dhaka(TUE, "13:00"),
                                      "duration_minutes": 30, "status": "published", **fields})
        exam.batches.add(batch)
        for i, q in enumerate(self.questions[first:first + count]):
            ExamQuestion.objects.create(exam=exam, question=q, order=i + 1)
        return exam

    def student(self, name, phone, batch=None):
        user = User.objects.create_user(phone=phone, password="secret1", name=name)
        StudentProfile.objects.create(user=user, batch=batch or self.batch)
        return user

    def call(self, action="", status=200, exam=None, **data):
        method = {"": "get", "answers/": "put"}.get(action, "post")
        return self.send(method, f"exams/{(exam or self.exam).id}/{action}", status, **data)

    def save(self, picks, status=200, exam=None):
        return self.call("answers/", status, exam, answers=[{"question": q.id, "option": o} for q, o in picks.items()])

    def take(self, user, options, exam=None, hand_in=True):
        """options = "bba": the answers to the first questions"""
        exam = exam or self.exam
        self.client.force_authenticate(user)
        self.call("start/", exam=exam)
        questions = [eq.question for eq in exam.exam_questions.all()]
        if options:
            self.save(dict(zip(questions, options)), exam=exam)
        if hand_in:
            self.call("submit/", exam=exam)

    def result(self, status=200, exam=None):
        return self.get(f"results/{(exam or self.exam).id}/", status)

    def assertNoSecrets(self, *data):
        text = json.dumps(data).lower()
        for secret in SECRETS:
            self.assertNotIn(secret, text)


class ExamAccessTests(ExamBase):
    def test_students_only(self):
        calls = [("get", "exams/"), ("get", "exams/1/"), ("post", "exams/1/start/"), ("put", "exams/1/answers/"),
                 ("post", "exams/1/submit/"), ("get", "results/"), ("get", "results/1/"), ("get", "leaderboard/")]
        self.client.force_authenticate(None)
        for who, status in ((None, 401), (ADMIN, 403), (KARIM, 403)):
            if who:
                self.login(who)
            for method, path in calls:
                self.send(method, path, status)

    def test_only_published_exams_of_the_own_batch(self):
        other = Batch.objects.get(name="SSC 26 - Section A")
        hidden = [self.make_exam(batch=other), self.make_exam(status="draft")]
        self.assertEqual([e["id"] for e in self.get("exams/")["exams"]], [self.exam.id])
        self.at(TUE, "13:05")
        for exam in hidden:
            for action in ("", "start/", "submit/"):
                self.call(action, 404, exam)
            self.save({self.questions[0]: "b"}, 404, exam)
            self.result(404, exam)

    def test_a_student_cannot_use_the_attempt_of_another(self):
        self.at(TUE, "13:05")
        self.take(self.sara, "b", hand_in=False)
        self.client.force_authenticate(self.student("Mina", "01811111112"))
        self.save({self.questions[0]: "a"}, 404)
        self.call("submit/", 404)
        self.assertIsNone(self.call()["questions"])
        self.at(WED)
        self.result(404)
        self.assertEqual(self.get("results/"), [])
        self.assertEqual(ExamAttempt.objects.get().score, 1)

    def test_student_without_a_batch(self):
        self.client.force_authenticate(User.objects.create_user(phone="01811111111", password="secret1", name="New"))
        self.assertEqual(self.get("exams/")["exams"], [])
        self.assertEqual(self.get("results/"), [])
        self.assertEqual(self.get("leaderboard/")["rows"], [])
        self.call("start/", 404)

    def test_exams_from_before_the_student_joined_are_not_listed(self):
        new = self.student("New", "01811111111")
        self.client.force_authenticate(new)
        for joined, count in (("13:29", 1), ("13:30", 0)):
            User.objects.filter(id=new.id).update(date_joined=dhaka(TUE, joined))
            new.refresh_from_db()
            self.assertEqual(len(self.get("exams/")["exams"]), count)


class TimeTests(ExamBase):
    def test_nothing_before_the_start(self):
        self.at(TUE, "12:59")
        data = self.call()
        self.assertEqual((data["status"], data["questions"], data["questionCount"]), ("upcoming", None, 4))
        self.call("start/", 409)
        self.save({self.questions[0]: "b"}, 404)
        self.assertNoSecrets(data["questions"])
        self.assertFalse(ExamAttempt.objects.exists())

    def test_a_late_start_ends_at_the_same_time(self):
        self.at(TUE, "13:29")
        data = self.call("start/")
        self.assertEqual((data["status"], len(data["questions"])), ("running", 4))
        self.assertEqual(data["endAt"], self.call()["endAt"])
        self.at(TUE, "13:31")
        self.save({self.questions[0]: "b"}, 409)

    def test_no_start_after_the_end(self):
        self.at(TUE, "13:30")
        self.call("start/", 409)
        self.at(WED)
        self.call("start/", 409)

    def test_answers_are_taken_30_seconds_after_the_end(self):
        self.at(TUE, "13:10")
        self.call("start/")
        end = dhaka(TUE, "13:30")
        self.clock.stop()
        for seconds, status, score in ((29, 200, 1), (30, 409, 1)):
            with patch("django.utils.timezone.now", return_value=end + timedelta(seconds=seconds)):
                self.save({self.questions[seconds - 29]: "b"}, status)
                self.assertEqual(ExamAttempt.objects.get().score, score)
                self.assertIsNone(self.call()["questions"])
                self.assertEqual(self.call()["hasResult"], seconds == 30)
                self.result(404 if seconds == 29 else 200)  # no correct answers while answers are still taken
        self.clock.start()

    def test_starting_again_goes_on_with_the_same_try(self):
        self.at(TUE, "13:05")
        first = self.call("start/")
        self.save({self.questions[0]: "c"})
        self.at(TUE, "13:20")
        again = self.call("start/")
        self.assertEqual([(q["id"], q["options"]) for q in again["questions"]], [(q["id"], q["options"]) for q in first["questions"]])
        self.assertEqual({q["id"]: q["chosen"] for q in again["questions"]}[self.questions[0].id], "c")
        self.assertEqual(ExamAttempt.objects.get().started_at, dhaka(TUE, "13:05"))

    def test_shuffle_settings(self):
        ids = [q.id for q in self.questions]
        plain = self.make_exam(count=12, shuffle_questions=False, shuffle_options=False)
        mixed = self.make_exam(count=12)
        self.at(TUE, "13:05")
        rows = self.call("start/", exam=plain)["questions"]
        self.assertEqual([q["id"] for q in rows], ids)
        self.assertTrue(all([o["id"] for o in q["options"]] == list("abcd") for q in rows))
        rows = self.call("start/", exam=mixed)["questions"]
        self.assertNotEqual([q["id"] for q in rows], ids)
        self.assertCountEqual([q["id"] for q in rows], ids)
        self.assertTrue(any([o["id"] for o in q["options"]] != list("abcd") for q in rows))


class AnswerTests(ExamBase):
    def test_nothing_about_right_or_wrong_before_the_end(self):
        self.at(TUE, "13:05")
        saved = [self.call("start/"), self.save({self.questions[0]: "b"}), self.call(), self.call("submit/"), self.call(),
                 self.get("exams/")]
        for data in saved:
            data.pop("totalMarks", None)
            for e in data.get("exams", []):
                e.pop("totalMarks")
            for q in data.get("questions") or []:
                q.pop("marks")
        self.assertNoSecrets(saved)
        self.assertEqual(self.get("results/"), [])
        self.result(404)
        self.assertEqual(self.get("leaderboard/")["rows"], [])
        self.assertEqual(self.get()["today"]["questionsAnswered"], 0)
        self.assertEqual(self.get("mistakes/")["count"], 0)
        self.send("put", f"bookmarks/{self.questions[0].id}/", 404)
        self.assertEqual(Question.objects.get(id=self.questions[0].id).attempts, 0)

    def test_the_last_answer_counts(self):
        self.at(TUE, "13:05")
        self.call("start/")
        for option, score in (("a", 0), ("b", 1), ("b", 1), ("d", 0)):
            self.save({self.questions[0]: option})
            self.assertEqual(ExamAttempt.objects.get().score, score)

    def test_bad_answers_save_nothing(self):
        self.at(TUE, "13:05")
        self.call("start/")
        self.save({self.questions[0]: "b", self.questions[5]: "b"}, 400)  # not in this exam
        self.save({self.questions[0]: "b", self.questions[1]: "x"}, 400)
        self.save({}, 400)
        self.call("answers/", 400)
        self.assertFalse(ExamAttempt.objects.get().answers.exists())

    def test_handing_in_twice_counts_once(self):
        self.at(TUE, "13:05")
        self.take(self.sara, "bba")
        self.at(TUE, "13:15")
        self.assertTrue(self.call("submit/")["submitted"])
        self.assertEqual(ExamAttempt.objects.get().submitted_at, dhaka(TUE, "13:05"))
        self.save({self.questions[2]: "b"}, 409)  # no changes after handing in
        self.assertIsNone(self.call("start/")["questions"])
        self.at(TUE, "14:00")
        self.call("submit/")
        for _ in range(2):
            self.assertEqual(self.result()["score"], 2)
            self.get()
        day = DailyActivity.objects.get(student=self.sara)
        self.assertEqual((day.questions_answered, day.questions_correct), (3, 2))
        numbers = Question.objects.in_bulk([q.id for q in self.questions])
        self.assertEqual([(numbers[q.id].attempts, numbers[q.id].correct) for q in self.questions[:4]],
                         [(1, 1), (1, 1), (1, 0), (0, 0)])


    def test_a_timer_that_runs_ahead_does_not_hand_in(self):
        self.at(TUE, "13:05")
        self.call("start/")
        data = self.call("submit/", auto=True)
        self.assertFalse(data["submitted"])
        self.assertEqual(len(data["questions"]), 4)
        self.at(TUE, "13:30")
        self.assertTrue(self.call("submit/", auto=True)["submitted"])


class ResultTests(ExamBase):
    def test_never_handed_in_and_back_days_later(self):
        """Counts with the saved answers, for the day of the exam, and the time until the last saved answer."""
        self.met(MON, student=self.sara)
        DailyActivity.objects.create(student=self.sara, date=TUE, questions_answered=18)
        self.at(TUE, "13:05")
        self.call("start/")
        self.at(TUE, "13:12")
        self.save({self.questions[0]: "b", self.questions[1]: "a"})
        self.at(FRI)
        data = self.result()
        self.assertEqual([data[k] for k in ("score", "totalMarks", "correct", "wrong", "unanswered", "rank", "takers")],
                         [1, 4, 1, 1, 2, 1, 1])
        self.assertEqual([DailyActivity.objects.filter(student=self.sara, date=d).exists() for d in (TUE, FRI)], [True, False])
        day = DailyActivity.objects.get(student=self.sara, date=TUE)
        self.assertEqual((day.questions_answered, day.questions_correct, day.exam_seconds, day.goal_met), (20, 1, 420, True))
        self.assertEqual(streak(self.sara)["best"], 2)

    def test_time_until_handing_in_but_never_past_the_end(self):
        self.at(TUE, "13:10")
        self.call("start/")
        with patch("django.utils.timezone.now", return_value=dhaka(TUE, "13:30") + timedelta(seconds=20)):
            self.call("submit/")
        self.at(TUE, "14:00")
        self.get()
        self.assertEqual(DailyActivity.objects.get(student=self.sara).exam_seconds, 20 * 60)

    def test_a_past_day_keeps_its_goal(self):
        self.met(TUE, student=self.sara)
        self.client.put("/api/student/goals/", {"dailyQuestions": 200}, format="json")
        DailyActivity.objects.filter(student=self.sara).update(goal_met=True)
        self.at(TUE, "13:05")
        self.take(self.sara, "b")
        self.at(WED)
        self.get()
        self.assertTrue(DailyActivity.objects.get(student=self.sara, date=TUE).goal_met)

    def test_review_and_mistake_book(self):
        Mistake.objects.create(student=self.sara, question=self.questions[0], wrong_at=dhaka(MON))
        self.at(TUE, "13:05")
        paper = self.call("start/")["questions"]
        self.take(self.sara, "ba")
        self.at(TUE, "13:31")
        rows = self.result()["questions"]
        self.assertEqual([(q["id"], q["options"]) for q in rows], [(q["id"], q["options"]) for q in paper])
        by_id = {q["id"]: (q["chosen"], q["answer"]) for q in rows}
        for question, chosen, is_correct in ((0, "b", True), (1, "a", False), (2, None, False)):
            self.assertEqual(by_id[self.questions[question].id],
                             (chosen, {"isCorrect": is_correct, "correctOption": "b", "explanation": "SECRET"}))
        # Right = out of the book, wrong = in, no answer = not in
        book = self.get("mistakes/")["questions"]
        self.assertEqual([(q["id"], q["answer"]["correctOption"]) for q in book], [(self.questions[1].id, "b")])
        path = f"bookmarks/{self.questions[2].id}/"
        self.send("put", path, 200)
        self.assertEqual(self.get("bookmarks/")["questions"][0]["answer"]["correctOption"], "b")

    def test_started_without_any_answer(self):
        self.at(TUE, "13:05")
        self.call("start/")
        self.at(TUE, "14:00")
        data = self.result()
        self.assertEqual((data["score"], data["correct"], data["wrong"], data["unanswered"]), (0, 0, 0, 4))
        self.assertEqual(DailyActivity.objects.get(student=self.sara).questions_answered, 0)

    def test_rank_in_batch_with_ties(self):
        other = self.student("Other", "01811111110", Batch.objects.get(name="SSC 26 - Section A"))
        self.exam.batches.add(other.student_profile.batch)
        students = [self.student(n, f"0181111112{i}") for i, n in enumerate("ABCDE")]
        self.at(TUE, "13:05")
        for user, options in zip([*students, other], ["bbbb", "bbba", "bbb", "b", "", "bbbb"]):
            self.take(user, options)
        self.at(TUE, "14:00")
        for user, rank in zip(students, [1, 2, 2, 4, 5]):
            self.client.force_authenticate(user)
            data = self.result()
            self.assertEqual((data["rank"], data["takers"]), (rank, 5))
            self.assertEqual(self.get("results/")[0]["rank"], rank)
        self.client.force_authenticate(other)
        self.assertEqual((self.result()["rank"], self.result()["takers"]), (1, 1))
        # Moving to another batch changes nothing about old exams
        StudentProfile.objects.filter(user=students[0]).update(batch=other.student_profile.batch)
        self.client.force_authenticate(User.objects.get(id=students[0].id))
        data = self.result()
        self.assertEqual((data["rank"], data["takers"], data["batch"]), (1, 5, self.batch.name))

    def test_students_who_never_come_back_are_counted_by_the_others(self):
        self.at(TUE, "13:05")
        self.take(self.sara, "b", hand_in=False)
        self.client.force_authenticate(self.student("Mina", "01811111112"))
        self.at(TUE, "14:00")
        self.get()
        self.assertEqual(Question.objects.get(id=self.questions[0].id).attempts, 1)
        self.assertEqual(DailyActivity.objects.get(student=self.sara).questions_answered, 1)

    def test_home_page_shows_the_exam_until_it_is_handed_in(self):
        self.at(TUE, "13:05")
        self.assertEqual(len(self.get()["upcomingExams"]), 1)
        self.take(self.sara, "b")
        self.assertEqual(self.get()["upcomingExams"], [])


class CorrectedQuestionTests(ExamBase):
    """The teacher finds out that c is the right option of question 1, not b."""

    def setUp(self):
        super().setUp()
        self.admin = User.objects.get(phone=ADMIN[0])
        self.nila = self.student("Nila", "01811111122")
        self.at(TUE, "13:05")
        self.take(self.sara, "bb")  # 2 marks, will be 1
        self.take(self.nila, "ca")  # 0 marks, will be 1

    def correct(self, label, question=None):
        question = question or self.questions[0]
        self.client.force_authenticate(self.admin)
        options = [{"id": x, "text": f"text {x}", "isCorrect": x == label} for x in "abcd"]
        res = self.client.patch(f"/api/questions/{question.id}/", {"options": options}, format="json")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual([o["id"] for o in res.json()["options"] if o["isCorrect"]], [label])

    def scores(self):
        return [ExamAttempt.objects.get(exam=self.exam, student=s).score for s in (self.sara, self.nila)]

    def test_marks_ranks_and_review_follow(self):
        ExamQuestion.objects.filter(exam=self.exam, question=self.questions[0]).update(marks=3)
        self.at(TUE, "14:00")
        self.correct("c")
        self.assertEqual(self.scores(), [1, 3])
        for student, chosen, is_correct, rank in ((self.sara, "b", False, 2), (self.nila, "c", True, 1)):
            self.client.force_authenticate(student)
            data = self.result()
            row = next(q for q in data["questions"] if q["id"] == self.questions[0].id)
            self.assertEqual((data["rank"], row["chosen"], row["answer"]["isCorrect"], row["answer"]["correctOption"]),
                             (rank, chosen, is_correct, "c"))
        self.assertEqual([r["name"] for r in self.get("leaderboard/")["rows"]], ["Nila", "Sara"])

    def test_during_the_exam_and_back_again(self):
        late = self.student("Late", "01811111133")
        self.take(late, "", hand_in=False)
        self.correct("c")
        self.assertEqual(self.scores(), [1, 1])
        self.client.force_authenticate(late)
        self.save({self.questions[0]: "c"})
        self.assertEqual(ExamAttempt.objects.get(student=late).score, 1)
        self.correct("b")
        self.assertEqual(self.scores(), [2, 0])

    def test_other_exams_and_questions_stay(self):
        other = self.make_exam(first=4)
        self.take(self.sara, "bbb", other)
        self.correct("c")
        self.assertEqual(ExamAttempt.objects.get(exam=other).score, 3)
        self.correct("d", self.questions[3])  # nobody answered it
        self.assertEqual(self.scores(), [1, 1])

    def test_all_exams_with_the_question(self):
        again = self.make_exam(count=1)
        self.take(self.sara, "b", again)
        self.correct("c")
        self.assertEqual(ExamAttempt.objects.get(exam=again).score, 0)

    @override_settings(STORAGES=PLAIN_STATIC)
    def test_django_admin_site_too(self):
        question = self.questions[0]
        options = list(question.options.all())
        data = {f: getattr(question, f) or "" for f in ("version", "level", "type", "category", "board", "year", "institution",
                                                        "chapter", "text", "explanation", "attempts", "correct")}
        data |= {"attempts": 0, "correct": 0, "subject": question.subject_id, "created_by": self.admin.id, "options-TOTAL_FORMS": 4, "options-INITIAL_FORMS": 4,
                 "parts-TOTAL_FORMS": 0, "parts-INITIAL_FORMS": 0}
        for i, o in enumerate(options):
            data |= {f"options-{i}-id": o.id, f"options-{i}-question": question.id, f"options-{i}-label": o.label, f"options-{i}-text": o.text}
            if o.label == "c":
                data[f"options-{i}-is_correct"] = "on"
        self.client.force_authenticate(None)
        self.client.force_login(self.admin, backend="django.contrib.auth.backends.ModelBackend")
        res = self.client.post(f"/django-admin/questions/question/{question.id}/change/", data)
        self.assertEqual(res.status_code, 302, res.context and res.context["errors"])
        self.assertEqual(self.scores(), [1, 1])


class NoLeakTests(ExamBase):
    """The questions of an exam that is not over are out of every place that shows answers."""

    def setUp(self):
        super().setUp()
        Exam.objects.all().delete()
        self.set = self.start()
        self.wrong = {q["id"] for q in self.set["questions"][:5]}
        for q in self.set["questions"][:5]:
            self.answer(self.set, q, "a")
            self.send("put", f"bookmarks/{q['id']}/", 200)

    def test_practice_mistakes_and_bookmarks(self):
        self.exam = self.make_exam(count=12)
        for clock in ("12:30", "13:10", "13:30"):
            self.at(TUE, clock)
            for path in ("mistakes/", "bookmarks/"):
                self.assertEqual(self.get(path), {"count": 0, "questions": []})
                self.start(400, source=path[:-1])
            menu = self.get("practice/")
            self.assertEqual((menu["mistakeCount"], menu["bookmarkCount"]), (0, 0))
            self.start(400)
            for q in self.set["questions"][4:6]:  # answered before, and not answered yet
                self.assertNotIn("SECRET", json.dumps(self.answer(self.set, q, status=400)))
        self.at(TUE, "13:31")
        self.assertEqual({q["id"] for q in self.get("mistakes/")["questions"]}, self.wrong)
        self.assertEqual(self.get("bookmarks/")["count"], 5)
        self.assertEqual(len(self.start(source="mistakes")["questions"]), 5)
        self.answer(self.set, self.set["questions"][5])

    def test_review_of_an_old_exam_hides_what_the_next_exam_asks(self):
        self.exam = self.make_exam()
        self.at(TUE, "13:05")
        self.take(self.sara, "bbbb")
        self.make_exam(start=dhaka(WED, "13:00"), first=3, status="draft")
        self.at(TUE, "14:00")
        data = self.result()
        self.assertEqual({q["id"] for q in data["questions"] if not q["answer"]}, {self.questions[3].id})
        self.assertEqual(data["score"], 4)
        self.at(WED, "14:00")
        self.assertTrue(all(q["answer"] for q in self.result()["questions"]))


class LeaderboardTests(ExamBase):
    def board(self, period="weekly"):
        data = self.get(f"leaderboard/?period={period}")
        return [(r["rank"], r["name"], r["marks"], r["exams"]) for r in data["rows"]], data

    def test_periods_names_and_ties(self):
        mina = self.student("Md. Mina Begum", "01811111112")
        Exam.objects.all().delete()
        exams = [self.make_exam(start=dhaka(day, "13:00")) for day in (SAT - timedelta(days=1), SAT, TUE)]
        for exam, sara, other in zip(exams, ("bbbb", "bb", "b"), ("", "b", "bb")):
            self.at(exam.start_at.date(), "13:05")
            self.take(self.sara, sara, exam)
            self.take(mina, other, exam)
        self.assertEqual(self.board("daily")[0], [])  # still running
        self.at(TUE, "14:00")
        self.assertEqual(self.board("daily")[0], [(1, "Mina", 2, 1), (2, "Sara", 1, 1)])
        self.assertEqual(self.board("weekly")[0], [(1, "Mina", 3, 2), (1, "Sara", 3, 2)])
        self.assertEqual(self.board("monthly")[0], [(1, "Sara", 7, 3), (2, "Mina", 3, 3)])
        data = self.board()[1]
        self.assertEqual(set(data["rows"][0]), {"rank", "name", "batch", "marks", "exams", "isMe"})
        self.assertEqual((data["from"], data["to"], data["me"]["name"]), (SAT.isoformat(), TUE.isoformat(), "Mina"))
        for secret in ("018", "017", "Begum", "Khan"):
            self.assertNotIn(secret, json.dumps(data["rows"]))
        self.get("leaderboard/?period=yearly", 400)

    def test_who_is_on_it(self):
        bangla = self.student("Bangla", "01811111110", Batch.objects.get(name="SSC 26 - Section A"))
        other_exam = self.make_exam(batch=bangla.student_profile.batch)
        gone, zero = self.student("Gone", "01811111112"), self.student("Zero", "01811111113")
        self.at(TUE, "13:05")
        self.take(bangla, "bbbb", other_exam)
        self.take(gone, "bbb")
        self.take(zero, "aaa")
        for i in range(11):
            self.take(self.student(f"S{i:02}", f"018111112{i:02}"), "bb")
        self.take(self.sara, "b")
        User.objects.filter(id=gone.id).update(is_active=False)
        self.at(TUE, "14:00")
        rows, data = self.board("daily")
        self.assertEqual([r[1] for r in rows], [f"S{i:02}" for i in range(10)])
        self.assertEqual((data["me"]["rank"], data["me"]["marks"], data["me"]["isMe"]), (12, 1, True))
        self.client.force_authenticate(zero)
        self.assertIsNone(self.board("daily")[1]["me"])


class ExamQueryCountTests(ExamBase):
    def count(self, call):
        with CaptureQueriesContext(connection) as queries:
            call()
        return len(queries)

    def test_same_number_of_queries_with_more_data(self):
        paths = ["overview/", "exams/", "results/", f"results/{self.exam.id}/", "leaderboard/"]
        self.at(TUE, "13:05")
        self.take(self.sara, "ba")
        small = self.make_exam(start=dhaka(THU, "13:00"), count=1)
        big = self.make_exam(start=dhaka(THU, "13:00"), count=12)
        self.at(TUE, "14:00")
        self.get()
        few = [self.count(lambda: self.get(p)) for p in paths]
        self.assertLessEqual(max(few), 12)
        for i in range(5):
            exam = self.make_exam(start=dhaka(WED, f"1{i}:00"))
            self.at(WED, f"1{i}:05")
            self.take(self.student(f"S{i}", f"0181111112{i}"), "bb", exam)
            self.take(self.sara, "ba", exam)
        self.at(WED, "23:00")
        self.get()
        self.assertEqual([self.count(lambda: self.get(p)) for p in paths], few)

        self.at(THU, "13:05")
        for action, data in (("start/", None), ("", None), ("answers/", 1), ("submit/", None)):
            numbers = []
            for exam, n in ((small, 1), (big, 12)):
                rows = [{"question": eq.question_id, "option": "b"} for eq in exam.exam_questions.all()[:n]]
                numbers.append(self.count(lambda: self.call(action, exam=exam, **({"answers": rows} if data else {}))))
            self.assertEqual(numbers[0], numbers[1], action)


class SeedExamTests(ExamBase):
    @skipUnless(connection.vendor == "sqlite", "the command only works on SQLite")
    def test_makes_exams_and_can_run_again(self):
        Exam.objects.all().delete()
        for _ in range(2):
            call_command("seed_exam_demo", verbosity=0)
        self.sara.refresh_from_db()
        self.assertEqual([e["status"] for e in self.get("exams/")["exams"]], ["upcoming", "running", *["finished"] * 7])
        self.assertEqual(len(self.get("results/")), 6)

    def test_sqlite_only(self):
        with patch.object(connection, "vendor", "postgresql"), self.assertRaises(CommandError):
            call_command("seed_exam_demo", verbosity=0)
        self.assertEqual(Exam.objects.count(), 1)
