from django.db import migrations

from questions.seed import HSC_STRAIGHT_LINE, add_questions


def add_straight_line(apps, schema_editor):
    """Puts the questions of seed/hsc-straight-line.json in the bank."""
    subjects = {s.name: s for s in apps.get_model("academics", "Subject").objects.all()}
    if not subjects:
        return  # an empty database: seed_demo adds the questions
    add_questions(apps.get_model("questions", "Question"), apps.get_model("questions", "McqOption"), subjects, HSC_STRAIGHT_LINE)


class Migration(migrations.Migration):

    dependencies = [("questions", "0002_replace_demo_questions")]

    operations = [migrations.RunPython(add_straight_line, migrations.RunPython.noop)]
