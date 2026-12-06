'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import {
  DEFAULT_RATES,
  FACILITY_NAME,
  SLOTS,
  SLOT_TIME,
  pick,
  type FacilityId,
} from '@/lib/catalog';
import {
  bestOffer,
  buildLines,
  includedFacilities,
  lineAmount,
  totals,
  type Selection,
} from '@/lib/pricing';
import { hallWithEdits, useVenueConfig } from '@/lib/venue-config';
import { OfferBadge } from './OfferBadge';

const CHIP =
  'rounded-full border border-line px-3.5 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-surface aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-paper';

/**
 * Customer price builder: a package, or facilities picked one by one, with the
 * hall's own prices and any live offer applied. The total is what the hall
 * receives as a request; the hall can still adjust it when confirming.
 */
export function EventBuilder({ hallId }: { hallId: string }) {
  const t = useTranslations('Hall');
  const v = useTranslations('Venue');
  const format = useFormatter();
  const locale = useLocale();
  const router = useRouter();
  const config = useVenueConfig();
  const hall = hallWithEdits(config, hallId);
  if (!hall) return null;

  // The stored selection belongs to whichever hall the customer last priced.
  const selection: Selection =
    config.selection.hallId === hallId
      ? config.selection
      : { ...config.selection, hallId, facilities: [], services: [] };
  const set = (patch: Partial<Selection>) =>
    config.setSelection({ ...selection, ...patch, hallId });

  const offer = bestOffer(config.offers, hallId, selection.date);
  const lines = buildLines(hall, selection);
  const sums = totals(lines, offer?.percent ?? 0);
  const included = new Set(includedFacilities(hall, selection));
  const money = (value: number) => v('price', { value: format.number(value) });

  const toggleFacility = (id: FacilityId) =>
    set({
      facilities: selection.facilities.includes(id)
        ? selection.facilities.filter((entry) => entry !== id)
        : [...selection.facilities, id],
    });
  const toggleService = (id: string) =>
    set({
      services: selection.services.includes(id)
        ? selection.services.filter((entry) => entry !== id)
        : [...selection.services, id],
    });

  const unitLabel = (unit: string) => t(`per_${unit}`);

  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-[1.4fr_1fr] lg:items-start">
      <div className="grid gap-5">
        <div className="flex flex-wrap items-end gap-4">
          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-muted">{t('slot_label')}</legend>
            <div className="flex flex-wrap gap-2">
              {SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={selection.slot === slot}
                  onClick={() => set({ slot })}
                  className={CHIP}
                >
                  {t(`slot_${slot}`)} <span className="text-xs opacity-75">· <bdi dir="ltr">{SLOT_TIME[slot]}</bdi></span>
                </button>
              ))}
            </div>
          </fieldset>
          <label className="text-xs font-semibold text-muted">
            {t('guests_label')}
            <input
              id="builder-guests"
              type="number"
              min={hall.capacityMin > 50 ? 50 : 1}
              max={hall.capacityMax}
              value={selection.guests}
              onChange={(event) =>
                set({ guests: Math.min(hall.capacityMax, Math.max(1, Number(event.target.value) || 1)) })
              }
              className="mt-1 block w-28 rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label={t('builder_heading')}>
          <button type="button" aria-pressed={selection.mode === 'package'} onClick={() => set({ mode: 'package', facilities: [] })} className={CHIP}>
            {t('mode_package')}
          </button>
          <button type="button" aria-pressed={selection.mode === 'custom'} onClick={() => set({ mode: 'custom', facilities: [] })} className={CHIP}>
            {t('mode_custom')}
          </button>
        </div>

        {selection.mode === 'package' && (
          <div className="grid gap-3 sm:grid-cols-3">
            {hall.packages.map((entry) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={selection.packageId === entry.id}
                onClick={() => set({ packageId: entry.id })}
                className="rounded-md border border-line bg-paper p-4 text-start shadow-card transition-colors hover:border-navy-3 aria-pressed:border-navy aria-pressed:ring-2 aria-pressed:ring-navy/20"
              >
                <strong className="block text-navy">{pick(entry.name, locale)}</strong>
                <span className="mt-1 block font-semibold text-navy">{money(entry.price)}</span>
                <span className="mt-2 block text-xs text-muted">
                  {entry.includes.length === 0
                    ? t('package_hall_only_note')
                    : entry.includes.map((id) => pick(FACILITY_NAME[id], locale)).join(' · ')}
                </span>
              </button>
            ))}
          </div>
        )}

        <div>
          <h3 className="font-bold text-navy">
            {selection.mode === 'package' ? t('addons_heading') : t('facilities_heading')}
          </h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {hall.facilities.map((facility) => {
              const isIncluded = included.has(facility.id);
              const picked = selection.facilities.includes(facility.id);
              const disabled = !facility.available || isIncluded;
              return (
                <li key={facility.id}>
                  <label
                    className={`flex items-start gap-3 rounded-md border px-3 py-2.5 text-sm ${
                      disabled ? 'border-line bg-surface/60 text-soft' : picked ? 'border-navy bg-paper' : 'border-line bg-paper'
                    }`}
                  >
                    <input
                      type="checkbox"
                      id={`fac-${facility.id}`}
                      className="mt-0.5 accent-navy"
                      disabled={disabled}
                      checked={isIncluded || picked}
                      onChange={() => toggleFacility(facility.id)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={`block font-medium ${disabled ? '' : 'text-navy'}`}>
                        {pick(FACILITY_NAME[facility.id], locale)}
                      </span>
                      <span className="text-xs">
                        {!facility.available
                          ? t('not_available')
                          : isIncluded
                            ? t('included_free')
                            : `${money(facility.price)} ${unitLabel(facility.unit)}`}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {selection.facilities.includes('extra-hour') && (
            <label className="mt-3 inline-flex items-center gap-2 text-sm text-muted">
              {t('extra_hours')}
              <input
                id="builder-hours"
                type="number"
                min={1}
                max={4}
                value={selection.extraHours}
                onChange={(event) => set({ extraHours: Math.min(4, Math.max(1, Number(event.target.value) || 1)) })}
                className="w-16 rounded-md border border-line bg-paper px-2 py-1 text-sm text-ink"
              />
            </label>
          )}
        </div>

        {hall.services.length > 0 && (
          <div>
            <h3 className="font-bold text-navy">{t('services_heading')}</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {hall.services.map((service) => (
                <li key={service.id}>
                  <label className="flex items-start gap-3 rounded-md border border-line bg-paper px-3 py-2.5 text-sm">
                    <input
                      type="checkbox"
                      id={`svc-${service.id}`}
                      className="mt-0.5"
                      checked={selection.services.includes(service.id)}
                      onChange={() => toggleService(service.id)}
                    />
                    <span>
                      <span className="block font-medium text-navy">{pick(service.name, locale)}</span>
                      <span className="text-xs text-muted">
                        {money(service.price)} {unitLabel(service.unit)}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <aside className="rounded-md border border-line bg-paper p-5 shadow-card lg:sticky lg:top-20">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-bold text-navy">{t('summary_heading')}</h3>
          {offer && <OfferBadge offer={offer} />}
        </div>
        <ul className="mt-3 divide-y divide-line text-sm">
          {lines.map((line) => (
            <li key={line.key} className="flex justify-between gap-3 py-2">
              <span className="min-w-0">
                {pick(line.label, locale)}
                {line.qty > 1 && (
                  <span className="block text-xs text-soft">
                    {t('qty_x', { qty: line.qty, price: format.number(line.unitPrice) })}
                  </span>
                )}
              </span>
              <span className="shrink-0 tabular-nums">{format.number(lineAmount(line))}</span>
            </li>
          ))}
          {included.size > 0 && (
            <li className="py-2 text-xs text-soft">
              {t('includes')}: {[...included].map((id) => pick(FACILITY_NAME[id], locale)).join(' · ')}
            </li>
          )}
        </ul>
        <dl className="mt-2 grid gap-1.5 border-t border-line pt-3 text-sm tabular-nums">
          <Row label={t('line_subtotal')} value={format.number(sums.subtotal)} />
          {offer && (
            <Row
              label={t('line_offer', { title: pick(offer.title, locale), percent: offer.percent })}
              value={`−${format.number(sums.discount)}`}
              tone="text-status-green"
            />
          )}
          <Row label={t('line_service', { rate: DEFAULT_RATES.serviceCharge })} value={format.number(sums.service)} />
          <Row label={t('line_vat', { rate: DEFAULT_RATES.vat })} value={format.number(sums.vat)} />
          <div className="mt-1 flex justify-between border-t border-line pt-2 text-base font-bold text-navy">
            <dt>{t('line_total')}</dt>
            <dd>{money(sums.total)}</dd>
          </div>
          <Row label={t('line_deposit', { rate: DEFAULT_RATES.deposit })} value={format.number(sums.deposit)} />
          <Row label={t('line_balance')} value={format.number(sums.balance)} />
        </dl>
        <button
          type="button"
          onClick={() => {
            config.sendSelection(offer?.percent ?? 0);
            router.push(`/pilot/request/${hallId}`);
          }}
          className="mt-4 w-full rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-navy-2"
        >
          {t('request_cta')}
        </button>
        <p className="mt-2 text-xs text-soft">{t('price_note')}</p>
      </aside>
    </div>
  );
}

function Row({ label, value, tone = 'text-muted' }: { label: string; value: string; tone?: string }) {
  return (
    <div className={`flex justify-between gap-3 ${tone}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
