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
