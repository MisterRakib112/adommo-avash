from django.db import migrations

from questions.seed import SSC_GENERAL_MATH, add_questions


def add_general_math(apps, schema_editor):
    """Puts the questions of seed/ssc-general-math.json in the bank."""
    subjects = {s.name: s for s in apps.get_model("academics", "Subject").objects.all()}
    if not subjects:
        return  # an empty database: seed_demo adds the questions
    add_questions(apps.get_model("questions", "Question"), apps.get_model("questions", "McqOption"), subjects, SSC_GENERAL_MATH)


class Migration(migrations.Migration):

    dependencies = [("questions", "0006_hsc_complex_numbers")]

    operations = [migrations.RunPython(add_general_math, migrations.RunPython.noop)]
