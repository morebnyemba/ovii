"""
Author: Moreblessing Nyemba +263787211325
Date: 2024-12-09
Description: Tests for integrations app including WhatsApp functionality.
"""

from django.test import TestCase
from unittest.mock import patch, MagicMock
from .services import WhatsAppClient
from .whatsapp_templates import get_template_structure, format_template_components
from .models import WhatsAppConfig


class WhatsAppClientTestCase(TestCase):
    """Test cases for WhatsApp Cloud API client."""

    def setUp(self):
        """Set up test fixtures."""
        self.phone_number = "+263777123456"
        self.message = "Test message"

    @patch('integrations.services.WhatsApp')
    def test_whatsapp_client_initialization_from_database(self, mock_whatsapp):
        """Test WhatsApp client initialization with credentials from database."""
        # Create a WhatsApp config in the database
        WhatsAppConfig.objects.create(
            phone_number_id="test_db_phone_id",
            access_token="test_db_token",
            api_version="v18.0",
            is_active=True
        )
        
        client = WhatsAppClient()
        
        self.assertIsNotNone(client.client)
        self.assertEqual(client.phone_number_id, "test_db_phone_id")
        self.assertEqual(client.access_token, "test_db_token")
        mock_whatsapp.assert_called_once_with(
            token="test_db_token",
            phone_number_id="test_db_phone_id"
        )

    @patch('integrations.services.settings')
    @patch('integrations.services.WhatsApp')
    def test_whatsapp_client_initialization_from_env(self, mock_whatsapp, mock_settings):
        """Test WhatsApp client initialization with credentials from environment variables."""
        mock_settings.WHATSAPP_PHONE_NUMBER_ID = "test_env_phone_id"
        mock_settings.WHATSAPP_ACCESS_TOKEN = "test_env_token"
        mock_settings.WHATSAPP_API_VERSION = "v18.0"
        
        client = WhatsAppClient()
        
        self.assertIsNotNone(client.client)
        self.assertEqual(client.phone_number_id, "test_env_phone_id")
        self.assertEqual(client.access_token, "test_env_token")
        mock_whatsapp.assert_called_once_with(
            token="test_env_token",
            phone_number_id="test_env_phone_id"
        )

    @patch('integrations.services.WhatsApp')
    def test_whatsapp_client_database_precedence(self, mock_whatsapp):
        """Test that database credentials take precedence over environment variables."""
        # Create a WhatsApp config in the database
        WhatsAppConfig.objects.create(
            phone_number_id="test_db_phone_id",
            access_token="test_db_token",
            api_version="v19.0",
            is_active=True
        )
        
        with patch('integrations.services.settings') as mock_settings:
            mock_settings.WHATSAPP_PHONE_NUMBER_ID = "test_env_phone_id"
            mock_settings.WHATSAPP_ACCESS_TOKEN = "test_env_token"
            mock_settings.WHATSAPP_API_VERSION = "v18.0"
            
            client = WhatsAppClient()
            
            # Database credentials should be used
            self.assertEqual(client.phone_number_id, "test_db_phone_id")
            self.assertEqual(client.access_token, "test_db_token")
            self.assertEqual(client.api_version, "v19.0")

    @patch('integrations.services.settings')
    def test_whatsapp_client_no_credentials(self, mock_settings):
        """Test WhatsApp client initialization without credentials."""
        mock_settings.WHATSAPP_PHONE_NUMBER_ID = None
        mock_settings.WHATSAPP_ACCESS_TOKEN = None
        mock_settings.WHATSAPP_API_VERSION = "v18.0"
        
        client = WhatsAppClient()
        
        self.assertIsNone(client.client)

    @patch('integrations.services.WhatsApp')
    def test_send_text_message(self, mock_whatsapp):
        """Test sending a text message via WhatsApp."""
        # Create a WhatsApp config in the database
        WhatsAppConfig.objects.create(
            phone_number_id="test_phone_id",
            access_token="test_token",
            api_version="v18.0",
            is_active=True
        )
        
        mock_client_instance = MagicMock()
        mock_whatsapp.return_value = mock_client_instance
        mock_client_instance.send_message.return_value = {"messages": [{"id": "msg_123"}]}
        
        client = WhatsAppClient()
        response = client.send_text_message(self.phone_number, self.message)
        
        mock_client_instance.send_message.assert_called_once_with(
            message=self.message,
            recipient_id="263777123456"  # Without the +
        )
        self.assertIn("messages", response)

    @patch('integrations.services.requests.post')
    def test_send_template_message(self, mock_post):
        """Test sending a template message via the Meta Graph API."""
        # Create a WhatsApp config in the database
        WhatsAppConfig.objects.create(
            phone_number_id="test_phone_id",
            access_token="test_token",
            api_version="v18.0",
            is_active=True
        )

        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"messages": [{"id": "msg_456"}]}
        mock_post.return_value = mock_response

        client = WhatsAppClient()
        components = [{"type": "body", "parameters": [{"type": "text", "text": "123456"}]}]
        response = client.send_template_message(
            self.phone_number,
            "otp_verification",
            components=components
        )

        mock_post.assert_called_once()
        payload = mock_post.call_args.kwargs["json"]
        self.assertEqual(payload["to"], "263777123456")
        self.assertEqual(payload["template"]["name"], "otp_verification")
        self.assertEqual(payload["template"]["components"], components)
        self.assertIn("messages", response)


class WhatsAppConfigModelTestCase(TestCase):
    """Test cases for WhatsAppConfig model."""

    def test_create_whatsapp_config(self):
        """Test creating a WhatsApp configuration."""
        config = WhatsAppConfig.objects.create(
            phone_number_id="test_phone_id",
            access_token="test_token",
            api_version="v18.0",
            webhook_verify_token="test_verify_token",
            is_active=True
        )
        
        self.assertEqual(config.phone_number_id, "test_phone_id")
        self.assertEqual(config.access_token, "test_token")
        self.assertEqual(config.api_version, "v18.0")
        self.assertTrue(config.is_active)

    def test_only_one_active_config(self):
        """Test that only one active configuration is allowed."""
        # Create first active config
        WhatsAppConfig.objects.create(
            phone_number_id="test_phone_id_1",
            access_token="test_token_1",
            api_version="v18.0",
            is_active=True
        )
        
        # Try to create second active config - should raise ValidationError
        config2 = WhatsAppConfig(
            phone_number_id="test_phone_id_2",
            access_token="test_token_2",
            api_version="v18.0",
            is_active=True
        )
        
        with self.assertRaises(Exception):  # ValidationError is raised
            config2.save()

    def test_multiple_inactive_configs(self):
        """Test that multiple inactive configurations are allowed."""
        WhatsAppConfig.objects.create(
            phone_number_id="test_phone_id_1",
            access_token="test_token_1",
            api_version="v18.0",
            is_active=False
        )
        
        config2 = WhatsAppConfig.objects.create(
            phone_number_id="test_phone_id_2",
            access_token="test_token_2",
            api_version="v18.0",
            is_active=False
        )
        
        self.assertEqual(WhatsAppConfig.objects.filter(is_active=False).count(), 2)

    def test_config_string_representation(self):
        """Test the string representation of WhatsAppConfig."""
        config = WhatsAppConfig.objects.create(
            phone_number_id="123456789012345",
            access_token="test_token",
            api_version="v18.0",
            is_active=True
        )
        
        self.assertIn("123456789012345", str(config))


class WhatsAppTemplatesTestCase(TestCase):
    """Test cases for WhatsApp template management."""

    def test_get_template_structure(self):
        """Test retrieving template structure."""
        template = get_template_structure("otp_verification")
        
        self.assertIsNotNone(template)
        self.assertEqual(template["name"], "otp_verification")
        self.assertEqual(template["category"], "AUTHENTICATION")
        self.assertIn("structure", template)

    def test_get_nonexistent_template(self):
        """Test retrieving a non-existent template."""
        template = get_template_structure("nonexistent_template")
        
        self.assertIsNone(template)

    def test_format_template_components(self):
        """
        Test formatting template components for OTP template with URL button fallback.
        
        This test verifies that the OTP template correctly generates both body and button
        components when the has_url_button_fallback flag is enabled. This handles the case
        where templates were manually created in Meta with URL buttons instead of OTP buttons.
        """
        variables = {"code": "123456"}
        components = format_template_components("otp_verification", variables)
        
        self.assertIsInstance(components, list)
        # OTP template with URL button fallback should have 2 components: body + button
        self.assertEqual(len(components), 2)
        
        # Verify body component
        body_component = components[0]
        self.assertEqual(body_component["type"], "body")
        self.assertEqual(body_component["parameters"][0]["text"], "123456")
        
        # Verify button component (URL button fallback for manually created templates)
        button_component = components[1]
        self.assertEqual(button_component["type"], "button")
        self.assertEqual(button_component["sub_type"], "url")
        self.assertEqual(button_component["index"], "0")
        self.assertEqual(button_component["parameters"][0]["text"], "123456")

    def test_format_template_components_multiple_variables(self):
        """Test formatting template with multiple variables."""
        variables = {
            "amount_with_currency": "10.00 USD",
            "sender_name": "John Doe",
            "new_balance_with_currency": "110.00 USD",
            "transaction_id": "TXN123456"
        }
        components = format_template_components("transaction_received", variables)
        
        self.assertIsInstance(components, list)
        self.assertEqual(len(components), 1)
        self.assertEqual(len(components[0]["parameters"]), 4)  # 4 variables: amount, sender, balance, txn_id

    def test_format_template_components_invalid_template(self):
        """Test formatting with invalid template name."""
        with self.assertRaises(ValueError):
            format_template_components("invalid_template", {})


class WhatsAppTemplateSyncTestCase(TestCase):
    """Test cases for WhatsApp template sync functionality."""

    def setUp(self):
        """Set up test fixtures."""
        from .models import WhatsAppTemplate
        self.waba_id = "123456789"
        self.access_token = "test_token"
        self.template_name = "otp_verification"

    @patch('integrations.services.WhatsApp')
    def test_whatsapp_client_loads_waba_id_from_database(self, mock_whatsapp):
        """Test WhatsApp client loads WABA_ID from database."""
        WhatsAppConfig.objects.create(
            waba_id=self.waba_id,
            phone_number_id="test_phone_id",
            access_token=self.access_token,
            api_version="v18.0",
            is_active=True
        )
        
        client = WhatsAppClient()
        
        self.assertEqual(client.waba_id, self.waba_id)
        self.assertEqual(client.access_token, self.access_token)

    @patch('integrations.services.requests.post')
    @patch('integrations.services.WhatsApp')
    def test_create_template_success(self, mock_whatsapp, mock_post):
        """Test successful template creation via Meta API."""
        # Setup
        WhatsAppConfig.objects.create(
            waba_id=self.waba_id,
            phone_number_id="test_phone_id",
            access_token=self.access_token,
            api_version="v18.0",
            is_active=True
        )
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "id": "template_12345",
            "status": "PENDING",
            "category": "AUTHENTICATION"
        }
        mock_response.raise_for_status = MagicMock()
        mock_post.return_value = mock_response
        
        # Test
        client = WhatsAppClient()
        template_data = {
            "name": "test_template",
            "category": "AUTHENTICATION",
            "language": "en_US",
            "components": [{"type": "BODY", "text": "Test message"}]
        }
        result = client.create_template(template_data)
        
        # Assert
        self.assertEqual(result["id"], "template_12345")
        self.assertEqual(result["status"], "PENDING")
        mock_post.assert_called_once()
        
        # Verify API call
        call_args = mock_post.call_args
        self.assertIn(self.waba_id, call_args[0][0])
        self.assertIn("message_templates", call_args[0][0])

    @patch('integrations.services.WhatsApp')
    def test_create_template_no_waba_id(self, mock_whatsapp):
        """Test template creation fails without WABA_ID."""
        WhatsAppConfig.objects.create(
            waba_id="",
            phone_number_id="test_phone_id",
            access_token=self.access_token,
            api_version="v18.0",
            is_active=True
        )
        
        client = WhatsAppClient()
        template_data = {"name": "test"}
        
        with self.assertRaises(Exception) as context:
            client.create_template(template_data)
        
        self.assertIn("WABA_ID not configured", str(context.exception))

    @patch('integrations.services.requests.post')
    @patch('integrations.services.WhatsApp')
    def test_create_template_api_error(self, mock_whatsapp, mock_post):
        """Test template creation handles API errors."""
        WhatsAppConfig.objects.create(
            waba_id=self.waba_id,
            phone_number_id="test_phone_id",
            access_token=self.access_token,
            api_version="v18.0",
            is_active=True
        )
        
        mock_response = MagicMock()
        mock_response.raise_for_status.side_effect = Exception("API Error")
        mock_response.text = "Error details"
        mock_post.return_value = mock_response
        
        client = WhatsAppClient()
        template_data = {"name": "test"}
        
        with self.assertRaises(Exception):
            client.create_template(template_data)

    @patch('integrations.services.requests.get')
    @patch('integrations.services.WhatsApp')
    def test_get_template_status(self, mock_whatsapp, mock_get):
        """Test retrieving template status from Meta."""
        WhatsAppConfig.objects.create(
            waba_id=self.waba_id,
            phone_number_id="test_phone_id",
            access_token=self.access_token,
            api_version="v18.0",
            is_active=True
        )
        
        mock_response = MagicMock()
        mock_response.json.return_value = {
            "data": [{
                "id": "template_12345",
                "name": "test_template",
                "status": "APPROVED"
            }]
        }
        mock_response.raise_for_status = MagicMock()
        mock_get.return_value = mock_response
        
        client = WhatsAppClient()
        result = client.get_template_status("test_template")
        
        self.assertIn("data", result)
        self.assertEqual(result["data"][0]["status"], "APPROVED")
        mock_get.assert_called_once()

    def test_convert_template_to_meta_format(self):
        """Test conversion of internal template format to Meta format."""
        from .whatsapp_templates import convert_template_to_meta_format
        
        result = convert_template_to_meta_format("otp_verification")
        
        # Check required fields
        self.assertEqual(result["name"], "otp_verification")
        self.assertEqual(result["category"], "AUTHENTICATION")
        self.assertEqual(result["language"], "en_US")
        self.assertIn("components", result)
        
        # Check components
        components = result["components"]
        body_component = next(c for c in components if c["type"] == "BODY")
        # OTP authentication templates let Meta generate the body text, so we
        # send add_security_recommendation instead of a "text" field.
        self.assertNotIn("text", body_component)
        self.assertTrue(body_component.get("add_security_recommendation"))
        
        # AUTHENTICATION templates should NOT have footer per Meta requirements
        footer_component = next((c for c in components if c["type"] == "FOOTER"), None)
        self.assertIsNone(footer_component, "AUTHENTICATION templates should not have footers")
        
        # OTP authentication templates omit an explicit BUTTONS component:
        # Meta adds the "Copy code" button automatically (see commit 5078fad).
        buttons_component = next((c for c in components if c["type"] == "BUTTONS"), None)
        self.assertIsNone(buttons_component)

    def test_convert_template_invalid_name(self):
        """Test conversion with invalid template name."""
        from .whatsapp_templates import convert_template_to_meta_format
        
        with self.assertRaises(ValueError):
            convert_template_to_meta_format("invalid_template_name")

    def test_convert_marketing_template_to_meta_format(self):
        """Test conversion of MARKETING template with footer to Meta format."""
        from .whatsapp_templates import convert_template_to_meta_format
        
        result = convert_template_to_meta_format("welcome_message")
        
        # Check required fields
        self.assertEqual(result["name"], "welcome_message")
        self.assertEqual(result["category"], "MARKETING")
        self.assertEqual(result["language"], "en_US")
        self.assertIn("components", result)
        
        # Check components
        components = result["components"]
        body_component = next(c for c in components if c["type"] == "BODY")
        self.assertIn("{{1}}", body_component["text"])
        
        # MARKETING templates should have footer
        footer_component = next((c for c in components if c["type"] == "FOOTER"), None)
        self.assertIsNotNone(footer_component)
        self.assertEqual(footer_component["text"], "Ovii - Your Mobile Wallet")

    def test_whatsapp_template_model_creation(self):
        """Test WhatsAppTemplate model creation."""
        from .models import WhatsAppTemplate
        
        template = WhatsAppTemplate.objects.create(
            name="test_template",
            category="MARKETING",
            language="en",
            status="PENDING"
        )
        
        self.assertEqual(template.name, "test_template")
        self.assertEqual(template.status, "PENDING")
        self.assertIsNone(template.template_id)
        self.assertIsNone(template.last_synced_at)

    def test_whatsapp_template_unique_constraint(self):
        """Test unique constraint on template name and language."""
        from .models import WhatsAppTemplate
        from django.db import IntegrityError
        
        WhatsAppTemplate.objects.create(
            name="test_template",
            category="MARKETING",
            language="en"
        )
        
        # Try to create duplicate
        with self.assertRaises(IntegrityError):
            WhatsAppTemplate.objects.create(
                name="test_template",
                category="MARKETING",
                language="en"
            )


class WhatsAppTemplatePullTestCase(TestCase):
    """Test cases for pulling templates from Meta (list_templates + --pull)."""

    def setUp(self):
        """Set up test fixtures."""
        self.waba_id = "123456789"
        self.access_token = "test_token"
        self.meta_template = {
            "id": "template_111",
            "name": "otp_verification",
            "status": "APPROVED",
            "language": "en",
            "category": "AUTHENTICATION",
            "components": [{"type": "BODY", "text": "{{1}} is your code."}],
        }

    def _create_config(self, waba_id=None):
        return WhatsAppConfig.objects.create(
            waba_id=self.waba_id if waba_id is None else waba_id,
            phone_number_id="test_phone_id",
            access_token=self.access_token,
            api_version="v18.0",
            is_active=True,
        )

    @patch('integrations.services.requests.get')
    @patch('integrations.services.WhatsApp')
    def test_list_templates_single_page(self, mock_whatsapp, mock_get):
        """Test fetching all templates from Meta in a single page."""
        self._create_config()

        mock_response = MagicMock()
        mock_response.json.return_value = {
            "data": [self.meta_template],
            "paging": {"cursors": {"before": "a", "after": "b"}},
        }
        mock_response.raise_for_status = MagicMock()
        mock_get.return_value = mock_response

        client = WhatsAppClient()
        templates = client.list_templates()

        self.assertEqual(len(templates), 1)
        self.assertEqual(templates[0]["name"], "otp_verification")
        mock_get.assert_called_once()
        # Verify the WABA message_templates endpoint was called
        called_url = mock_get.call_args[0][0]
        self.assertIn(self.waba_id, called_url)
        self.assertIn("message_templates", called_url)

    @patch('integrations.services.requests.get')
    @patch('integrations.services.WhatsApp')
    def test_list_templates_follows_pagination(self, mock_whatsapp, mock_get):
        """Test that list_templates follows paging.next across pages."""
        self._create_config()

        second_template = dict(self.meta_template, id="template_222", name="welcome_message")

        page1 = MagicMock()
        page1.json.return_value = {
            "data": [self.meta_template],
            "paging": {"next": "https://graph.facebook.com/next-page"},
        }
        page1.raise_for_status = MagicMock()

        page2 = MagicMock()
        page2.json.return_value = {"data": [second_template], "paging": {}}
        page2.raise_for_status = MagicMock()

        mock_get.side_effect = [page1, page2]

        client = WhatsAppClient()
        templates = client.list_templates()

        self.assertEqual(len(templates), 2)
        self.assertEqual(templates[1]["name"], "welcome_message")
        self.assertEqual(mock_get.call_count, 2)
        # Second call must hit the paging.next URL without re-sending params
        second_call = mock_get.call_args_list[1]
        self.assertEqual(second_call[0][0], "https://graph.facebook.com/next-page")
        self.assertIsNone(second_call[1].get("params"))

    @patch('integrations.services.WhatsApp')
    def test_list_templates_no_waba_id(self, mock_whatsapp):
        """Test list_templates fails clearly without WABA_ID."""
        self._create_config(waba_id="")

        client = WhatsAppClient()
        with self.assertRaises(Exception) as context:
            client.list_templates()

        self.assertIn("WABA_ID not configured", str(context.exception))

    @patch('integrations.services.WhatsApp')
    def test_pull_command_upserts_templates(self, mock_whatsapp):
        """Test that --pull imports Meta templates into the local database."""
        from io import StringIO
        from django.core.management import call_command
        from .models import WhatsAppTemplate

        self._create_config()

        # Pre-existing record that should be updated, not duplicated
        WhatsAppTemplate.objects.create(
            name="otp_verification",
            category="AUTHENTICATION",
            language="en",
            status="PENDING",
        )

        rejected_template = {
            "id": "template_333",
            "name": "deposit_confirmed",
            "status": "REJECTED",
            "language": "en",
            "category": "MARKETING",
            "components": [{"type": "BODY", "text": "Deposit of {{1}} confirmed."}],
            "rejected_reason": "INVALID_FORMAT",
        }

        with patch.object(
            WhatsAppClient,
            'list_templates',
            return_value=[self.meta_template, rejected_template],
        ):
            out = StringIO()
            call_command('sync_whatsapp_templates', '--pull', stdout=out)

        self.assertEqual(WhatsAppTemplate.objects.count(), 2)

        otp = WhatsAppTemplate.objects.get(name="otp_verification", language="en")
        self.assertEqual(otp.status, "APPROVED")
        self.assertEqual(otp.template_id, "template_111")
        self.assertEqual(otp.components, self.meta_template["components"])
        self.assertIsNotNone(otp.last_synced_at)

        rejected = WhatsAppTemplate.objects.get(name="deposit_confirmed", language="en")
        self.assertEqual(rejected.status, "REJECTED")
        self.assertEqual(rejected.rejection_reason, "INVALID_FORMAT")

        output = out.getvalue()
        self.assertIn("PULL SUMMARY", output)
        self.assertIn("Templates in Meta: 2", output)

    @patch('integrations.services.WhatsApp')
    def test_pull_command_specific_template_filter(self, mock_whatsapp):
        """Test that --pull --template only imports the named template."""
        from io import StringIO
        from django.core.management import call_command
        from .models import WhatsAppTemplate

        self._create_config()

        other_template = dict(self.meta_template, id="template_444", name="welcome_message")

        with patch.object(
            WhatsAppClient,
            'list_templates',
            return_value=[self.meta_template, other_template],
        ):
            out = StringIO()
            call_command(
                'sync_whatsapp_templates', '--pull',
                '--template', 'welcome_message', stdout=out,
            )

        self.assertEqual(WhatsAppTemplate.objects.count(), 1)
        self.assertTrue(
            WhatsAppTemplate.objects.filter(name="welcome_message").exists()
        )

    @patch('integrations.services.WhatsApp')
    def test_pull_command_no_waba_id(self, mock_whatsapp):
        """Test that --pull fails with a clear error when WABA_ID is missing."""
        from django.core.management import call_command
        from django.core.management.base import CommandError

        self._create_config(waba_id="")

        with self.assertRaises(CommandError) as context:
            call_command('sync_whatsapp_templates', '--pull')

        self.assertIn("WABA_ID not configured", str(context.exception))
