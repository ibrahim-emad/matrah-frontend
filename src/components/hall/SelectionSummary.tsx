'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { pick } from '@/lib/catalog';
import { lineAmount, totals } from '@/lib/pricing';
import { hallWithEdits, useVenueConfig } from '@/lib/venue-config';

/**
 * What the customer priced on the hall page, as the hall will receive it.
 * `invoice` shows the hall's confirmed version instead, once it exists.
 */
export function SelectionSummary({
  hallId,
  source = 'request',
}: {
  hallId: string;
  source?: 'request' | 'invoice';
}) {
  const t = useTranslations('Hall');
  const v = useTranslations('Venue');
  const format = useFormatter();
  const locale = useLocale();
  const config = useVenueConfig();
  const draft = config.invoices['MTR-2031'];
  const hall = hallWithEdits(config, hallId);
  if (!draft || !hall || draft.hallId !== hallId) {
    return (
      <div className="mt-4 rounded-md border border-dashed border-line bg-ivory p-4 text-sm text-muted">
        {t('no_selection')}{' '}
        <Link href={`/venue/${hallId}#packages`} className="font-semibold text-navy underline">
          {t('build_price_cta')}
        </Link>
      </div>
    );
  }

  const sums = totals(draft.lines, draft.offerPercent, draft.rates, draft.manualDiscount);

  return (
    <div className="mt-4 rounded-md border border-line bg-ivory p-4">
      <div className="flex items-center justify-between gap-3">
        <strong className="text-navy">
          {source === 'invoice' ? t('venue_invoice') : t('your_selection')}
        </strong>
        {source === 'request' && (
          <Link href={`/venue/${hallId}#packages`} className="text-xs font-semibold text-navy-3 underline">
            {t('change_selection')}
          </Link>
        )}
      </div>
      <ul className="mt-2 divide-y divide-line text-sm">
        {draft.lines.map((line) => (
          <li key={line.key} className="flex justify-between gap-3 py-1.5">
            <span>
              {pick(line.label, locale)}
              {line.qty > 1 && <span className="text-xs text-soft"> · {t('qty_x', { qty: line.qty, price: format.number(line.unitPrice) })}</span>}
            </span>
            <span className="tabular-nums">{format.number(lineAmount(line))}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex justify-between border-t border-line pt-2 text-sm font-bold text-navy">
        <span>
          {t('line_total')}
          {draft.offerPercent > 0 && (
            <span className="ms-2 text-xs font-semibold text-status-green">
              {t('offer_off', { percent: draft.offerPercent })}
            </span>
          )}
        </span>
        <span>{v('price', { value: format.number(sums.total) })}</span>
      </div>
      <p className="mt-1 text-xs text-soft">
        {t('line_deposit', { rate: draft.rates.deposit })}: {format.number(sums.deposit)} ·{' '}
        {t(`slot_${draft.slot}`)} · {t('guests_count', { count: draft.guests })}
      </p>
    </div>
  );
}
