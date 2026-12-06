from django.db import models
from django.conf import settings


class Notification(models.Model):
    class Channel(models.TextChoices):
        EMAIL = "EMAIL", "Email"
        SMS = "SMS", "SMS"
        WHATSAPP = "WHATSAPP", "WhatsApp"
        PUSH = "PUSH", "Push"
        IN_APP = "IN_APP", "In-App"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        SENT = "SENT", "Sent"
        FAILED = "FAILED", "Failed"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications"
    )
    channel = models.CharField(max_length=10, choices=Channel.choices)
    target = models.CharField(
        max_length=255, help_text="Email address, phone number, or device token"
    )
    title = models.CharField(max_length=255)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.PENDING
    )
    created_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_channel_display()} to {self.recipient}: {self.title}"


class ContactMessage(models.Model):
    """A message sent from the public contact form on the website.

    Stored first, then emailed to SUPPORT_EMAIL by a Celery task, so nothing
    is lost if the mail server is down: failed rows stay visible in the admin.
    """

    class Topic(models.TextChoices):
        SUPPORT = "Support", "Support"
        BUSINESS = "Business & merchants", "Business & merchants"
        AGENTS = "Agents", "Agents"
        DEVELOPERS = "Developers", "Developers"
        PARTNERSHIPS = "Partnerships", "Partnerships"
        PRESS = "Press", "Press"

    class Status(models.TextChoices):
        NEW = "NEW", "New"
        EMAILED = "EMAILED", "Emailed"
        FAILED = "FAILED", "Email failed"

    name = models.CharField(max_length=120)
    email = models.EmailField()
    topic = models.CharField(max_length=32, choices=Topic.choices, default=Topic.SUPPORT)
    message = models.TextField(max_length=5000)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.NEW)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.topic} from {self.name} <{self.email}>"
