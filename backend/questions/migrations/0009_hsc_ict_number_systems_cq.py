from django.db import migrations

from questions.seed import HSC_ICT_NUMBER_SYSTEMS_CQ, add_cqs


def add_number_systems(apps, schema_editor):
    """Puts the CQs of seed/hsc-ict-number-systems-cq.json in the bank."""
    subjects = {s.name: s for s in apps.get_model("academics", "Subject").objects.all()}
    if not subjects:
        return  # an empty database: seed_demo adds the questions
    add_cqs(apps.get_model("questions", "Question"), apps.get_model("questions", "CqPart"), subjects, HSC_ICT_NUMBER_SYSTEMS_CQ)


class Migration(migrations.Migration):

    dependencies = [("questions", "0008_cq_parts")]

    operations = [migrations.RunPython(add_number_systems, migrations.RunPython.noop)]
