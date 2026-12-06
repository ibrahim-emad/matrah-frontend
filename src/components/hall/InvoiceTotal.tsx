'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { totals } from '@/lib/pricing';
import { useVenueConfig } from '@/lib/venue-config';

/**
 * One number from a booking's current invoice, so the confirmation, venue,
 * commission and admin screens all agree with what the hall confirmed.
 */
export function InvoiceTotal({
  bookingRef = 'MTR-2031',
  part = 'total',
  currency = true,
}: {
  bookingRef?: string;
  part?: 'total' | 'deposit' | 'balance';
  currency?: boolean;
}) {
  const v = useTranslations('Venue');
  const format = useFormatter();
  const { invoices } = useVenueConfig();
  const draft = invoices[bookingRef];
  if (!draft) return null;
  const sums = totals(draft.lines, draft.offerPercent, draft.rates, draft.manualDiscount);
  const value = sums[part];
  return <>{currency ? v('price', { value: format.number(value) }) : format.number(value)}</>;
}
