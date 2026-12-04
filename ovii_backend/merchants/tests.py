"""
End-to-end tests for the merchant payment infrastructure:

* merchant requests a payment via API key  -> PENDING PAYMENT on the customer
* customer lists / approves (with PIN) / declines the request
* customer pays a merchant directly from the app -> recorded as PAYMENT
* merchant webhook is fired, and is HMAC-signed
* merchant transaction history
"""

import hashlib
import hmac
import json
from decimal import Decimal
from unittest.mock import patch, MagicMock

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from users.models import OviiUser
from wallets.models import Transaction, Wallet
from merchants.models import Merchant


def _make_user(phone, role=OviiUser.Role.CUSTOMER, balance="0.00", pin="1234", level=2):
    user = OviiUser.objects.create_user(
        phone_number=phone, first_name="Test", last_name=phone[-4:], role=role
    )
    user.verification_level = level
    user.set_pin(pin)
    user.has_set_pin = True
    user.save()
    Wallet.objects.create(user=user, balance=Decimal(balance))
    return user


# Celery tasks are dispatched with .delay(); keep tests offline and fast.
NOTIFY_PATCHES = [
    "wallets.handlers.send_realtime_notification",
    "wallets.handlers._create_and_send_notification",
    "wallets.handlers._send_whatsapp_template_notification",
]


@override_settings(SECURE_SSL_REDIRECT=False)
class MerchantPaymentTestBase(TestCase):
    def setUp(self):
        self._patchers = [patch(p) for p in NOTIFY_PATCHES]
        for p in self._patchers:
            p.start()
        self.webhook_patch = patch("wallets.handlers.send_payment_webhook")
        self.webhook_task = self.webhook_patch.start()

        self.customer = _make_user("+263771000001", balance="500.00")
        self.merchant_user = _make_user("+263771000002", role=OviiUser.Role.MERCHANT)
        self.merchant = Merchant.objects.create(
            user=self.merchant_user,
            business_name="Bakers Inn",
            is_approved=True,
            webhook_url="https://merchant.example/webhook",
        )
        self.api = APIClient()
        self.customer_client = APIClient()
        self.customer_client.force_authenticate(self.customer)
        self.merchant_client = APIClient()
        self.merchant_client.force_authenticate(self.merchant_user)

    def tearDown(self):
        for p in self._patchers:
            p.stop()
        self.webhook_patch.stop()

    def _request_payment(self, amount="25.00", ref=None, key=None):
        payload = {
            "customer_phone_number": str(self.customer.phone_number),
            "amount": amount,
            "description": "Order #42",
        }
        if ref is not None:
            payload["external_reference_id"] = ref
        return self.api.post(
            "/api/merchants/request-payment/",
            payload,
            format="json",
            HTTP_AUTHORIZATION=f"Api-Key {key or self.merchant.api_key}",
        )


class MerchantRequestPaymentTests(MerchantPaymentTestBase):
    def test_request_creates_pending_payment_on_customer(self):
        res = self._request_payment()
        self.assertEqual(res.status_code, 201, res.content)
        tx = Transaction.objects.get(id=res.data["id"])
        self.assertEqual(tx.status, Transaction.Status.PENDING)
        self.assertEqual(tx.transaction_type, Transaction.TransactionType.PAYMENT)
        self.assertEqual(tx.wallet, self.customer.wallet)
        self.assertEqual(tx.related_wallet, self.merchant_user.wallet)
        self.assertEqual(tx.amount, Decimal("25.00"))
        self.assertTrue(tx.transaction_reference.startswith("MP-"))
        # No money moves until the customer approves.
        self.customer.wallet.refresh_from_db()
        self.assertEqual(self.customer.wallet.balance, Decimal("500.00"))

    def test_request_is_idempotent_on_external_reference(self):
        first = self._request_payment(ref="ORDER-42")
        second = self._request_payment(ref="ORDER-42")
        self.assertEqual(first.status_code, 201, first.content)
        self.assertEqual(second.status_code, 200, second.content)
        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(Transaction.objects.filter(transaction_type="PAYMENT").count(), 1)

    def test_invalid_api_key_rejected(self):
        res = self._request_payment(key="00000000-0000-0000-0000-000000000000")
        self.assertIn(res.status_code, (401, 403))

    def test_unapproved_merchant_rejected(self):
        self.merchant.is_approved = False
        self.merchant.save()
        self.assertIn(self._request_payment().status_code, (401, 403))

    def test_unknown_customer_is_validation_error(self):
        res = self.api.post(
            "/api/merchants/request-payment/",
            {"customer_phone_number": "+263771999999", "amount": "5.00"},
            format="json",
            HTTP_AUTHORIZATION=f"Api-Key {self.merchant.api_key}",
        )
        self.assertEqual(res.status_code, 400)


class CustomerApprovalTests(MerchantPaymentTestBase):
    def setUp(self):
        super().setUp()
        res = self._request_payment(amount="40.00")
        self.assertEqual(res.status_code, 201, res.content)
        self.pending_id = res.data["id"]

    def test_customer_lists_pending_requests(self):
        res = self.customer_client.get("/api/wallets/payment-requests/")
        self.assertEqual(res.status_code, 200, res.content)
        results = res.data["results"] if isinstance(res.data, dict) else res.data
        self.assertEqual([r["id"] for r in results], [self.pending_id])
        self.assertEqual(results[0]["merchant_name"], "Bakers Inn")

    def test_approve_with_pin_moves_money_and_fires_webhook(self):
        # Notifications/webhooks are deferred until the DB transaction commits.
        with self.captureOnCommitCallbacks(execute=True):
            res = self.customer_client.post(
                f"/api/wallets/transactions/{self.pending_id}/approve-payment/",
                {"pin": "1234"},
                format="json",
            )
        self.assertEqual(res.status_code, 200, res.content)
        self.customer.wallet.refresh_from_db()
        self.merchant_user.wallet.refresh_from_db()
        self.assertEqual(self.customer.wallet.balance, Decimal("460.00"))
        self.assertEqual(self.merchant_user.wallet.balance, Decimal("40.00"))
        completed = Transaction.objects.get(
            status=Transaction.Status.COMPLETED, transaction_type="PAYMENT"
        )
        self.webhook_task.delay.assert_called_once_with(completed.id)
        # The request no longer shows as pending.
        res = self.customer_client.get("/api/wallets/payment-requests/")
        results = res.data["results"] if isinstance(res.data, dict) else res.data
        self.assertEqual(results, [])

    def test_wrong_pin_rejected_and_no_money_moves(self):
        res = self.customer_client.post(
            f"/api/wallets/transactions/{self.pending_id}/approve-payment/",
            {"pin": "9999"},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.customer.wallet.refresh_from_db()
        self.assertEqual(self.customer.wallet.balance, Decimal("500.00"))

    def test_cannot_approve_twice(self):
        url = f"/api/wallets/transactions/{self.pending_id}/approve-payment/"
        self.assertEqual(self.customer_client.post(url, {"pin": "1234"}, format="json").status_code, 200)
        self.assertEqual(self.customer_client.post(url, {"pin": "1234"}, format="json").status_code, 404)
        self.customer.wallet.refresh_from_db()
        self.assertEqual(self.customer.wallet.balance, Decimal("460.00"))

    def test_other_user_cannot_approve(self):
        intruder = _make_user("+263771000009", balance="100.00")
        client = APIClient()
        client.force_authenticate(intruder)
        res = client.post(
            f"/api/wallets/transactions/{self.pending_id}/approve-payment/",
            {"pin": "1234"},
            format="json",
        )
        self.assertEqual(res.status_code, 404)

    def test_insufficient_funds_keeps_request_pending(self):
        self.customer.wallet.balance = Decimal("10.00")
        self.customer.wallet.save()
        res = self.customer_client.post(
            f"/api/wallets/transactions/{self.pending_id}/approve-payment/",
            {"pin": "1234"},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertEqual(Transaction.objects.get(id=self.pending_id).status, Transaction.Status.PENDING)

    def test_decline(self):
        res = self.customer_client.post(
            f"/api/wallets/transactions/{self.pending_id}/decline-payment/", format="json"
        )
        self.assertEqual(res.status_code, 200, res.content)
        tx = Transaction.objects.get(id=self.pending_id)
        self.assertEqual(tx.status, Transaction.Status.FAILED)
        self.customer.wallet.refresh_from_db()
        self.assertEqual(self.customer.wallet.balance, Decimal("500.00"))


class DirectMerchantPaymentTests(MerchantPaymentTestBase):
    def test_in_app_payment_to_merchant_is_recorded_as_payment(self):
        with self.captureOnCommitCallbacks(execute=True):
            res = self.customer_client.post(
                "/api/wallets/transfer/",
                {
                    "destination_phone_number": str(self.merchant_user.phone_number),
                    "amount": "15.00",
                    "pin": "1234",
                },
                format="json",
            )
        self.assertEqual(res.status_code, 201, res.content)
        tx = Transaction.objects.get(transaction_reference=res.data["transaction_reference"])
        self.assertEqual(tx.transaction_type, Transaction.TransactionType.PAYMENT)
        self.assertTrue(tx.transaction_reference.startswith("MP-"))
        self.webhook_task.delay.assert_called_once_with(tx.id)

    def test_transfer_to_regular_user_stays_transfer(self):
        friend = _make_user("+263771000005")
        with self.captureOnCommitCallbacks(execute=True):
            res = self.customer_client.post(
                "/api/wallets/transfer/",
                {"destination_phone_number": str(friend.phone_number), "amount": "5.00", "pin": "1234"},
                format="json",
            )
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.data["transaction_type"], "Transfer")
        self.webhook_task.delay.assert_not_called()


class MerchantChargeQuoteTests(MerchantPaymentTestBase):
    def test_charge_quote_uses_payment_tariff_for_merchant_recipient(self):
        from wallets.models import TransactionCharge

        TransactionCharge.objects.create(
            name="payment_customer", charge_type="FIXED", value=Decimal("0.25"), is_active=True
        )
        res = self.customer_client.get(
            "/api/wallets/get-charge/",
            {"transaction_type": "TRANSFER", "amount": "10", "destination_phone_number": str(self.merchant_user.phone_number)},
        )
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(Decimal(str(res.data["charge_amount"])), Decimal("0.25"))


class MerchantHistoryTests(MerchantPaymentTestBase):
    def test_merchant_history_lists_payments(self):
        self._request_payment(amount="12.00")
        res = self.merchant_client.get("/api/merchants/transactions/")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(res.data["count"], 1)


class WebhookSigningTests(TestCase):
    def setUp(self):
        self.customer = _make_user("+263771000001", balance="50.00")
        self.merchant_user = _make_user("+263771000002", role=OviiUser.Role.MERCHANT)
        self.merchant = Merchant.objects.create(
            user=self.merchant_user,
            business_name="Bakers Inn",
            is_approved=True,
            webhook_url="https://merchant.example/webhook",
        )
        self.tx = Transaction.objects.create(
            wallet=self.customer.wallet,
            related_wallet=self.merchant_user.wallet,
            amount=Decimal("5.00"),
            transaction_type=Transaction.TransactionType.PAYMENT,
            status=Transaction.Status.COMPLETED,
        )

    @patch("merchants.tasks.requests.post")
    def test_webhook_body_is_hmac_signed_with_api_key(self, mock_post):
        from merchants.tasks import send_payment_webhook

        mock_post.return_value = MagicMock(status_code=200)
        send_payment_webhook.run(self.tx.id)

        kwargs = mock_post.call_args.kwargs
        body = kwargs["data"]
        headers = kwargs["headers"]
        timestamp = headers["X-Ovii-Timestamp"]
        expected = hmac.new(
            str(self.merchant.api_key).encode(),
            f"{timestamp}.".encode() + body,
            hashlib.sha256,
        ).hexdigest()
        self.assertEqual(headers["X-Ovii-Signature"], f"sha256={expected}")
        self.assertEqual(json.loads(body)["id"], self.tx.id)
        self.assertEqual(headers["X-Ovii-Event"], "payment.completed")


@override_settings(SECURE_SSL_REDIRECT=False)
class MerchantOnboardingTests(TestCase):
    def test_requires_authentication(self):
        res = APIClient().post("/api/merchants/onboarding/", {"business_name": "Shop"}, format="json")
        self.assertIn(res.status_code, (401, 403))

    def test_onboard_then_duplicate_rejected(self):
        user = _make_user("+263771000077")
        client = APIClient()
        client.force_authenticate(user)
        first = client.post("/api/merchants/onboarding/", {"business_name": "Shop"}, format="json")
        self.assertEqual(first.status_code, 201, first.content)
        user.refresh_from_db()
        self.assertEqual(user.role, OviiUser.Role.MERCHANT)
        self.assertFalse(user.merchant_profile.is_approved)
        second = client.post("/api/merchants/onboarding/", {"business_name": "Shop 2"}, format="json")
        self.assertEqual(second.status_code, 400)

    def test_unapproved_merchant_cannot_read_profile(self):
        user = _make_user("+263771000078", role=OviiUser.Role.MERCHANT)
        Merchant.objects.create(user=user, business_name="Shop", is_approved=False)
        client = APIClient()
        client.force_authenticate(user)
        self.assertEqual(client.get("/api/merchants/profile/").status_code, 403)
