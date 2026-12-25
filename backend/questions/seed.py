"""The question bank in seed/: one question per line, `answer` is the letter of the correct option.

Used by seed_demo and by the migrations that put these questions on the live site. A migration adds a whole file,
so new questions go in a new file with a migration of its own.
"""
import json
from pathlib import Path

SEED_DIR = Path(__file__).resolve().parents[1] / "seed"
SSC_HIGHER_MATH = "questions.json"
HSC_STRAIGHT_LINE = "hsc-straight-line.json"
HSC_CIRCLE = "hsc-circle.json"
HSC_COMPLEX_NUMBERS = "hsc-complex-numbers.json"
SSC_GENERAL_MATH = "ssc-general-math.json"


def add_questions(Question, McqOption, subjects, file=SSC_HIGHER_MATH):
    """The models are arguments because a migration has its own. subjects = {name: Subject}"""
    questions, options = [], []
    # The bank shows the newest first, so the first question of the file goes in last
    for row in reversed(json.loads((SEED_DIR / file).read_text(encoding="utf-8"))):
        texts, answer = row.pop("options"), row.pop("answer")
        question = Question(**{**row, "subject": subjects[row["subject"]]})
        questions.append(question)
        options += [McqOption(question=question, label=x, text=text, is_correct=x == answer) for x, text in zip("abcd", texts)]
    Question.objects.bulk_create(questions)
    McqOption.objects.bulk_create(options)
