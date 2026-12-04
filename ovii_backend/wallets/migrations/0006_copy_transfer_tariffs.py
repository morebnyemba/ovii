from django.db import migrations

# Agent cash-ins and customer cash-outs used to be recorded as TRANSFERs, so
# they were charged the "transfer_<role>" tariff. They are now DEPOSIT and
# WITHDRAWAL transactions, which look up "deposit_<role>" / "withdrawal_<role>".
# Copy the existing tariffs so nobody's fees change on deploy; admins can then
# adjust the new tariffs independently.

FIELDS = ["charge_type", "value", "applies_to", "min_charge", "max_charge", "is_active"]


def copy_tariffs(apps, schema_editor):
    TransactionCharge = apps.get_model("wallets", "TransactionCharge")
    existing = set(TransactionCharge.objects.values_list("name", flat=True))
    for charge in TransactionCharge.objects.filter(name__startswith="transfer_"):
        role = charge.name[len("transfer_"):]
        targets = ["deposit_agent"] if role == "agent" else []
        if role != "agent":
            targets.append(f"withdrawal_{role}")
        for name in targets:
            if name in existing:
                continue
            TransactionCharge.objects.create(name=name, **{f: getattr(charge, f) for f in FIELDS})
            existing.add(name)


class Migration(migrations.Migration):
    dependencies = [("wallets", "0005_transaction_commission_source")]

    operations = [migrations.RunPython(copy_tariffs, migrations.RunPython.noop)]
