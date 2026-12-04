import type { Transaction } from '@/lib/store/useUserStore';

export type TxDirection = 'in' | 'out' | 'neutral';
export type TxDisplayStatus = 'completed' | 'pending' | 'failed' | 'settled' | 'declined';

export interface TxDescription {
  title: string;
  counterparty: string | null;
  direction: TxDirection;
  status: TxDisplayStatus;
  /** Whether this row moved money (closed merchant requests did not). */
  movedMoney: boolean;
}

/**
 * Human description of a transaction from the signed-in user's point of view.
 * The API reports transaction_type as its display label ("Transfer", "Payment"...).
 */
export function describeTransaction(tx: Transaction, myPhone?: string): TxDescription {
  const type = tx.transaction_type;
  const outgoing = tx.sender === myPhone;
  const counterparty = outgoing ? tx.receiver : tx.sender;
  const description = tx.description || '';

  // A merchant payment *request* is closed (status FAILED) once the customer
  // approves or declines it; the real money movement is a separate row.
  if (type === 'Payment' && tx.status === 'FAILED') {
    if (description.startsWith('Approved - settled')) {
      return { title: `Payment request from ${tx.receiver ?? 'merchant'}`, counterparty: tx.receiver, direction: 'neutral', status: 'settled', movedMoney: false };
    }
    if (description.startsWith('Declined by customer')) {
      return { title: `Payment request from ${tx.receiver ?? 'merchant'}`, counterparty: tx.receiver, direction: 'neutral', status: 'declined', movedMoney: false };
    }
  }

  const status: TxDisplayStatus = tx.status === 'COMPLETED' ? 'completed' : tx.status === 'PENDING' ? 'pending' : 'failed';

  if (tx.is_compensation) {
    return {
      title: tx.compensates_reference ? `Reversal of ${tx.compensates_reference}` : 'Reversal',
      counterparty,
      direction: outgoing ? 'out' : 'in',
      status,
      movedMoney: status === 'completed',
    };
  }

  // Commissions are earned by the wallet owner (their wallet is the primary one).
  if (type === 'Commission') {
    return { title: 'Commission earned', counterparty: null, direction: 'in', status, movedMoney: status === 'completed' };
  }

  // Cash-ins / cash-outs made before DEPOSIT/WITHDRAWAL types existed were
  // recorded as transfers; recognise them by the description the backend wrote.
  if (type === 'Transfer' && description.startsWith('Agent cash-in for')) {
    return {
      title: outgoing ? `Cash in for ${tx.receiver ?? 'customer'}` : `Cash in via agent`,
      counterparty, direction: outgoing ? 'out' : 'in', status, movedMoney: status === 'completed',
    };
  }
  if (type === 'Transfer' && description.startsWith('Customer cash-out to agent')) {
    const code = description.replace('Customer cash-out to agent', '').trim();
    return {
      title: outgoing ? `Cash out at ${code || 'agent'}` : `Cash out by ${tx.sender ?? 'customer'}`,
      counterparty, direction: outgoing ? 'out' : 'in', status, movedMoney: status === 'completed',
    };
  }

  if (type === 'Payment' && tx.status === 'PENDING' && outgoing) {
    return { title: `Payment requested by ${tx.receiver ?? 'merchant'}`, counterparty: tx.receiver, direction: 'out', status, movedMoney: false };
  }

  const titles: Record<string, [string, string]> = {
    Transfer: [`Sent to ${counterparty ?? 'Unknown'}`, `Received from ${counterparty ?? 'Unknown'}`],
    Payment: [`Paid ${counterparty ?? 'merchant'}`, `Payment from ${counterparty ?? 'customer'}`],
    Withdrawal: [`Cash out at agent ${counterparty ?? ''}`.trim(), `Cash out by ${counterparty ?? 'customer'}`],
    Deposit: [`Cash in for ${counterparty ?? 'customer'}`, `Cash in via agent ${counterparty ?? ''}`.trim()],
  };
  const [outTitle, inTitle] = titles[type] ?? [`${type} sent`, `${type} received`];

  return {
    title: outgoing ? outTitle : inTitle,
    counterparty,
    direction: outgoing ? 'out' : 'in',
    status,
    movedMoney: status === 'completed',
  };
}
