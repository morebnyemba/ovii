import { redirect } from 'next/navigation';

/** The old single-page merchant dashboard now lives at /merchants. */
export default function LegacyMerchantPage() {
  redirect('/merchants');
}
