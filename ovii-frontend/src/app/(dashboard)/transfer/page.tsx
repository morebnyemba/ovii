'use client';

import { SendMoneyFlow } from '@/components/payments/SendMoneyFlow';

/** Merchant payments go through the same transfer endpoint; the backend detects merchant recipients. */
export default function PayMerchantPage() {
  return <SendMoneyFlow variant="merchant" />;
}
