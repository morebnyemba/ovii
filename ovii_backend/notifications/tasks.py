from celery import shared_task
from . import services


@shared_task
def send_email_task(notification_id):
    services.send_email_notification(notification_id)


@shared_task
def send_sms_task(notification_id):
    services.send_sms_notification(notification_id)


@shared_task
def send_push_task(notification_id):
    services.send_push_notification(notification_id)


@shared_task
def send_in_app_task(notification_id):
    services.send_in_app_notification(notification_id)


@shared_task
def send_whatsapp_task(notification_id):
    services.send_whatsapp_notification(notification_id)


@shared_task(ignore_result=True, autoretry_for=(Exception,), retry_backoff=60, max_retries=5)
def send_contact_message_task(message_id):
    services.send_contact_message_email(message_id)
