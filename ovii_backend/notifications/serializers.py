from rest_framework import serializers
from .models import ContactMessage, Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = (
            "id",
            "recipient",
            "channel",
            "target",
            "title",
            "message",
            "is_read",
            "status",
            "created_at",
            "sent_at",
        )
        read_only_fields = ("recipient", "status", "sent_at")


class ContactMessageSerializer(serializers.ModelSerializer):
    # Honeypot: hidden from people by the form's CSS; bots fill it in.
    website = serializers.CharField(required=False, allow_blank=True, write_only=True)

    class Meta:
        model = ContactMessage
        fields = ("name", "email", "topic", "message", "website")

    def validate_name(self, value):
        # The name goes into the email subject: no line breaks (header injection).
        return " ".join(value.split())
