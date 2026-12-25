from django.db import migrations

from questions.seed import HSC_COMPLEX_NUMBERS, add_questions


def add_complex_numbers(apps, schema_editor):
    """Puts the questions of seed/hsc-complex-numbers.json in the bank."""
    subjects = {s.name: s for s in apps.get_model("academics", "Subject").objects.all()}
    if not subjects:
        return  # an empty database: seed_demo adds the questions
    add_questions(apps.get_model("questions", "Question"), apps.get_model("questions", "McqOption"), subjects, HSC_COMPLEX_NUMBERS)


class Migration(migrations.Migration):

    # 0005 is SSC General Math, on a branch of its own. Whichever is merged second must depend on the other.
    dependencies = [("questions", "0004_hsc_circle")]

    operations = [migrations.RunPython(add_complex_numbers, migrations.RunPython.noop)]
