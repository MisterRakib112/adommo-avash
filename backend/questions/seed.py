"""The question bank in seed/questions.json: one question per line, `answer` is the letter of the correct option.

Used by seed_demo and by the migration that put these questions on the live site.
shortcut: always adds the whole file. When it grows, the next migration must add only the new questions.
"""
import json
from pathlib import Path

FILE = Path(__file__).resolve().parents[1] / "seed" / "questions.json"


def add_questions(Question, McqOption, subjects):
    """The models are arguments because a migration has its own. subjects = {name: Subject}"""
    questions, options = [], []
    # The bank shows the newest first, so the first question of the file goes in last
    for row in reversed(json.loads(FILE.read_text(encoding="utf-8"))):
        texts, answer = row.pop("options"), row.pop("answer")
        question = Question(**{**row, "subject": subjects[row["subject"]]})
        questions.append(question)
        options += [McqOption(question=question, label=x, text=text, is_correct=x == answer) for x, text in zip("abcd", texts)]
    Question.objects.bulk_create(questions)
    McqOption.objects.bulk_create(options)
