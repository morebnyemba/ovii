"""Tests for the public website contact form endpoint."""

from unittest.mock import patch

from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import ContactMessage
from .services import send_contact_message_email

URL = "/api/notifications/contact/"
VALID = {
    "name": "Tendai Moyo",
    "email": "tendai@example.com",
    "topic": "Support",
    "message": "I need help with my wallet.",
}


@override_settings(SECURE_SSL_REDIRECT=False)
class ContactMessageEndpointTests(TestCase):
    def setUp(self):
        cache.clear()  # throttle counters live in the cache
        self.client = APIClient()

    @patch("notifications.views.tasks.send_contact_message_task.apply_async")
    def test_valid_message_is_stored_and_queued_without_auth(self, delay):
        with self.captureOnCommitCallbacks(execute=True):
            res = self.client.post(URL, VALID, format="json")
        self.assertEqual(res.status_code, 201)
        msg = ContactMessage.objects.get()
        self.assertEqual(msg.email, "tendai@example.com")
        self.assertEqual(msg.status, ContactMessage.Status.NEW)
        delay.assert_called_once_with(args=[msg.id], retry=False)

    @patch("notifications.views.tasks.send_contact_message_task.apply_async")
    def test_honeypot_answers_success_but_stores_nothing(self, delay):
        with self.captureOnCommitCallbacks(execute=True):
            res = self.client.post(URL, {**VALID, "website": "http://spam.example"}, format="json")
        self.assertEqual(res.status_code, 201)
        self.assertFalse(ContactMessage.objects.exists())
        delay.assert_not_called()

    @patch("notifications.views.tasks.send_contact_message_task.apply_async", side_effect=ConnectionError("redis down"))
    def test_broker_outage_still_answers_success(self, _delay):
        with self.captureOnCommitCallbacks(execute=True):
            res = self.client.post(URL, VALID, format="json")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(ContactMessage.objects.get().status, ContactMessage.Status.NEW)

    def test_invalid_input_is_rejected(self):
        for bad in ({**VALID, "email": "nope"}, {**VALID, "topic": "Other"}, {**VALID, "message": ""},
                    {**VALID, "message": "x" * 5001}):
            self.assertEqual(self.client.post(URL, bad, format="json").status_code, 400, bad)
        self.assertFalse(ContactMessage.objects.exists())

    def test_name_line_breaks_are_collapsed(self):
        with patch("notifications.views.tasks.send_contact_message_task.apply_async"):
            self.client.post(URL, {**VALID, "name": "Eve\r\nBcc: victim@example.com"}, format="json")
        self.assertEqual(ContactMessage.objects.get().name, "Eve Bcc: victim@example.com")

    @patch("notifications.views.tasks.send_contact_message_task.apply_async")
    def test_throttled_after_five_per_hour(self, _delay):
        codes = [self.client.post(URL, VALID, format="json").status_code for _ in range(6)]
        self.assertEqual(codes, [201] * 5 + [429])


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    SUPPORT_EMAIL="support@example.com",
    DEFAULT_FROM_EMAIL="noreply@example.com",
)
class ContactMessageEmailTests(TestCase):
    def test_email_goes_to_support_with_reply_to_sender(self):
        msg = ContactMessage.objects.create(**VALID)
        send_contact_message_email(msg.id)
        self.assertEqual(len(mail.outbox), 1)
        sent = mail.outbox[0]
        self.assertEqual(sent.to, ["support@example.com"])
        self.assertEqual(sent.reply_to, ["tendai@example.com"])
        self.assertIn("I need help with my wallet.", sent.body)
        msg.refresh_from_db()
        self.assertEqual(msg.status, ContactMessage.Status.EMAILED)

    def test_failed_send_is_marked_and_raised_for_retry(self):
        msg = ContactMessage.objects.create(**VALID)
        with patch("django.core.mail.EmailMessage.send", side_effect=OSError("smtp down")):
            with self.assertRaises(OSError):
                send_contact_message_email(msg.id)
        msg.refresh_from_db()
        self.assertEqual(msg.status, ContactMessage.Status.FAILED)
