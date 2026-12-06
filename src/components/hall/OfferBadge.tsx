'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { hoursLeft, type Offer } from '@/lib/catalog';

/** Shows a live offer: a countdown for flash offers, an end date otherwise. */
export function OfferBadge({ offer }: { offer: Offer }) {
  const t = useTranslations('Hall');
  const format = useFormatter();

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-burgundy px-2.5 py-1 text-xs font-semibold text-paper">
      <span aria-hidden>%</span>
      {offer.kind === 'flash'
        ? t('offer_badge_flash', { percent: offer.percent, hours: hoursLeft(offer) })
        : t('offer_badge_period', {
            percent: offer.percent,
            date: format.dateTime(new Date(offer.endsAt), { day: 'numeric', month: 'short' }),
          })}
    </span>
  );
}
