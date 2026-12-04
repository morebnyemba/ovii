"""
Author: Moreblessing Nyemba +263787211325
Date: 2024-05-21
Description: Defines API views for the agents app.
"""

import secrets

from django.db import transaction as db_transaction
from django.db.models import Q
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Agent
from .services import process_agent_transaction
from .permissions import IsApprovedAgent
from .serializers import (
    AgentProfileSerializer,
    AgentOnboardingSerializer,
    CommissionSerializer,
)
from wallets.serializers import (
    AgentCashInSerializer,
    CustomerCashOutRequestSerializer,
    TransactionSerializer,
)
from wallets.models import Transaction
from wallets.services import (
    create_transaction,
    TransactionError,
    TransactionLimitExceededError,
)


from rest_framework.parsers import MultiPartParser, FormParser

class AgentOnboardingView(generics.CreateAPIView):
    """
    API view for a new agent to onboard.
    """

    serializer_class = AgentOnboardingSerializer
    parser_classes = (MultiPartParser, FormParser)
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        """
        Creates a new agent and sets the user's role to AGENT.
        """
        from users.models import OviiUser

        user = self.request.user
        if hasattr(user, "agent_profile"):
            raise ValidationError({"detail": "You already have an agent application."})
        if hasattr(user, "merchant_profile"):
            raise ValidationError({"detail": "Merchant accounts cannot also register as agents."})

        # Role change and profile creation succeed or fail together.
        with db_transaction.atomic():
            user.role = OviiUser.Role.AGENT
            user.save(update_fields=["role"])
            serializer.save(user=user, agent_code=self._generate_agent_code())

    @staticmethod
    def _generate_agent_code() -> str:
        """Unique, human-friendly code customers type at the agent (e.g. AG-7K2Q9M)."""
        alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no 0/O/1/I confusion
        for _ in range(20):
            code = "AG-" + "".join(secrets.choice(alphabet) for _ in range(6))
            if not Agent.objects.filter(agent_code=code).exists():
                return code
        raise ValidationError({"detail": "Could not allocate an agent code. Please try again."})


class AgentProfileView(generics.RetrieveAPIView):
    """
    API view for an approved agent to retrieve their profile details.
    """

    serializer_class = AgentProfileSerializer
    permission_classes = [IsApprovedAgent]

    def get_object(self):
        # The permission class ensures agent_profile exists.
        return self.request.user.agent_profile


def _agent_result(tx, commission, detail):
    """Response body shared by cash-in and cash-out."""
    return {
        "detail": detail,
        "transaction": TransactionSerializer(tx).data,
        "commission_amount": str(commission.amount) if commission else "0.00",
    }


class AgentCashInView(generics.CreateAPIView):
    """
    An agent deposits a customer's cash into their wallet (DEPOSIT: agent
    float -> customer). The agent earns their tier commission on it.
    """

    serializer_class = AgentCashInSerializer
    permission_classes = [IsApprovedAgent]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        customer_wallet = serializer.validated_data["customer_wallet"]
        try:
            tx, commission = process_agent_transaction(
                agent=request.user.agent_profile,
                sender_wallet=request.user.wallet,
                receiver_wallet=customer_wallet,
                amount=serializer.validated_data["amount"],
                transaction_type=Transaction.TransactionType.DEPOSIT,
                description=f"Agent cash-in for {customer_wallet.user.phone_number}",
            )
        except (TransactionError, TransactionLimitExceededError) as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(_agent_result(tx, commission, "Cash-in successful."), status=status.HTTP_201_CREATED)


class CustomerCashOutRequestView(generics.CreateAPIView):
    """
    A customer withdraws cash at an agent (WITHDRAWAL: customer -> agent
    float). The agent hands over the cash and earns their tier commission.
    """

    serializer_class = CustomerCashOutRequestSerializer
    permission_classes = [IsAuthenticated]  # Any authenticated user can request

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        agent_wallet = serializer.validated_data["agent_wallet"]
        agent = agent_wallet.user.agent_profile
        try:
            tx, commission = process_agent_transaction(
                agent=agent,
                sender_wallet=request.user.wallet,
                receiver_wallet=agent_wallet,
                amount=serializer.validated_data["amount"],
                transaction_type=Transaction.TransactionType.WITHDRAWAL,
                description=f"Customer cash-out to agent {agent.agent_code}",
            )
        except (TransactionError, TransactionLimitExceededError) as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        # The commission is the agent's business; don't expose it to the customer.
        body = _agent_result(tx, None, "Cash-out successful. Please collect your cash from the agent.")
        body.pop("commission_amount")
        return Response(body, status=status.HTTP_201_CREATED)


class AgentTransactionHistoryView(generics.ListAPIView):
    """
    API view for an agent to retrieve their transaction history.
    """

    serializer_class = TransactionSerializer
    permission_classes = [IsApprovedAgent]

    def get_queryset(self):
        """
        Returns the transactions where the agent is either the sender or the receiver.
        """
        user = self.request.user
        return (
            Transaction.objects.filter(Q(wallet__user=user) | Q(related_wallet__user=user))
            .select_related("wallet__user", "related_wallet__user")
            .order_by("-timestamp")
        )


class AgentCommissionHistoryView(generics.ListAPIView):
    """
    API view for an agent to retrieve their commission history.
    """

    serializer_class = CommissionSerializer
    permission_classes = [IsApprovedAgent]

    def get_queryset(self):
        """
        Returns the commission transactions for the agent.
        """
        user = self.request.user
        return (
            Transaction.objects.filter(
                wallet__user=user, transaction_type=Transaction.TransactionType.COMMISSION
            )
            .select_related("commission_source")
            .order_by("-timestamp")
        )
