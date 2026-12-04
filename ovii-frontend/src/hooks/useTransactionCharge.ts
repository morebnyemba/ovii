'use client';

import { useEffect, useState } from 'react';
import Decimal from 'decimal.js';
import api from '@/lib/api';

/**
 * Looks up the fee for a prospective transaction. Debounced so we don't hit
 * the API on every keystroke, and ignores out-of-order responses so a slow
 * request for "1" can never overwrite the fee shown for "100".
 */
export function useTransactionCharge(transactionType: string, amount: string, delay = 350) {
  const [charge, setCharge] = useState<Decimal | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let valid = false;
    try {
      valid = amount !== '' && new Decimal(amount).greaterThan(0);
    } catch {
      valid = false;
    }
    if (!valid) {
      const reset = setTimeout(() => {
        setCharge(null);
        setLoading(false);
      }, 0);
      return () => clearTimeout(reset);
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/wallets/get-charge/', {
          params: { transaction_type: transactionType, amount },
        });
        if (!cancelled) setCharge(new Decimal(data?.charge_amount ?? 0));
      } catch {
        if (!cancelled) setCharge(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [transactionType, amount, delay]);

  return { charge, loading };
}
