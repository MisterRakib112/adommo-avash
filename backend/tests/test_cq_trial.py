"""The AI marking trial, with a made-up AI: nothing is sent and nothing is paid."""
import csv
import io
import json
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest import skipUnless
from unittest.mock import patch

from django.core.management import CommandError, call_command
from django.test import TestCase

from academics.models import Subject
from questions.management.commands import cq_trial
from questions.marking import MarkingError, mark
from questions.models import CqPart, Question

try:
    import PIL
except ImportError:  # it comes with requirements-trial.txt
    PIL = None

PHOTO = b"\xff\xd8\xff made up"


class FakeAI:
    """Gives every part `less` marks under its full marks"""

    def __init__(self, less=0, stop_reason="end_turn", text=None):
        self.less, self.stop_reason, self.text, self.requests = less, stop_reason, text, []
        self.messages, self.key_error = self, None
        self.models = SimpleNamespace(list=self.check_key)

    def check_key(self, limit):
        if self.key_error:
            raise self.key_error

    def create(self, **request):
        self.requests.append(request)
        parts = request["output_config"]["format"]["schema"]["properties"]
        reply = {x: {"read": "= 5 N", "comment": "ভালো", "marks": max(0, p["properties"]["marks"]["enum"][-1] - self.less)} for x, p in parts.items()}
        return SimpleNamespace(stop_reason=self.stop_reason, usage=SimpleNamespace(input_tokens=10_000, output_tokens=1_000),
                               content=[SimpleNamespace(type="thinking"), SimpleNamespace(type="text", text=self.text or json.dumps(reply))])


class Base(TestCase):
    def setUp(self):
        subject = Subject.objects.create(name="Physics", for_ssc=True, for_hsc=True)
        self.question = Question.objects.create(type="cq", version="bn", level="ssc", category="advanced", subject=subject, chapter="বল", text="একটি গাড়ি")
        self.parts = CqPart.objects.bulk_create(
            CqPart(question=self.question, label=x, text=f"প্রশ্ন {x}", marks=m, model_answer=f"উত্তর {x}") for x, m in zip("abcd", (1, 2, 3, 4)))


class MarkTests(Base):
    def mark(self, ai):
        return mark(ai, "claude-opus-5-6", self.question, self.parts, [PHOTO, PHOTO])

    def test_marks_and_request(self):
        ai = FakeAI(less=1)
        result, _ = self.mark(ai)
        self.assertEqual([r["marks"] for r in result.values()], [0, 1, 2, 3])
        *photos, text = ai.requests[0]["messages"][0]["content"]
        self.assertEqual([p["source"]["media_type"] for p in photos], ["image/jpeg"] * 2)
        for piece in ("একটি গাড়ি", 'label="d" full_marks="4"', "প্রশ্ন d", "উত্তর d"):
            self.assertIn(piece, text["text"])

    def test_a_bad_reply_is_never_a_mark(self):
        too_many = {x: {"read": "", "comment": "", "marks": 5} for x in "abcd"}
        for ai in (FakeAI(stop_reason="refusal"), FakeAI(stop_reason="max_tokens"), FakeAI(text="{"), FakeAI(text="{}"),
                   FakeAI(text="[]"), FakeAI(text=json.dumps(too_many))):
            with self.assertRaises(MarkingError):
                self.mark(ai)


class TrialTests(Base):
    def setUp(self):
        super().setUp()
        place = tempfile.TemporaryDirectory()
        self.addCleanup(place.cleanup)
        self.folder = Path(place.name) / "trial"
        self.ai = FakeAI()
        sdk = SimpleNamespace(Anthropic=lambda: self.ai, AnthropicError=OSError)
        for patcher in (patch.dict(sys.modules, {"anthropic": sdk, **({} if PIL else {"PIL": SimpleNamespace()})}),
                        patch.object(cq_trial, "small_photo", lambda path: PHOTO)):
            patcher.start()
            self.addCleanup(patcher.stop)

    def files(self, *rows, photos=1):
        self.folder.mkdir(exist_ok=True)
        (self.folder / "marks.csv").write_text("\n".join(["answer,question,a,b,c,d", *rows, ",,,,,"]), encoding="utf-8-sig")
        for row in rows:
            place = self.folder / row.split(",")[0]
            place.mkdir(exist_ok=True)
            for i in range(photos):
                (place / f"{i}.JPG").write_bytes(PHOTO)

    def trial(self, *args):
        out = io.StringIO()
        call_command("cq_trial", *args, folder=self.folder, stdout=out, stderr=out)
        return out.getvalue()

    def test_first_time_makes_the_file(self):
        with self.assertRaisesMessage(CommandError, "Fill it in"):
            self.trial()
        with self.assertRaisesMessage(CommandError, "no answers yet"):
            self.trial()

    def test_only_checks_without_run(self):
        self.files(f"1,{self.question.id},1,2,3,4", photos=3)
        out = self.trial()
        self.assertIn("1 answers are ready. 3 checks to do", out)
        self.assertIn("Nothing was sent", out)
        self.assertEqual(self.ai.requests, [])

    def test_run_report_and_never_pay_twice(self):
        self.files(f"1,{self.question.id},1,2,3,4", f"2,{self.question.id},0,0,3,3")  # the AI gives 10 to both
        out = self.trial("--run")
        self.assertEqual(len(self.ai.requests), 6)
        for line in ("claude-haiku-5-5, 2 answers", "exactly the teacher's marks: 62%", "within 1 mark of the teacher's total: 50%",
                     "total: 2.0 marks, largest 4", "2.0 marks more than", "Cost: $0.0600 per answer"):
            self.assertIn(line, out)
        with (self.folder / "results.csv").open(encoding="utf-8-sig", newline="") as file:
            rows = list(csv.DictReader(file))
        self.assertEqual((len(rows), rows[0]["what_the_ai_read"], rows[0]["comment"]), (24, " = 5 N", "ভালো"))

        self.files(f"1,{self.question.id},1,2,3,4", f"2,{self.question.id},1,2,3,4", f"3,{self.question.id},1,2,3,4")
        out = self.trial("--run")
        self.assertEqual(len(self.ai.requests), 9)  # only answer 3 is new
        self.assertIn("exactly the teacher's marks: 100%", out)  # and corrected teacher marks count

    def test_failed_checks_are_tried_again(self):
        self.files(f"1,{self.question.id},1,2,3,4")
        self.ai.stop_reason = "refusal"
        self.assertIn("1 failed, claude-opus-5-6: no marks came back (refusal)", self.trial("--run"))
        self.ai.stop_reason = "end_turn"
        self.assertIn("claude-opus-5-6, 1 answers", self.trial("--run"))

    def test_without_a_key_nothing_is_sent(self):
        self.files(f"1,{self.question.id},1,2,3,4")
        for self.ai.key_error in (TypeError("no key"), OSError("wrong key")):
            with self.assertRaisesMessage(CommandError, "Check ANTHROPIC_API_KEY"):
                self.trial("--run")
        self.assertEqual((self.ai.requests, (self.folder / "results.csv").exists()), ([], False))

    def test_mistakes_in_the_files(self):
        q = self.question.id
        for row, message in ((f"1,{q},2,2,3,4", "part a needs whole marks from 0 to 1"), (f"1,{q},1,2,3,", "part d needs"),
                             (f"1,{q},1,1.5,3,4", "part b needs"), ("1,99999,1,2,3,4", "there is no CQ"), ("1,x,1,2,3,4", "there is no CQ")):
            self.files(row)
            with self.assertRaisesMessage(CommandError, message):
                self.trial("--run")
        self.files(f"1,{q},1,2,3,4", f"1,{q},1,2,3,4")
        with self.assertRaisesMessage(CommandError, "its own short name"):
            self.trial()
        self.files(f"5,{q},1,2,3,4", photos=4)
        with self.assertRaisesMessage(CommandError, "There are 4"):
            self.trial()
        self.files(f"6,{q},1,2,3,4")
        (self.folder / "6" / "page.heic").write_bytes(b"x")
        with self.assertRaisesMessage(CommandError, "page.heic is not a JPG"):
            self.trial()
        self.assertEqual(self.ai.requests, [])


@skipUnless(PIL, "needs requirements-trial.txt")
class PhotoTests(TestCase):
    def test_made_as_small_as_on_the_website(self):
        from PIL import Image
        with tempfile.TemporaryDirectory() as place:
            path = Path(place) / "page.jpg"
            Image.effect_noise((3000, 4000), 60).save(path)
            photo = cq_trial.small_photo(path)
            self.assertLessEqual(max(Image.open(io.BytesIO(photo)).size), 1600)
            path.write_bytes(b"not a photo")
            with self.assertRaisesMessage(CommandError, "could not be opened"):
                cq_trial.small_photo(path)
