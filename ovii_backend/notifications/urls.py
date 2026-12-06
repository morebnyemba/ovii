from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ContactMessageView, NotificationViewSet

router = DefaultRouter()
router.register(r"notifications", NotificationViewSet, basename="notification")

urlpatterns = [
    path("contact/", ContactMessageView.as_view(), name="contact-message"),
    path("", include(router.urls)),
]
