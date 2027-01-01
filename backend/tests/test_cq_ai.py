"""AI suggestions in CQ review, with a made-up Groq: nothing is sent."""
import io
import json
import urllib.error
from unittest.mock import patch

from django.test import override_settings

from exams import ai
from exams.models import CqMark, ExamAttempt

from .test_api import ADMIN, NUSRAT
from .test_cq_exams import SECRET, CqExamBase
from .test_progress import TUE


class FakeGroq:
    """Reads 1 (a) and 2 (b) on every page and gives every part full marks. Put errors in `errors` to get those first."""

    def __init__(self):
        self.requests, self.errors, self.change = [], [], None

    def __call__(self, request, timeout):
        body = json.loads(request.data)
        self.requests.append(body)
        if self.errors:
            raise self.errors.pop(0)
        schema = body["response_format"]["json_schema"]["schema"]["properties"]
        if "piece_1" in schema:
            reply = {x: {"question": 2, "part": "b"} for x in schema}  # the tests change this
        elif "pieces" in schema:
            reply = {"pieces": [{"question": 1, "part": "a", "text": "একক"}, {"question": 2, "part": "b", "text": "$F=ma$"}]}
        else:
            reply = {x: {"comment": "ঠিক", "marks": p["properties"]["marks"]["enum"][-1]} for x, p in schema.items()}
        choice = {"finish_reason": "stop", "message": {"content": json.dumps(self.change(reply) if self.change else reply)}}
        return io.BytesIO(json.dumps({"choices": [choice]}).encode())


def http_error(code, **headers):
    return urllib.error.HTTPError(ai.URL, code, "", {k.replace("_", "-"): v for k, v in headers.items()}, io.BytesIO(b"{}"))


@override_settings(GROQ_API_KEY="made-up")
class AiTests(CqExamBase):
    def setUp(self):
        super().setUp()
        self.groq = FakeGroq()
        fake = patch("exams.ai.urllib.request.urlopen", self.groq)
        fake.start()
        self.addCleanup(fake.stop)
        self.hand_in("one", "two")
        self.staff(ADMIN)
        self.paper = ExamAttempt.objects.get()

    def step(self, status=200, paper=None):
        return self.review(f"papers/{(paper or self.paper).id}/ai/", status, "post")

    def test_two_photos_then_two_questions(self):
        steps = [self.step() for _ in range(5)]
        self.assertEqual([(s["pagesDone"], s["matched"], s["questionsDone"], s["wait"]) for s in steps],
                         [(1, False, 0, 0), (2, False, 0, 0), (2, True, 0, 0), (2, True, 1, 0), (2, True, 2, 0)])
        self.step()  # all done, so nothing more is sent
        self.assertEqual(len(self.groq.requests), 4)  # every number was written, so matching cost nothing

        first, _, third, _ = self.groq.requests
        self.assertTrue(first["messages"][1]["content"][0]["image_url"]["url"].startswith("data:image/jpeg;base64,"))
        self.assertNotIn(SECRET, json.dumps(first))  # the reader must not know the right answers
        for piece in (f"{SECRET} d", "একক"):
            self.assertIn(piece, third["messages"][1]["content"])
        self.assertNotIn("$F=ma$", third["messages"][1]["content"])  # belongs to question 2
        self.assertNotIn(self.sara.name, json.dumps(self.groq.requests))
        self.assertNotIn(self.sara.phone, json.dumps(self.groq.requests))

        shown = self.review(f"{self.exam.id}/")
        self.assertTrue(shown["aiReady"])
        marks = shown["papers"][0]["ai"]["marks"]
        self.assertEqual([m["marks"] for m in marks], [1, 2, 3, 4, 2, 4, 4])
        self.assertEqual((marks[0]["read"], marks[0]["comment"], marks[1]["read"]), ("একক\nএকক", "ঠিক", ""))

    def test_a_suggestion_is_not_a_mark(self):
        for _ in range(5):
            self.step()
        self.paper.refresh_from_db()
        self.assertEqual((self.paper.score, self.paper.marked_at, CqMark.objects.count()), (0, None, 0))
        self.at(TUE, "13:45")
        self.client.force_authenticate(self.sara)
        self.result(404)
        self.staff(ADMIN)
        self.mark()
        self.client.force_authenticate(self.sara)
        self.assertNotIn("ঠিক", json.dumps(self.result(), ensure_ascii=False))

    def test_limits_and_errors_keep_what_is_done(self):
        self.step()
        self.groq.errors = [http_error(429, retry_after="7.2")]
        busy = self.step()
        self.assertEqual((busy["wait"], busy["pagesDone"]), (8, 1))
        for error, text in ((http_error(429, retry_after="5000"), "today"), (http_error(401), "GROQ_API_KEY"), (http_error(413), "too long"),
                            (http_error(500), "Try again"), (TimeoutError(), "did not answer")):
            self.groq.errors = [error]
            self.assertIn(text, self.step(503)["detail"])
        self.assertEqual(self.step()["pagesDone"], 2)
        self.assertTrue(self.step()["matched"])
        for bad in (lambda r: {}, lambda r: {**r, "a": {"comment": "", "marks": 9}}, lambda r: []):
            self.groq.change = bad
            self.assertIn("unclear", self.step(503)["detail"])
        self.groq.change = None
        self.assertEqual(self.step()["questionsDone"], 1)

    def test_nothing_written_costs_no_request(self):
        self.groq.change = lambda r: {"pieces": []}
        for _ in range(5):
            last = self.step()
        self.assertEqual(len(self.groq.requests), 2)
        self.assertEqual({m["marks"] for m in last["marks"]}, {0})

    def test_answers_without_a_question_number_are_matched_from_the_whole_paper(self):
        """ict2: "ক নং" without a question, and two questions had the same part (a). Page 1 alone cannot show which one it is."""
        read = {"pieces": [{"question": 0, "part": "a", "text": "একক"}, {"question": 0, "part": "b", "text": "$F=ma$"}]}
        matched = {"piece_1": (2, "a"), "piece_2": (2, "b"), "piece_3": (2, "c"), "piece_4": (0, "?")}
        self.groq.change = lambda r: read if "pieces" in r else \
            {k: {"question": matched[k][0], "part": matched[k][1]} for k in r} if "piece_1" in r else r
        self.step()
        self.assertEqual(self.step()["lost"], [])  # not matched yet, so not lost either
        after = self.step()
        self.assertEqual((after["matched"], after["lost"]), (True, ["$F=ma$"]))
        prompt = self.groq.requests[2]["messages"][1]["content"]
        for text in ("Question 2", "Story: ", "(a) Part a?", 'number="4" question_written="no" part_written="b"', "একক"):
            self.assertIn(text, prompt)
        self.assertNotIn(SECRET, prompt)
        self.step()
        done = self.step()
        read_at = {(m["question"], m["part"]): m["read"] for m in done["marks"]}
        first, second = self.exam.exam_questions.values_list("question_id", flat=True)
        self.assertEqual((read_at[first, "a"], read_at[second, "a"], read_at[second, "b"]), ("", "একক", "$F=ma$"))

    def test_bangla_letters_become_our_parts(self):
        letters = ["ক", "খ", "গ", "ঘ", "c"]
        self.groq.change = lambda r: {"pieces": [{"question": 1, "part": x, "text": x} for x in letters]}
        self.step()
        allowed = self.groq.requests[0]["response_format"]["json_schema"]["schema"]["properties"]["pieces"]["items"]["properties"]["part"]["enum"]
        self.assertEqual(allowed, ["a", "b", "c", "d", "ক", "খ", "গ", "ঘ", "?"])
        self.paper.refresh_from_db()
        (pieces,) = self.paper.ai["pages"].values()
        self.assertEqual([p["part"] for p in pieces], ["a", "b", "c", "d", "c"])

    def test_ask_again_starts_from_the_first_photo(self):
        for _ in range(5):
            self.step()
        again = self.client.post(f"/api/cq-review/papers/{self.paper.id}/ai/", {"again": True}, format="json").json()
        self.assertEqual((again["pagesDone"], again["matched"], again["questionsDone"], again["marks"]), (1, False, 0, []))
        self.assertEqual(self.step()["pagesDone"], 2)

    def test_who_and_when(self):
        self.staff(NUSRAT)
        self.step(404)
        mina = self.student("Mina", "01811111112")
        self.client.force_authenticate(mina)
        self.step(403)
        self.call("start/")
        self.staff(ADMIN)
        self.step(409, ExamAttempt.objects.get(student=mina))  # still writing
        self.at(TUE, "13:45")
        self.step(400, ExamAttempt.objects.get(student=mina))  # no photos
        with override_settings(GROQ_API_KEY=""):
            self.assertIn("not set up", self.step(503)["detail"])
            self.assertFalse(self.review(f"{self.exam.id}/")["aiReady"])
        self.assertEqual(self.groq.requests, [])

    def test_pictures_are_described(self):
        self.assertEqual(ai.without_links("x ![AND gate](/a/b.png) y"), "x [Picture: AND gate] y")
