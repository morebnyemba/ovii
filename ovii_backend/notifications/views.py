import logging

from django.db import transaction
from rest_framework import generics, viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from .models import Notification
from .serializers import ContactMessageSerializer, NotificationSerializer
from . import tasks

logger = logging.getLogger(__name__)


class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Filter notifications to only show the authenticated user's notifications."""
        return self.queryset.filter(recipient=self.request.user)

    def perform_create(self, serializer):
        notification = serializer.save(recipient=self.request.user)
        if notification.channel == Notification.Channel.EMAIL:
            tasks.send_email_task.delay(notification.id)
        elif notification.channel == Notification.Channel.SMS:
            tasks.send_sms_task.delay(notification.id)
        elif notification.channel == Notification.Channel.WHATSAPP:
            tasks.send_whatsapp_task.delay(notification.id)
        elif notification.channel == Notification.Channel.PUSH:
            tasks.send_push_task.delay(notification.id)
        elif notification.channel == Notification.Channel.IN_APP:
            tasks.send_in_app_task.delay(notification.id)

    @action(detail=False, methods=["post"])
    def mark_all_read(self, request):
        """Mark all unread notifications for the authenticated user as read."""
        updated_count = self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response(
            {"message": f"Marked {updated_count} notifications as read."},
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=["get"])
    def unread_count(self, request):
        """Get the count of unread notifications for the authenticated user."""
        count = self.get_queryset().filter(is_read=False).count()
        return Response({"unread_count": count}, status=status.HTTP_200_OK)


def queue_contact_email(message_id):
    """Queue the support email. The message is already saved, so a broker
    outage must not turn into an error for the sender: it stays NEW in the
    admin, where "Email to support" sends it again."""
    try:
        # retry=False: fail fast instead of holding the request while Celery retries the broker.
        tasks.send_contact_message_task.apply_async(args=[message_id], retry=False)
    except Exception:
        logger.exception(f"Could not queue email for contact message {message_id}")


class ContactMessageView(generics.CreateAPIView):
    """Public contact form. No auth (so no CSRF), throttled per client."""

    serializer_class = ContactMessageSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "contact"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        honeypot = serializer.validated_data.pop("website", "")
        if not honeypot:
            message = serializer.save()
            transaction.on_commit(lambda: queue_contact_email(message.id))
        # Same answer either way, so bots learn nothing from the honeypot.
        return Response(
            {"status": "success", "message": "Message received."},
            status=status.HTTP_201_CREATED,
        )
