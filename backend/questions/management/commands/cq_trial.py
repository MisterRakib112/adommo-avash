"""python manage.py cq_trial          check the files, free
python manage.py cq_trial --run    let the AI mark every answer, costs money

Compares the marks of three AI models with a teacher's marks. backend/README.md says how to prepare the files.
It reads the CQs from the question bank and changes nothing there.
"""
import csv
import io
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from accounts.serializers import MAX_PHOTO_BYTES
from questions.marking import MarkingError, mark
from questions.models import Question

FOLDER = settings.BASE_DIR / "cq_trial"  # in .gitignore: it holds the handwriting of students
LABELS = "abcd"
MAX_PHOTOS = 3
PHOTO_TYPES = {".jpg", ".jpeg", ".png", ".webp"}
# US dollars for a million tokens in and out, December 2026
MODELS = {"claude-opus-5-6": (4, 20), "claude-sonnet-5-6": (2, 10), "claude-haiku-5-5": (0.1, 0.5)}
# For the estimate only: a photo, the question with the instructions, and a guess of the reply with its thinking
PHOTO_TOKENS, TEXT_TOKENS, REPLY_TOKENS = 2_500, 2_500, 3_000
COLUMNS = ["answer", "question", "model", "part", "full_marks", "teacher", "ai", "what_the_ai_read", "comment", "cost_of_answer"]


def small_photo(path):
    """Made as small as pagePhoto in lib/photo.js makes it, so the AI sees here what it will get from the website."""
    from PIL import Image, ImageOps, UnidentifiedImageError
    try:
        image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise CommandError(f"{path} could not be opened. Save it as a JPG or PNG photo.")
    for longest in (1600, 1280, 1000, 720):
        copy, file = image.copy(), io.BytesIO()
        copy.thumbnail((longest, longest))
        copy.save(file, "WEBP", quality=80)
        if file.tell() <= MAX_PHOTO_BYTES:
            break
    return file.getvalue()


def for_excel(text):
    """Excel would calculate a text that starts with one of these"""
    return f" {text}" if text.startswith(("=", "+", "-", "@")) else text


class Command(BaseCommand):
    help = "Compare AI marks with a teacher's marks on real CQ answers."

    def add_arguments(self, parser):
        parser.add_argument("--run", action="store_true", help="Send the answers to the AI. This costs money.")
        parser.add_argument("--folder", type=Path, default=FOLDER)

    def handle(self, *args, run, folder, **options):
        try:
            import PIL  # noqa: F401
            import anthropic
        except ImportError:
            raise CommandError("First run: pip install -r requirements-trial.txt")

        answers = self.read_answers(folder)
        results = folder / "results.csv"
        done = self.read_results(results)
        waiting = [(a, m) for a in answers for m in MODELS if (a["name"], m) not in done]
        estimate = sum(((len(a["photos"]) * PHOTO_TOKENS + TEXT_TOKENS) * MODELS[m][0] + REPLY_TOKENS * MODELS[m][1]) / 1e6
                       for a, m in waiting)
        self.stdout.write(f"{len(answers)} answers are ready. {len(waiting)} checks to do, very roughly ${estimate:.2f}.")
        if waiting and not run:
            self.stdout.write("Nothing was sent. Make sure no photo shows a student's name, then add --run to start.")
        elif waiting:
            self.mark_all(anthropic, waiting, results, done)
        self.report(answers, done)

    def read_answers(self, folder):
        """marks.csv has one row per answer: answer, question, a, b, c, d. The photos are in a folder named like the answer."""
        marks = folder / "marks.csv"
        if not marks.exists():
            folder.mkdir(parents=True, exist_ok=True)
            marks.write_text("answer,question,a,b,c,d\n", encoding="utf-8-sig")
            raise CommandError(f"Made {marks}. Fill it in and put the photos next to it, then run this again.")
        with marks.open(encoding="utf-8-sig", newline="") as file:
            rows = [{k: (v or "").strip() for k, v in row.items() if k} for row in csv.DictReader(file)]
        rows = [row for row in rows if any(row.values())]
        if not rows:
            raise CommandError(f"{marks} has no answers yet.")
        if missing := {"answer", "question", *LABELS} - rows[0].keys():
            raise CommandError(f"{marks} has no column {', '.join(sorted(missing))}.")

        questions = Question.objects.filter(type=Question.Type.CQ).prefetch_related("parts").in_bulk(
            [int(row["question"]) for row in rows if row["question"].isdecimal()])
        answers, names = [], Counter(row["answer"] for row in rows)
        for row in rows:
            name = row["answer"]
            if not name or names[name] > 1 or Path(name).name != name:
                raise CommandError(f"Every answer needs its own short name, like 1, 2, 3. Check '{name}'.")
            question = questions.get(int(row["question"])) if row["question"].isdecimal() else None
            if not question:
                raise CommandError(f"Answer {name}: there is no CQ with number '{row['question']}' in this question bank.")
            parts = list(question.parts.all())
            full = {p.label: p.marks for p in parts}
            for label in LABELS:
                value = row[label]
                if label not in full and value:
                    raise CommandError(f"Answer {name}: question {question.id} has no part {label}, so leave it empty.")
                if label in full and not (value.isdecimal() and int(value) <= full[label]):
                    raise CommandError(f"Answer {name}: part {label} needs whole marks from 0 to {full[label]}, not '{value}'.")
            place = folder / name
            files = sorted(p for p in place.iterdir() if p.is_file() and not p.name.startswith(".")) if place.is_dir() else []
            wrong = [p.name for p in files if p.suffix.lower() not in PHOTO_TYPES]
            if wrong:
                raise CommandError(f"Answer {name}: {', '.join(wrong)} is not a JPG, PNG or WebP photo.")
            if not 1 <= len(files) <= MAX_PHOTOS:
                raise CommandError(f"Answer {name}: put 1 to {MAX_PHOTOS} photos in {place}. There are {len(files)}.")
            answers.append({"name": name, "question": question, "parts": parts, "photos": [small_photo(p) for p in files],
                            "teacher": {label: int(row[label]) for label in full}})
        return answers

    def read_results(self, path):
        """{(answer, model): {"marks": {part: marks}, "cost": dollars}} of the checks that were paid for before"""
        done = {}
        if path.exists():
            with path.open(encoding="utf-8-sig", newline="") as file:
                for row in csv.DictReader(file):
                    entry = done.setdefault((row["answer"], row["model"]), {"marks": {}, "cost": float(row["cost_of_answer"])})
                    entry["marks"][row["part"]] = int(row["ai"])
        return done

    def mark_all(self, anthropic, waiting, path, done):
        # No fallback model on a refusal: it would mix the marks of two models
        client = anthropic.Anthropic()
        try:
            client.models.list(limit=1)  # free
        except (TypeError, anthropic.AnthropicError) as err:  # TypeError: there is no key at all
            raise CommandError(f"Nothing was sent. Check ANTHROPIC_API_KEY in backend/.env and the internet. The answer was: {err}")
        is_new = not path.exists()
        try:
            file = path.open("a", encoding="utf-8-sig" if is_new else "utf-8", newline="")
        except PermissionError:
            raise CommandError(f"Close {path} in Excel first.")
        errors = Counter()
        with file, ThreadPoolExecutor(max_workers=6) as pool:
            writer = csv.DictWriter(file, COLUMNS)
            if is_new:
                writer.writeheader()
            jobs = {pool.submit(mark, client, model, a["question"], a["parts"], a["photos"]): (a, model) for a, model in waiting}
            for number, job in enumerate(as_completed(jobs), 1):
                answer, model = jobs[job]
                try:
                    result, usage = job.result()
                except (MarkingError, anthropic.AnthropicError) as err:
                    errors[f"{model}: {err}"] += 1
                    continue
                price_in, price_out = MODELS[model]
                cost = (usage.input_tokens * price_in + usage.output_tokens * price_out) / 1e6
                done[answer["name"], model] = {"marks": {x: r["marks"] for x, r in result.items()}, "cost": cost}
                writer.writerows({
                    "answer": answer["name"], "question": answer["question"].id, "model": model, "part": p.label,
                    "full_marks": p.marks, "teacher": answer["teacher"][p.label], "ai": result[p.label]["marks"],
                    "what_the_ai_read": for_excel(result[p.label]["read"]), "comment": for_excel(result[p.label]["comment"]),
                    "cost_of_answer": f"{cost:.6f}"} for p in answer["parts"])
                file.flush()  # paid for, so keep it even if the rest goes wrong
                self.stdout.write(f"{number} of {len(jobs)} done")
        for error, count in errors.items():
            self.stderr.write(f"{count} failed, {error}")
        if errors:
            self.stderr.write("Run it again to try only the failed ones.")
        self.stdout.write(f"What the AI read and every mark: {path}")

    def report(self, answers, done):
        for model in MODELS:
            pairs = []  # (teacher, ai) of every part
            totals, cost = [], 0
            for a in answers:
                entry = done.get((a["name"], model))
                # Not the same parts: the question was changed after this check
                if not entry or entry["marks"].keys() != a["teacher"].keys():
                    continue
                pairs += [(marks, entry["marks"][label]) for label, marks in a["teacher"].items()]
                totals.append(sum(entry["marks"].values()) - sum(a["teacher"].values()))
                cost += entry["cost"]
            if not totals:
                continue
            count = len(totals)
            self.stdout.write(
                f"\n{model}, {count} answers\n"
                f"  Parts with exactly the teacher's marks: {sum(t == ai for t, ai in pairs) / len(pairs):.0%}\n"
                f"  Answers within 1 mark of the teacher's total: {sum(abs(d) <= 1 for d in totals) / count:.0%}\n"
                f"  Average difference in the total: {sum(map(abs, totals)) / count:.1f} marks, "
                f"largest {max(map(abs, totals))}\n"
                f"  On average {abs(sum(totals)) / count:.1f} marks {'more' if sum(totals) > 0 else 'less'} than the teacher\n"
                f"  Cost: ${cost / count:.4f} per answer")
