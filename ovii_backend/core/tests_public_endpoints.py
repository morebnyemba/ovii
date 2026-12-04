"""
The API defaults to IsAuthenticated (REST_FRAMEWORK.DEFAULT_PERMISSION_CLASSES).
These endpoints must stay reachable without a token.
"""

from django.test import TestCase, override_settings
from rest_framework.test import APIClient


@override_settings(SECURE_SSL_REDIRECT=False)
class PublicEndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_health_is_public(self):
        self.assertEqual(self.client.get("/api/health/").status_code, 200)

    def test_csrf_token_is_public(self):
        self.assertEqual(self.client.get("/api/csrf-token/").status_code, 200)

    def test_login_reaches_validation_not_auth(self):
        # 400 (missing fields) proves the view ran; 401/403 would mean it was locked.
        self.assertEqual(self.client.post("/api/users/auth/login/", {}, format="json").status_code, 400)

    def test_protected_endpoint_requires_auth(self):
        self.assertEqual(self.client.get("/api/wallets/me/").status_code, 401)
