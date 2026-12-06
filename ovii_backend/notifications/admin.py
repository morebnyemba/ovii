from django.contrib import admin
from .models import ContactMessage, Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("recipient", "title", "is_read", "created_at")
    list_filter = ("is_read", "created_at")
    search_fields = ("recipient__email", "title", "message")


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("created_at", "topic", "name", "email", "status")
    list_filter = ("topic", "status", "created_at")
    search_fields = ("name", "email", "message")
    readonly_fields = ("name", "email", "topic", "message", "created_at")
    actions = ["email_to_support"]

    @admin.action(description="Email to support (again)")
    def email_to_support(self, request, queryset):
        from .views import queue_contact_email

        for message in queryset:
            queue_contact_email(message.id)
        self.message_user(request, f"Queued {queryset.count()} message(s).")
