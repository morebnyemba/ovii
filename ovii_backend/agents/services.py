"""
Agent cash-in / cash-out settlement and commission payment.
"""

from decimal import Decimal, ROUND_DOWN

from django.conf import settings
from django.db import transaction
from django.db.models import F

from wallets.models import SystemWallet, Transaction, Wallet
from wallets.services import create_transaction
from wallets.signals import transaction_completed

from .models import Agent

CENT = Decimal("0.01")


def commission_rate_for(agent: Agent) -> Decimal:
    """The agent's commission rate in percent."""
    if agent.tier_id:
        return Decimal(agent.tier.commission_rate)
    return Decimal(getattr(settings, "AGENT_DEFAULT_COMMISSION_RATE", Decimal("0")))


def calculate_commission(agent: Agent, amount: Decimal) -> Decimal:
    """Commission on `amount`, rounded *down* to the cent so we never overpay."""
    rate = commission_rate_for(agent)
    if rate <= 0 or amount <= 0:
        return Decimal("0.00")
    return (Decimal(amount) * rate / Decimal(100)).quantize(CENT, rounding=ROUND_DOWN)


def pay_commission(agent: Agent, source: Transaction) -> Transaction | None:
    """
    Credit the agent's commission for `source` (a completed DEPOSIT or
    WITHDRAWAL) and debit the commission pool. Must run inside the same
    atomic block that created `source`. Returns the COMMISSION transaction,
    or None when the commission rounds to zero.
    """
    amount = calculate_commission(agent, source.amount)
    if amount <= 0:
        return None

    agent_wallet = Wallet.objects.select_for_update().get(user=agent.user)
    agent_wallet.balance += amount
    agent_wallet.save(update_fields=["balance", "updated_at"])

    pool, _ = SystemWallet.objects.get_or_create(name=settings.AGENT_COMMISSION_POOL_NAME)
    SystemWallet.objects.filter(pk=pool.pk).update(balance=F("balance") - amount)

    commission = Transaction.objects.create(
        wallet=agent_wallet,
        related_wallet=None,
        amount=amount,
        transaction_type=Transaction.TransactionType.COMMISSION,
        status=Transaction.Status.COMPLETED,
        description=f"Commission on {source.transaction_reference}",
        commission_source=source,
    )
    transaction.on_commit(
        lambda: transaction_completed.send(sender=Transaction, transaction=commission)
    )
    return commission


def process_agent_transaction(
    *,
    agent: Agent,
    sender_wallet: Wallet,
    receiver_wallet: Wallet,
    amount: Decimal,
    transaction_type: str,
    description: str,
) -> tuple[Transaction, Transaction | None]:
    """
    Settle an agent cash-in (DEPOSIT: agent -> customer) or customer cash-out
    (WITHDRAWAL: customer -> agent) and pay the agent's commission, all or
    nothing. Raises TransactionError / TransactionLimitExceededError.
    """
    if transaction_type not in (
        Transaction.TransactionType.DEPOSIT,
        Transaction.TransactionType.WITHDRAWAL,
    ):
        raise ValueError("Agent transactions must be DEPOSIT or WITHDRAWAL.")

    with transaction.atomic():
        tx = create_transaction(
            sender_wallet=sender_wallet,
            receiver_wallet=receiver_wallet,
            amount=amount,
            transaction_type=transaction_type,
            description=description,
        )
        commission = pay_commission(agent, tx)
    return tx, commission
