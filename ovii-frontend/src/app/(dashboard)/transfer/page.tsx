'use client';

import { Suspense } from 'react';
import { SendMoneyFlow } from '@/components/payments/SendMoneyFlow';

/** Merchant payments go through the same transfer endpoint; the backend records them as PAYMENT for approved merchants. */
export default function Page() {
  // useSearchParams (used for pre-filled request links) needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <SendMoneyFlow variant="merchant" />
    </Suspense>
  );
}
