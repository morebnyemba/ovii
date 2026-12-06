'use client';

import { Suspense } from 'react';
import { SendMoneyFlow } from '@/components/payments/SendMoneyFlow';


export default function Page() {
  // useSearchParams (used for pre-filled request links) needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <SendMoneyFlow variant="person" />
    </Suspense>
  );
}
