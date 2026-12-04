"""
Author: Moreblessing Nyemba +263787211325
Date: 2024-05-21
Description: Defines serializers for the agents app.
"""

from decimal import Decimal

from django.db.models import Sum
from django.utils import timezone
from rest_framework import serializers
from .models import Agent
from wallets.models import Transaction


class AgentProfileSerializer(serializers.ModelSerializer):
    """Serializer to display an agent's profile details."""
    tier = serializers.StringRelatedField()
    commission_rate = serializers.SerializerMethodField()
    commission_today = serializers.SerializerMethodField()
    commission_total = serializers.SerializerMethodField()

    class Meta:
        model = Agent
        fields = [
            "agent_code",
            "business_name",
            "location",
            "tier",
            "commission_rate",
            "commission_today",
            "commission_total",
            "is_approved",
            "created_at",
        ]
        read_only_fields = ["agent_code", "is_approved", "created_at"]

    def get_commission_rate(self, obj):
        from .services import commission_rate_for

        return str(commission_rate_for(obj))

    def _commissions(self, obj):
        return Transaction.objects.filter(
            wallet__user=obj.user,
            transaction_type=Transaction.TransactionType.COMMISSION,
            status=Transaction.Status.COMPLETED,
        )

    def get_commission_today(self, obj):
        start = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)
        total = self._commissions(obj).filter(timestamp__gte=start).aggregate(t=Sum("amount"))["t"]
        return str(Decimal(total or 0).quantize(Decimal("0.01")))

    def get_commission_total(self, obj):
        total = self._commissions(obj).aggregate(t=Sum("amount"))["t"]
        return str(Decimal(total or 0).quantize(Decimal("0.01")))


class AgentOnboardingSerializer(serializers.ModelSerializer):
    """Serializer for onboarding a new agent."""

    class Meta:
        model = Agent
        fields = [
            "business_name",
            "location",
            "business_address",
            "business_registration_number",
            "business_registration_document",
            "proof_of_address_document",
        ]
        extra_kwargs = {
            'business_name': {'required': True},
            'location': {'required': True},
        }


class CommissionSerializer(serializers.ModelSerializer):
    """Serializer for displaying agent commission history."""

    source_reference = serializers.CharField(
        source="commission_source.transaction_reference", read_only=True, default=None
    )
    source_type = serializers.CharField(
        source="commission_source.get_transaction_type_display", read_only=True, default=None
    )
    source_amount = serializers.DecimalField(
        source="commission_source.amount", max_digits=12, decimal_places=2, read_only=True, default=None
    )

    class Meta:
        model = Transaction
        fields = [
            "id",
            "transaction_reference",
            "amount",
            "description",
            "timestamp",
            "source_reference",
            "source_type",
            "source_amount",
        ]
        read_only_fields = fields
