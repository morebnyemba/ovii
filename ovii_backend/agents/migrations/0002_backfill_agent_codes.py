import secrets

from django.db import migrations

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def backfill(apps, schema_editor):
    """Onboarding used to leave agent_code blank; give those agents a real code."""
    Agent = apps.get_model("agents", "Agent")
    taken = set(Agent.objects.exclude(agent_code="").values_list("agent_code", flat=True))
    for agent in Agent.objects.filter(agent_code=""):
        while True:
            code = "AG-" + "".join(secrets.choice(ALPHABET) for _ in range(6))
            if code not in taken:
                break
        taken.add(code)
        agent.agent_code = code
        agent.save(update_fields=["agent_code"])


class Migration(migrations.Migration):
    dependencies = [
        ("agents", "0001_initial"),
    ]

    operations = [migrations.RunPython(backfill, migrations.RunPython.noop)]
