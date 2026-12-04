from decimal import Decimal, InvalidOperation
from django.db import transaction as db_transaction
from django.db.models import Q
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Transaction
from .serializers import (
    WalletSerializer,
    TransactionSerializer,
    TransactionCreateSerializer,
    ApproveMerchantPaymentSerializer,
    PaymentRequestSerializer,
    is_approved_merchant,
)
from .permissions import IsMobileVerifiedOrHigher
from .services import (
    create_transaction,
    create_compensation_transaction,
    TransactionError,
    TransactionLimitExceededError,
)


class GetTransactionChargeView(APIView):
    """
    API view to get the transaction charge for a given amount.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        from .services import get_transaction_charge

        transaction_type = request.query_params.get("transaction_type")
        amount_str = request.query_params.get("amount")

        if not transaction_type or not amount_str:
            return Response(
                {"detail": "transaction_type and amount are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            amount = Decimal(amount_str)
        except (InvalidOperation, TypeError):
            return Response(
                {"detail": "Invalid amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # If the recipient is known and is an approved merchant, the transfer
        # endpoint will record a PAYMENT, so quote the PAYMENT charge.
        destination = request.query_params.get("destination_phone_number")
        if destination and transaction_type.upper() == Transaction.TransactionType.TRANSFER:
            from users.models import OviiUser

            dest_user = (
                OviiUser.objects.filter(phone_number=destination)
                .select_related("merchant_profile")
                .first()
            )
            if dest_user and is_approved_merchant(dest_user):
                transaction_type = Transaction.TransactionType.PAYMENT

        charge = get_transaction_charge(
            transaction_type, request.user.role, amount
        )
        charge_amount = charge.calculate_charge(amount) if charge else Decimal("0.00")

        return Response(
            {"charge_amount": charge_amount}, status=status.HTTP_200_OK
        )


class MyWalletView(generics.RetrieveAPIView):
    """
    API view for an authenticated user to retrieve their wallet details.
    """

    serializer_class = WalletSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user.wallet


class TransactionHistoryView(generics.ListAPIView):
    """
    API view for an authenticated user to retrieve their transaction history,
    listing both sent and received transactions, ordered by most recent.
    """

    serializer_class = TransactionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user_wallet = self.request.user.wallet
        return (
            Transaction.objects.filter(
                Q(wallet=user_wallet) | Q(related_wallet=user_wallet)
            )
            .select_related("wallet__user", "related_wallet__user")
            .order_by("-timestamp")
        )


class CreateTransactionView(generics.CreateAPIView):
    """
    API view to create a new peer-to-peer transaction.
    Uses the perform_wallet_transfer service to ensure atomicity.
    """

    serializer_class = TransactionCreateSerializer
    permission_classes = [IsAuthenticated, IsMobileVerifiedOrHigher]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
            # The serializer's .save() method will now handle the transaction creation
            # because we've implemented the logic in its create() method.
            self.perform_create(
                serializer
            )  # This sets serializer.instance to the created Transaction object
            # Use TransactionSerializer to represent the created transaction for the response
            response_serializer = TransactionSerializer(serializer.instance)
            headers = self.get_success_headers(response_serializer.data)
            return Response(
                response_serializer.data,
                status=status.HTTP_201_CREATED,
                headers=headers,
            )
        except (TransactionError, TransactionLimitExceededError) as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class CompensationTransactionView(APIView):
    """
    Staff-only endpoint to create a compensation (reversal) transaction.

    A compensation is an immutable, clearly-labelled counter-transaction that
    neutralises the financial effect of an existing completed transaction.
    The original transaction is never modified.
    """

    permission_classes = [IsAuthenticated, IsAdminUser]

    def post(self, request, transaction_id, *args, **kwargs):
        try:
            original_tx = Transaction.objects.get(id=transaction_id)
        except Transaction.DoesNotExist:
            return Response(
                {"detail": "Transaction not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        reason = request.data.get("reason", "")

        try:
            compensation = create_compensation_transaction(
                original_transaction=original_tx,
                initiated_by=request.user,
                reason=reason,
            )
            response_serializer = TransactionSerializer(compensation)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)
        except TransactionError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)


def _pending_payment_queryset(user):
    """Pending merchant payment requests addressed to `user`."""
    return Transaction.objects.filter(
        wallet=user.wallet,
        status=Transaction.Status.PENDING,
        transaction_type=Transaction.TransactionType.PAYMENT,
    )


def _not_found():
    return Response(
        {"detail": "Pending payment not found or you do not have permission to act on it."},
        status=status.HTTP_404_NOT_FOUND,
    )


class PaymentRequestListView(generics.ListAPIView):
    """
    Lists the merchant payment requests waiting for the authenticated
    customer's approval, newest first.
    """

    serializer_class = PaymentRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            _pending_payment_queryset(self.request.user)
            .select_related("related_wallet__user__merchant_profile", "wallet__user")
            .order_by("-timestamp")
        )


class ApproveMerchantPaymentView(APIView):
    """
    API view for a customer to approve a pending merchant payment with their PIN.

    The pending request is row-locked for the whole operation, so two
    simultaneous approvals (double tap, retried request) can never pay twice:
    the second one waits, then finds the request no longer pending.
    """

    permission_classes = [IsAuthenticated, IsMobileVerifiedOrHigher]

    def post(self, request, transaction_id, *args, **kwargs):
        # Validate the PIN before touching any rows.
        serializer = ApproveMerchantPaymentSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)

        try:
            with db_transaction.atomic():
                try:
                    pending_tx = (
                        _pending_payment_queryset(request.user)
                        .select_for_update()
                        .get(id=transaction_id)
                    )
                except Transaction.DoesNotExist:
                    return _not_found()

                # Moves the money atomically; raises (and rolls back this whole
                # block, leaving the request PENDING) on insufficient funds or limits.
                completed_tx = create_transaction(
                    sender_wallet=pending_tx.wallet,
                    receiver_wallet=pending_tx.related_wallet,
                    amount=pending_tx.amount,
                    transaction_type=Transaction.TransactionType.PAYMENT,
                    description=pending_tx.description,
                )
                # Close the request. It is kept (never deleted) for the audit trail.
                pending_tx.status = Transaction.Status.FAILED
                pending_tx.description = (
                    f"Approved - settled by {completed_tx.transaction_reference}"
                )[:255]
                pending_tx.save()
        except (TransactionError, TransactionLimitExceededError) as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            {
                "detail": "Payment approved and completed successfully.",
                "transaction": TransactionSerializer(completed_tx).data,
            },
            status=status.HTTP_200_OK,
        )


class DeclineMerchantPaymentView(APIView):
    """API view for a customer to decline a pending merchant payment request."""

    permission_classes = [IsAuthenticated]

    def post(self, request, transaction_id, *args, **kwargs):
        with db_transaction.atomic():
            try:
                pending_tx = (
                    _pending_payment_queryset(request.user)
                    .select_for_update()
                    .get(id=transaction_id)
                )
            except Transaction.DoesNotExist:
                return _not_found()
            pending_tx.status = Transaction.Status.FAILED
            pending_tx.description = (
                f"Declined by customer - {pending_tx.description}".rstrip(" -")
            )[:255]
            pending_tx.save()
        return Response({"detail": "Payment request declined."}, status=status.HTTP_200_OK)
