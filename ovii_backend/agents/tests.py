from decimal import Decimal
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from agents.models import Agent
from users.models import OviiUser
from wallets.models import Transaction, Wallet

NOTIFY_PATCHES = [
    "wallets.handlers.send_realtime_notification",
    "wallets.handlers._create_and_send_notification",
    "wallets.handlers._send_whatsapp_template_notification",
]


def _user(phone, balance="0.00", role=OviiUser.Role.CUSTOMER, level=2):
    u = OviiUser.objects.create_user(phone_number=phone, first_name="A", last_name=phone[-3:], role=role)
    u.verification_level = level
    u.set_pin("1234")
    u.has_set_pin = True
    u.save()
    Wallet.objects.create(user=u, balance=Decimal(balance))
    return u


@override_settings(SECURE_SSL_REDIRECT=False)
class AgentOnboardingTests(TestCase):
    def _apply(self, phone):
        user = _user(phone)
        client = APIClient()
        client.force_authenticate(user)
        res = client.post(
            "/api/agents/onboarding/",
            {"business_name": "Shop", "location": "Harare"},
            format="multipart",
        )
        return user, client, res

    def test_multiple_agents_can_onboard_with_unique_codes(self):
        _, _, first = self._apply("+263771100001")
        _, _, second = self._apply("+263771100002")
        self.assertEqual(first.status_code, 201, first.content)
        self.assertEqual(second.status_code, 201, second.content)
        codes = list(Agent.objects.values_list("agent_code", flat=True))
        self.assertEqual(len(set(codes)), 2)
        self.assertTrue(all(c.startswith("AG-") for c in codes))

    def test_duplicate_application_rejected(self):
        user, client, first = self._apply("+263771100003")
        self.assertEqual(first.status_code, 201)
        again = client.post("/api/agents/onboarding/", {"business_name": "X", "location": "Y"}, format="multipart")
        self.assertEqual(again.status_code, 400)

    def test_failed_onboarding_does_not_change_role(self):
        user = _user("+263771100004")
        client = APIClient()
        client.force_authenticate(user)
        res = client.post("/api/agents/onboarding/", {"business_name": ""}, format="multipart")
        self.assertEqual(res.status_code, 400)
        user.refresh_from_db()
        self.assertEqual(user.role, OviiUser.Role.CUSTOMER)


@override_settings(SECURE_SSL_REDIRECT=False)
class AgentOperationsTests(TestCase):
    def setUp(self):
        self._p = [patch(p) for p in NOTIFY_PATCHES]
        for p in self._p:
            p.start()
        self.agent_user = _user("+263771200001", balance="1000.00", role=OviiUser.Role.AGENT, level=3)
        self.agent = Agent.objects.create(user=self.agent_user, agent_code="AG-TEST01", business_name="Kiosk", location="Harare", is_approved=True)
        self.customer = _user("+263771200002", balance="200.00")
        self.agent_client = APIClient()
        self.agent_client.force_authenticate(self.agent_user)
        self.customer_client = APIClient()
        self.customer_client.force_authenticate(self.customer)

    def tearDown(self):
        for p in self._p:
            p.stop()

    def test_agent_history_loads(self):
        res = self.agent_client.get("/api/agents/transactions/")
        self.assertEqual(res.status_code, 200, res.content)

    def test_cash_in_and_cash_out(self):
        res = self.agent_client.post(
            "/api/agents/cash-in/",
            {"customer_phone_number": str(self.customer.phone_number), "amount": "50.00", "pin": "1234"},
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.content)
        res = self.customer_client.post(
            "/api/agents/cash-out/",
            {"agent_code": "ag-test01", "amount": "30.00", "pin": "1234"},
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.content)
        self.customer.wallet.refresh_from_db()
        self.assertEqual(self.customer.wallet.balance, Decimal("220.00"))

    def test_agent_profile_is_read_only(self):
        self.assertEqual(self.agent_client.get("/api/agents/profile/").status_code, 200)
        self.assertEqual(self.agent_client.patch("/api/agents/profile/", {"tier": 1}, format="json").status_code, 405)


# --------------------------------------------------------------------------
# Deposit / withdrawal types and agent commissions
# --------------------------------------------------------------------------
import importlib

from django.apps import apps as django_apps
from django.db import IntegrityError, transaction as db_transaction

from agents.models import AgentTier
from agents.services import calculate_commission
from wallets.models import SystemWallet, TransactionCharge


@override_settings(SECURE_SSL_REDIRECT=False, AGENT_DEFAULT_COMMISSION_RATE=Decimal("0.00"))
class AgentCommissionTests(TestCase):
    def setUp(self):
        self._p = [patch(p) for p in NOTIFY_PATCHES]
        self.mocks = [p.start() for p in self._p]
        self.tier = AgentTier.objects.create(name="Gold", commission_rate=Decimal("1.50"))
        self.agent_user = _user("+263771300001", balance="1000.00", role=OviiUser.Role.AGENT, level=3)
        self.agent = Agent.objects.create(
            user=self.agent_user, agent_code="AG-COMM01", business_name="Kiosk",
            location="Harare", is_approved=True, tier=self.tier,
        )
        self.customer = _user("+263771300002", balance="200.00")
        self.agent_client = APIClient()
        self.agent_client.force_authenticate(self.agent_user)
        self.customer_client = APIClient()
        self.customer_client.force_authenticate(self.customer)

    def tearDown(self):
        for p in self._p:
            p.stop()

    def _cash_in(self, amount="50.00"):
        return self.agent_client.post(
            "/api/agents/cash-in/",
            {"customer_phone_number": str(self.customer.phone_number), "amount": amount, "pin": "1234"},
            format="json",
        )

    def _cash_out(self, amount="30.00"):
        return self.customer_client.post(
            "/api/agents/cash-out/", {"agent_code": "AG-COMM01", "amount": amount, "pin": "1234"}, format="json"
        )

    def _balance(self, user):
        user.wallet.refresh_from_db()
        return user.wallet.balance

    def _pool(self):
        pool = SystemWallet.objects.filter(name="Agent Commission Pool").first()
        return pool.balance if pool else Decimal("0.00")

    def test_cash_in_is_deposit_and_pays_commission(self):
        res = self._cash_in("50.00")
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.data["commission_amount"], "0.75")
        dep = Transaction.objects.get(transaction_type=Transaction.TransactionType.DEPOSIT)
        self.assertTrue(dep.transaction_reference.startswith("DP-"))
        self.assertEqual(dep.wallet, self.agent_user.wallet)
        self.assertEqual(dep.related_wallet, self.customer.wallet)

        com = Transaction.objects.get(transaction_type=Transaction.TransactionType.COMMISSION)
        self.assertEqual(com.amount, Decimal("0.75"))
        self.assertEqual(com.commission_source, dep)
        self.assertEqual(com.wallet, self.agent_user.wallet)
        self.assertTrue(com.transaction_reference.startswith("CM-"))

        self.assertEqual(self._balance(self.agent_user), Decimal("950.75"))
        self.assertEqual(self._balance(self.customer), Decimal("250.00"))
        self.assertEqual(self._pool(), Decimal("-0.75"))

    def test_cash_out_is_withdrawal_and_pays_commission(self):
        res = self._cash_out("30.00")
        self.assertEqual(res.status_code, 201, res.content)
        self.assertNotIn("commission_amount", res.data)  # not shown to the customer
        wd = Transaction.objects.get(transaction_type=Transaction.TransactionType.WITHDRAWAL)
        self.assertTrue(wd.transaction_reference.startswith("CO-"))
        com = Transaction.objects.get(commission_source=wd)
        self.assertEqual(com.amount, Decimal("0.45"))
        self.assertEqual(self._balance(self.customer), Decimal("170.00"))
        self.assertEqual(self._balance(self.agent_user), Decimal("1030.45"))

    def test_commission_rounds_down_to_the_cent(self):
        self.assertEqual(calculate_commission(self.agent, Decimal("33.33")), Decimal("0.49"))

    def test_no_tier_uses_default_rate(self):
        self.agent.tier = None
        self.agent.save()
        self.assertEqual(self._cash_in().status_code, 201)
        self.assertFalse(Transaction.objects.filter(transaction_type="COMMISSION").exists())
        with override_settings(AGENT_DEFAULT_COMMISSION_RATE=Decimal("1.00")):
            self.assertEqual(self._cash_in("20.00").data["commission_amount"], "0.20")

    def test_failed_cash_in_pays_no_commission(self):
        res = self._cash_in("5000.00")  # more than the agent's float
        self.assertEqual(res.status_code, 400)
        self.assertFalse(Transaction.objects.exists())
        self.assertEqual(self._balance(self.agent_user), Decimal("1000.00"))
        self.assertEqual(self._pool(), Decimal("0.00"))

    def test_commissions_do_not_count_towards_daily_limit(self):
        # Level 1 limit is $100/day. Two $50 cash-ins fit exactly; if the
        # $0.75 commission counted as "sent", the second would be rejected.
        self.agent_user.verification_level = 1
        self.agent_user.save()
        self.assertEqual(self._cash_in("50.00").status_code, 201)
        self.assertEqual(self._cash_in("50.00").status_code, 201)
        self.assertEqual(self._cash_in("0.01").status_code, 400)

    def test_deposit_uses_deposit_tariff(self):
        TransactionCharge.objects.create(name="transfer_agent", charge_type="FIXED", value=Decimal("9.99"))
        TransactionCharge.objects.create(name="deposit_agent", charge_type="FIXED", value=Decimal("0.25"))
        self.assertEqual(self._cash_in("10.00").status_code, 201)
        dep = Transaction.objects.get(transaction_type="DEPOSIT")
        self.assertEqual(dep.charge_amount, Decimal("0.25"))
        # 1000 - 10 - 0.25 fee + 0.15 commission
        self.assertEqual(self._balance(self.agent_user), Decimal("989.90"))

    def test_one_commission_per_source(self):
        self._cash_in()
        dep = Transaction.objects.get(transaction_type="DEPOSIT")
        with self.assertRaises(IntegrityError), db_transaction.atomic():
            Transaction.objects.create(
                wallet=self.agent_user.wallet, amount=Decimal("1.00"),
                transaction_type="COMMISSION", status="COMPLETED", commission_source=dep,
            )

    def test_commission_notification_says_earned(self):
        create_and_send = self.mocks[1]
        with self.captureOnCommitCallbacks(execute=True):
            self._cash_in()
        titles = [c.args[1] for c in create_and_send.call_args_list]
        self.assertIn("Commission Earned", titles)
        self.assertIn("Deposit Completed", titles)  # DEPOSIT branch now runs

    def test_commission_history_and_profile_totals(self):
        self._cash_in("50.00")
        self._cash_out("30.00")
        res = self.agent_client.get("/api/agents/commissions/")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(res.data["count"], 2)
        first = res.data["results"][0]
        self.assertTrue(first["source_reference"].startswith("CO-"))
        self.assertEqual(first["source_type"], "Withdrawal")
        profile = self.agent_client.get("/api/agents/profile/").data
        self.assertEqual(profile["commission_total"], "1.20")
        self.assertEqual(profile["commission_today"], "1.20")
        self.assertEqual(profile["commission_rate"], "1.50")


class TariffMigrationTests(TestCase):
    def test_transfer_tariffs_copied_to_deposit_and_withdrawal(self):
        TransactionCharge.objects.create(name="transfer_agent", charge_type="FIXED", value=Decimal("0.30"))
        TransactionCharge.objects.create(name="transfer_customer", charge_type="PERCENTAGE", value=Decimal("1.00"), max_charge=Decimal("5.00"))
        TransactionCharge.objects.create(name="withdrawal_customer", charge_type="FIXED", value=Decimal("2.00"))  # already set: keep
        mod = importlib.import_module("wallets.migrations.0006_copy_transfer_tariffs")
        mod.copy_tariffs(django_apps, None)
        self.assertEqual(TransactionCharge.objects.get(name="deposit_agent").value, Decimal("0.30"))
        self.assertEqual(TransactionCharge.objects.get(name="withdrawal_customer").value, Decimal("2.00"))
        self.assertFalse(TransactionCharge.objects.filter(name="withdrawal_agent").exists())
        self.assertFalse(TransactionCharge.objects.filter(name="deposit_customer").exists())
