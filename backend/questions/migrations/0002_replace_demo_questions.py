from django.db import migrations

from questions.seed import add_questions

DEMO = [
    r"A car starts from rest with an acceleration of $2\,\text{m/s}^2$. Its velocity after 5 s is:",
    r"A force of 20 N acts on a body of mass 4 kg. The acceleration of the body is:",
    r"Which element has the highest electronegativity?",
    r"The binary form of the decimal number 10 is:",
    r"If $x + \frac{1}{x} = 3$, then $x^2 + \frac{1}{x^2} = ?$",
    r"The SI unit of power is:",
    r"$(1F)_{16}$ in decimal is:",
    r"If $a : b = 2 : 3$ and $b : c = 4 : 5$, then $a : c = ?$",
    r"A body is thrown straight up at $20\,\text{m/s}$. Taking $g = 10\,\text{m/s}^2$, the maximum height it reaches is:",
    r"Which symbol ends a statement in C?",
    r"How many moles are there in 36 g of water ($\text{H}_2\text{O}$)?",
    r"স্থির অবস্থান থেকে একটি গাড়ি $2\,\text{m/s}^2$ সুষম ত্বরণে চলতে শুরু করল। ৫ সেকেন্ড পর গাড়িটির বেগ কত?",
    r"tanθ = 1 হলে θ এর মান কত?",
    r"দশমিক সংখ্যা ১০ এর বাইনারি রূপ কোনটি?",
    r"sinθ = $\frac{3}{5}$ এবং θ সূক্ষ্মকোণ হলে cosθ এর মান কত?",
]


def replace_demo(apps, schema_editor):
    """Takes the 15 demo questions out of the bank and puts the questions of seed/questions.json in."""
    Question = apps.get_model("questions", "Question")
    subjects = {s.name: s for s in apps.get_model("academics", "Subject").objects.all()}
    if not subjects:
        return  # an empty database: seed_demo adds the questions
    Question.objects.filter(text__in=DEMO, exam_uses=None).delete()  # one that is used in an exam has to stay
    add_questions(Question, apps.get_model("questions", "McqOption"), subjects)


class Migration(migrations.Migration):

    dependencies = [
        ("questions", "0001_initial"),
        # Everything that points at a question, so that is deleted with it
        ("exams", "0002_exam_attempts"),
        ("progress", "0003_study_time"),
    ]

    operations = [migrations.RunPython(replace_demo, migrations.RunPython.noop)]
