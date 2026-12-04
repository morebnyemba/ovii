"""
Author: Moreblessing Nyemba +263787211325
Date: 2024-05-21
Description: Defines API views for the merchants app.
"""

from django.db import IntegrityError, transaction as db_transaction
from django.db.models import Q
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from .permissions import IsApprovedMerchant, IsApprovedMerchantAPI
from .serializers import (
    MerchantProfileSerializer,
    MerchantProfileUpdateSerializer,
    MerchantOnboardingSerializer,
)
from wallets.serializers import MerchantPaymentRequestSerializer, TransactionSerializer
from wallets.models import Transaction


class MerchantOnboardingView(generics.CreateAPIView):
    """
    API view for a new merchant to onboard.
    """

    serializer_class = MerchantOnboardingSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        """
        Creates a new merchant and sets the user's role to MERCHANT.
        """
        from users.models import OviiUser

        user = self.request.user
        if hasattr(user, "merchant_profile"):
            raise ValidationError({"detail": "You already have a merchant application."})
        if hasattr(user, "agent_profile"):
            raise ValidationError({"detail": "Agent accounts cannot also register as merchants."})
        user.role = OviiUser.Role.MERCHANT
        user.save()
        serializer.save(user=user)


class MerchantProfileView(generics.RetrieveUpdateAPIView):
    """
    API view for an approved merchant to retrieve and update their profile.
    Handles GET to retrieve and PUT/PATCH to update.
    """

    permission_classes = [IsApprovedMerchant]

    def get_object(self):
        # The permission class ensures merchant_profile exists.
        return self.request.user.merchant_profile

    def get_serializer_class(self):
        if self.request.method in ["PUT", "PATCH"]:
            return MerchantProfileUpdateSerializer
        return MerchantProfileSerializer


class RegenerateAPIKeyView(APIView):
    """
    API view for a merchant to regenerate their API key.
    """

    permission_classes = [IsApprovedMerchant]

    def post(self, request, *args, **kwargs):
        """
        Generates a new API key for the merchant and returns it.
        """
        merchant = request.user.merchant_profile
        merchant.regenerate_api_key()
        return Response(
            {
                "detail": "API Key regenerated successfully.",
                "api_key": str(merchant.api_key),
            },
            status=status.HTTP_200_OK,
        )


class MerchantRequestPaymentView(generics.CreateAPIView):
    """
    API view for a merchant to request a payment from a customer.
    Authenticated with the merchant's API key (`Authorization: Api-Key <key>`).

    Creates a PENDING PAYMENT owned by the customer, with the merchant's wallet
    as the related wallet. No money moves until the customer approves it with
    their PIN (see wallets.ApproveMerchantPaymentView).

    Idempotent: sending the same `external_reference_id` again returns the
    original request (HTTP 200) instead of creating a second charge.
    """

    serializer_class = MerchantPaymentRequestSerializer
    permission_classes = [IsApprovedMerchantAPI]

    def create(self, request, *args, **kwargs):
        from users.models import OviiUser

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        merchant_wallet = request.user.wallet
        external_ref = (data.get("external_reference_id") or "").strip() or None

        if external_ref:
            existing = Transaction.objects.filter(
                related_wallet=merchant_wallet, external_reference=external_ref
            ).first()
            if existing:
                return Response(TransactionSerializer(existing).data, status=status.HTTP_200_OK)

        customer = OviiUser.objects.select_related("wallet").get(
            phone_number=data["customer_phone_number"]
        )
        if customer.pk == request.user.pk:
            return Response(
                {"customer_phone_number": ["You cannot request a payment from yourself."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with db_transaction.atomic():
                tx = Transaction.objects.create(
                    wallet=customer.wallet,
                    related_wallet=merchant_wallet,
                    amount=data["amount"],
                    description=data.get("description", ""),
                    status=Transaction.Status.PENDING,
                    transaction_type=Transaction.TransactionType.PAYMENT,
                    external_reference=external_ref,
                )
        except IntegrityError:
            # A concurrent request with the same reference won the race.
            existing = Transaction.objects.filter(
                related_wallet=merchant_wallet, external_reference=external_ref
            ).first()
            if existing:
                return Response(TransactionSerializer(existing).data, status=status.HTTP_200_OK)
            raise

        return Response(TransactionSerializer(tx).data, status=status.HTTP_201_CREATED)


class MerchantTransactionHistoryView(generics.ListAPIView):
    """
    API view for a merchant to retrieve their transaction history.
    """

    serializer_class = TransactionSerializer
    permission_classes = [IsApprovedMerchant]

    def get_queryset(self):
        """
        Returns the transactions where the merchant is either the sender or the receiver.
        """
        user = self.request.user
        return (
            Transaction.objects.filter(Q(wallet__user=user) | Q(related_wallet__user=user))
            .select_related("wallet__user", "related_wallet__user")
            .order_by("-timestamp")
        )
