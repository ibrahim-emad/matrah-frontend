'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import {
  DEMO_NOW,
  FACILITY_IDS,
  FACILITY_NAME,
  OPERATORS,
  OPERATOR_TYPES,
  UNITS,
  getHall,
  hoursLeft,
  offerStatus,
  photoUrl,
  pick,
  type FacilityId,
  type OfferKind,
  type OperatorType,
  type Unit,
} from '@/lib/catalog';
import { lineAmount, split, totals, type Line, type Rates } from '@/lib/pricing';
import { hallWithEdits, useVenueConfig, type InvoiceDraft } from '@/lib/venue-config';

function DashHead({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-navy">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

const INPUT =
  'w-full rounded-md border border-line bg-paper px-2.5 py-1.5 text-sm text-ink outline-none focus:border-navy-3 disabled:bg-surface disabled:text-soft';
const CARD = 'rounded-md border border-line bg-paper p-4 shadow-card';
const PILL = 'rounded-full px-2.5 py-1 text-xs font-semibold';

/* ------------------------------------------------------------------ */
/* Hall settings: categories → operators → halls → items and prices    */
/* ------------------------------------------------------------------ */

export function VenueSetup() {
  const t = useTranslations('Hall');
  const v = useTranslations('Venue');
  const format = useFormatter();
  const locale = useLocale();
  const config = useVenueConfig();
  const [type, setType] = useState<OperatorType>('club');
  const operators = OPERATORS.filter((operator) => operator.type === type);
  const [hallId, setHallId] = useState('royal-garden');
  const visibleHallIds = operators.flatMap((operator) => operator.hallIds);
  const activeId = visibleHallIds.includes(hallId) ? hallId : visibleHallIds[0]!;
  const hall = hallWithEdits(config, activeId)!;
  const money = (value: number) => v('price', { value: format.number(value) });

  return (
    <>
      <DashHead title={t('setup_title')} subtitle={t('setup_sub')} />

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label={t('setup_title')}>
        {OPERATOR_TYPES.map((entry) => {
          const count = OPERATORS.filter((operator) => operator.type === entry).reduce(
            (sum, operator) => sum + operator.hallIds.length,
            0,
          );
          return (
            <button
              key={entry}
              type="button"
              role="tab"
              aria-selected={type === entry}
              onClick={() => setType(entry)}
              className="rounded-md border border-line bg-paper px-4 py-2.5 text-start text-sm transition-colors hover:bg-surface aria-selected:border-navy aria-selected:bg-navy aria-selected:text-paper"
            >
              <strong className="block">{t(`category_${entry}`)}</strong>
              <span className="text-xs opacity-80">{t('category_count', { count })}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-4">
        {operators.map((operator) => (
          <div key={operator.id} className={CARD}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <strong className="text-navy">{pick(operator.name, locale)}</strong>
              <span className="text-xs text-muted">{pick(operator.area, locale)}</span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {operator.hallIds.map((id) => {
                const entry = hallWithEdits(config, id)!;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={activeId === id}
                    onClick={() => setHallId(id)}
                    className="flex items-center gap-3 rounded-md border border-line bg-ivory p-2 text-start transition-colors hover:border-navy-3 aria-pressed:border-navy aria-pressed:ring-2 aria-pressed:ring-navy/20"
                  >
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-xs">
                      <Image src={photoUrl(entry.photos[0]!)} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                    <span className="min-w-0">
                      <strong className="block text-sm text-navy">{entry.name}</strong>
                      <span className="text-xs text-muted">
                        {t(`setting_${entry.setting}`)} · {entry.capacityMin}–{entry.capacityMax}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-navy">{hall.name}</h2>
          <p className="text-xs text-soft">{t('saved_note')}</p>
        </div>
        <Link
          href={`/venue/${hall.id}`}
          className="rounded-md border border-line bg-paper px-3.5 py-2 text-sm font-semibold text-navy hover:bg-surface"
        >
          {t('preview_open')} ↗
        </Link>
      </div>

      <div className={`mt-3 ${CARD}`}>
        <label className="grid max-w-xs gap-1 text-xs font-semibold text-muted" htmlFor="rental">
          {t('rental_label')}
          <input
            id="rental"
            type="number"
            step={1000}
            value={hall.rental}
            onChange={(event) => config.setRental(hall.id, Number(event.target.value) || 0)}
            className={INPUT}
          />
          <span className="font-normal text-soft">{t('day_note')}</span>
        </label>
      </div>

      <div className={`mt-4 overflow-x-auto ${CARD} p-0`}>
        <table className="w-full min-w-2xl text-sm">
          <caption className="px-4 pt-4 text-start font-bold text-navy">{t('facilities_heading')}</caption>
          <thead className="text-xs text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2 text-start font-semibold">{t('col_facility')}</th>
              <th className="px-2 py-2 text-start font-semibold">{t('col_available')}</th>
              <th className="px-2 py-2 text-start font-semibold">{t('col_included')}</th>
              <th className="px-2 py-2 text-start font-semibold">{t('col_price')}</th>
              <th className="px-4 py-2 text-start font-semibold">{t('col_unit')}</th>
            </tr>
          </thead>
          <tbody>
            {hall.facilities.map((facility) => (
              <tr key={facility.id} className={`border-b border-line last:border-0 ${facility.available ? '' : 'bg-surface/50 text-soft'}`}>
                <td className="px-4 py-2 font-medium">{pick(FACILITY_NAME[facility.id], locale)}</td>
                <td className="px-2 py-2">
                  <input
                    type="checkbox"
                    id={`av-${facility.id}`}
                    aria-label={`${t('col_available')}: ${pick(FACILITY_NAME[facility.id], locale)}`}
                    checked={facility.available}
                    onChange={(event) => config.setFacility(hall.id, facility.id, { available: event.target.checked })}
                    className="size-4 accent-navy"
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="checkbox"
                    id={`inc-${facility.id}`}
                    aria-label={`${t('col_included')}: ${pick(FACILITY_NAME[facility.id], locale)}`}
                    disabled={!facility.available}
                    checked={facility.included}
                    onChange={(event) => config.setFacility(hall.id, facility.id, { included: event.target.checked })}
                    className="size-4 accent-navy"
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="number"
                    id={`price-${facility.id}`}
                    aria-label={`${t('col_price')}: ${pick(FACILITY_NAME[facility.id], locale)}`}
                    disabled={!facility.available || facility.included}
                    value={facility.included ? 0 : facility.price}
                    step={facility.unit === 'guest' ? 10 : 500}
                    onChange={(event) => config.setFacility(hall.id, facility.id, { price: Number(event.target.value) || 0 })}
                    className={`${INPUT} w-28`}
                  />
                </td>
                <td className="px-4 py-2">
                  <select
                    id={`unit-${facility.id}`}
                    aria-label={`${t('col_unit')}: ${pick(FACILITY_NAME[facility.id], locale)}`}
                    disabled={!facility.available || facility.included}
                    value={facility.unit}
                    onChange={(event) => config.setFacility(hall.id, facility.id, { unit: event.target.value as Unit })}
                    className={`${INPUT} w-32`}
                  >
                    {UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {t(`unit_${unit}`)}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mt-6 font-bold text-navy">{t('packages_title')}</h3>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        {hall.packages.map((entry) => (
          <div key={entry.id} className={CARD}>
            <strong className="text-navy">{pick(entry.name, locale)}</strong>
            <label className="mt-2 grid gap-1 text-xs font-semibold text-muted">
              {t('package_price')}
              <input
                type="number"
                id={`pkg-${entry.id}`}
                step={1000}
                value={entry.price}
                onChange={(event) => config.setPackage(hall.id, entry.id, { price: Number(event.target.value) || 0 })}
                className={INPUT}
              />
            </label>
            <fieldset className="mt-3">
              <legend className="text-xs font-semibold text-muted">{t('package_includes')}</legend>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {FACILITY_IDS.filter((id) => {
                  const facility = hall.facilities.find((item) => item.id === id);
                  return facility?.available && !facility.included;
                }).map((id: FacilityId) => {
                  const on = entry.includes.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        config.setPackage(hall.id, entry.id, {
                          includes: on ? entry.includes.filter((item) => item !== id) : [...entry.includes, id],
                        })
                      }
                      className="rounded-full border border-line px-2.5 py-1 text-xs text-muted aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-paper"
                    >
                      {pick(FACILITY_NAME[id], locale)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>
        ))}
      </div>

      <ServicesEditor hallId={hall.id} />

      <p className="mt-6 text-sm text-muted">
        {t('preview_hint', { price: money(hall.packages[1]?.price ?? hall.rental) })}
      </p>
    </>
  );
}

function ServicesEditor({ hallId }: { hallId: string }) {
  const t = useTranslations('Hall');
  const v = useTranslations('Venue');
  const format = useFormatter();
  const locale = useLocale();
  const config = useVenueConfig();
  const hall = hallWithEdits(config, hallId)!;
  const [en, setEn] = useState('');
  const [ar, setAr] = useState('');
  const [price, setPrice] = useState(5000);
  const [unit, setUnit] = useState<Unit>('event');

  return (
    <div className={`mt-6 ${CARD}`}>
      <h3 className="font-bold text-navy">{t('services_title')}</h3>
      <p className="mt-1 text-sm text-muted">{t('services_sub')}</p>
      {hall.services.length === 0 ? (
        <p className="mt-3 text-sm text-soft">{t('no_services')}</p>
      ) : (
        <ul className="mt-3 grid gap-2">
          {hall.services.map((service) => (
            <li key={service.id} className="flex items-center justify-between gap-3 rounded-md border border-line bg-ivory px-3 py-2 text-sm">
              <span>
                <strong className="text-navy">{pick(service.name, locale)}</strong>{' '}
                <span className="text-muted">
                  · {v('price', { value: format.number(service.price) })} {t(`per_${service.unit}`)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => config.removeService(hallId, service.id)}
                className="text-xs font-semibold text-status-red hover:underline"
              >
                {t('remove')}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_8rem_8rem_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          if (!en.trim() && !ar.trim()) return;
          config.addService(hallId, {
            id: `svc-${Date.now()}`,
            name: { en: en.trim() || ar.trim(), ar: ar.trim() || en.trim() },
            price,
            unit,
          });
          setEn('');
          setAr('');
        }}
      >
        <label className="grid gap-1 text-xs font-semibold text-muted">
          {t('service_name_en')}
          <input id="svc-en" value={en} onChange={(event) => setEn(event.target.value)} placeholder="Horse carriage" className={INPUT} />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-muted">
          {t('service_name_ar')}
          <input id="svc-ar" dir="rtl" value={ar} onChange={(event) => setAr(event.target.value)} placeholder="دخلة بالحنطور" className={INPUT} />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-muted">
          {t('service_price')}
          <input id="svc-price" type="number" step={500} value={price} onChange={(event) => setPrice(Number(event.target.value) || 0)} className={INPUT} />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-muted">
          {t('col_unit')}
          <select id="svc-unit" value={unit} onChange={(event) => setUnit(event.target.value as Unit)} className={INPUT}>
            {UNITS.map((entry) => (
              <option key={entry} value={entry}>
                {t(`unit_${entry}`)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-md bg-navy px-4 py-2 text-sm font-semibold text-paper hover:bg-navy-2">
          {t('add_service')}
        </button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Offers: flash and fixed-period discounts                             */
/* ------------------------------------------------------------------ */

const STATUS_TONE = {
  active: 'bg-status-green-bg text-status-green',
  scheduled: 'bg-status-blue-bg text-status-blue',
  ended: 'bg-surface text-muted',
  paused: 'bg-status-orange-bg text-status-orange',
} as const;

export function VenueOffers() {
  const t = useTranslations('Hall');
  const format = useFormatter();
  const locale = useLocale();
  const config = useVenueConfig();
  const [kind, setKind] = useState<OfferKind>('flash');
  const [hallId, setHallId] = useState('royal-garden');
  const [percent, setPercent] = useState(10);
  const [hours, setHours] = useState(24);
  const [start, setStart] = useState('2027-10-01');
  const [end, setEnd] = useState('2027-10-31');
  const [title, setTitle] = useState('');

  const day = (iso: string) =>
    format.dateTime(new Date(iso), { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <>
      <DashHead title={t('offers_title')} subtitle={t('offers_sub')} />

      <form
        className={`mt-5 ${CARD}`}
        onSubmit={(event) => {
          event.preventDefault();
          const now = new Date(DEMO_NOW);
          const startsAt = kind === 'flash' ? DEMO_NOW : `${start}T00:00:00`;
          const endsAt =
            kind === 'flash'
              ? new Date(now.getTime() + hours * 3_600_000).toISOString().slice(0, 19)
              : `${end}T23:59:00`;
          const label = title.trim() || (kind === 'flash' ? t('offer_kind_flash') : t('offer_kind_period'));
          config.addOffer({
            id: `offer-${Date.now()}`,
            kind,
            hallId,
            title: { en: label, ar: label },
            percent,
            startsAt,
            endsAt,
            ...(kind === 'period' ? { eventFrom: start, eventTo: end } : {}),
          });
          setTitle('');
        }}
      >
        <h2 className="font-bold text-navy">{t('new_offer')}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(['flash', 'period'] as const).map((entry) => (
            <button
              key={entry}
              type="button"
              aria-pressed={kind === entry}
              onClick={() => setKind(entry)}
              className="rounded-md border border-line px-3.5 py-2 text-start text-sm aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-paper"
            >
              <strong className="block">{t(`offer_kind_${entry}`)}</strong>
              <span className="text-xs opacity-80">{t(`${entry}_hint`)}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1 text-xs font-semibold text-muted">
            {t('field_hall')}
            <select id="offer-hall" value={hallId} onChange={(event) => setHallId(event.target.value)} className={INPUT}>
              {OPERATORS.flatMap((operator) => operator.hallIds).map((id) => (
                <option key={id} value={id}>
                  {getHall(id)?.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-muted">
            {t('field_percent')}
            <input id="offer-percent" type="number" min={1} max={60} value={percent} onChange={(event) => setPercent(Math.min(60, Math.max(1, Number(event.target.value) || 1)))} className={INPUT} />
          </label>
          {kind === 'flash' ? (
            <label className="grid gap-1 text-xs font-semibold text-muted">
              {t('field_hours')}
              <input id="offer-hours" type="number" min={1} max={168} value={hours} onChange={(event) => setHours(Math.min(168, Math.max(1, Number(event.target.value) || 1)))} className={INPUT} />
            </label>
          ) : (
            <>
              <label className="grid gap-1 text-xs font-semibold text-muted">
                {t('field_start')}
                <input id="offer-start" type="date" value={start} onChange={(event) => setStart(event.target.value)} className={INPUT} />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-muted">
                {t('field_end')}
                <input id="offer-end" type="date" value={end} min={start} onChange={(event) => setEnd(event.target.value)} className={INPUT} />
              </label>
            </>
          )}
          <label className="grid gap-1 text-xs font-semibold text-muted">
            {t('field_title')}
            <input id="offer-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t('field_title_hint')} className={INPUT} />
          </label>
        </div>
        <button type="submit" className="mt-4 rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-paper hover:bg-navy-2">
          {t('create_offer')}
        </button>
        <p className="mt-2 text-xs text-soft">{t('offers_customer_note')}</p>
      </form>

      <ul className="mt-5 grid gap-3">
        {config.offers.map((offer) => {
          const status = offerStatus(offer);
          return (
            <li key={offer.id} className={`${CARD} flex flex-wrap items-center justify-between gap-3`}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`${PILL} ${STATUS_TONE[status]}`}>{t(`status_${status}`)}</span>
                  <span className={`${PILL} bg-surface text-muted`}>{t(`offer_kind_${offer.kind}`)}</span>
                  <strong className="text-navy">
                    {pick(offer.title, locale)} · {t('offer_off', { percent: offer.percent })}
                  </strong>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {getHall(offer.hallId)?.name} ·{' '}
                  {offer.kind === 'flash' && status === 'active'
                    ? t('hours_left', { hours: hoursLeft(offer) })
                    : t('runs', { start: day(offer.startsAt), end: day(offer.endsAt) })}
                  {offer.eventFrom && offer.eventTo
                    ? ` · ${t('events_in', { from: day(offer.eventFrom), to: day(offer.eventTo) })}`
                    : ` · ${t('any_event_date')}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => config.toggleOffer(offer.id)} className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface">
                  {offer.paused ? t('resume') : t('pause')}
                </button>
                <button type="button" onClick={() => config.removeOffer(offer.id)} className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-status-red hover:bg-status-red-bg">
                  {t('delete')}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Final invoice: confirm, edit lines, and the money split table        */
/* ------------------------------------------------------------------ */

export function VenueInvoice() {
  const t = useTranslations('Hall');
  const v = useTranslations('Venue');
  const format = useFormatter();
  const locale = useLocale();
  const config = useVenueConfig();
  const refs = Object.keys(config.invoices);
  const [ref, setRef] = useState(refs[0] ?? 'MTR-2031');
  const draft = config.invoices[ref];
  const [addId, setAddId] = useState<FacilityId>('photography');
  if (!draft) return null;

  const hall = hallWithEdits(config, draft.hallId)!;
  const locked = draft.finalized;
  const sums = totals(draft.lines, draft.offerPercent, draft.rates, draft.manualDiscount);
  const parts = split(draft.lines, sums, draft.rates);
  const money = (value: number) => v('price', { value: format.number(value) });
  const edit = (patch: (current: InvoiceDraft) => InvoiceDraft) => config.updateInvoice(ref, patch);
  const setLine = (key: string, patch: Partial<Line>) =>
    edit((current) => ({
      ...current,
      lines: current.lines.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    }));
  const setRate = (key: keyof Rates, value: number) =>
    edit((current) => ({ ...current, rates: { ...current.rates, [key]: value } }));

  const addable = hall.facilities.filter(
    (facility) =>
      facility.available &&
      !facility.included &&
      !draft.lines.some((line) => line.key === `facility-${facility.id}`),
  );

  return (
    <>
      <DashHead
        title={t('invoice_title')}
        subtitle={t('invoice_sub')}
        action={
          <label className="grid gap-1 text-xs font-semibold text-muted">
            {t('booking_select')}
            <select id="invoice-ref" value={ref} onChange={(event) => setRef(event.target.value)} className={INPUT}>
              {refs.map((entry) => (
                <option key={entry} value={entry}>
                  {entry} · {config.invoices[entry]!.customer}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <div className={`mt-5 ${CARD} flex flex-wrap items-center justify-between gap-3`}>
        <div className="text-sm">
          <strong className="block text-navy">
            {draft.customer} · {hall.name}
          </strong>
          <span className="text-muted">
            {format.dateTime(new Date(draft.date), { day: 'numeric', month: 'long', year: 'numeric' })} ·{' '}
            {t(`slot_${draft.slot}`)} · {t('guests_count', { count: draft.guests })}
          </span>
          <span className="block text-xs text-soft">{t('from_customer')}</span>
        </div>
        <span className={`${PILL} ${locked ? 'bg-status-green-bg text-status-green' : 'bg-status-orange-bg text-status-orange'}`}>
          {locked ? t('finalized') : t('draft_status')}
        </span>
      </div>

      <div className={`mt-4 overflow-x-auto ${CARD} p-0`}>
        <table className="w-full min-w-2xl text-sm">
          <caption className="px-4 pt-4 text-start font-bold text-navy">{t('invoice_lines')}</caption>
          <thead className="text-xs text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2 text-start font-semibold">{t('col_item')}</th>
              <th className="px-2 py-2 text-start font-semibold">{t('col_qty')}</th>
              <th className="px-2 py-2 text-start font-semibold">{t('col_unit_price')}</th>
              <th className="px-2 py-2 text-end font-semibold">{t('col_amount')}</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {draft.lines.map((line) => (
              <tr key={line.key} className="border-b border-line">
                <td className="px-4 py-2">
                  {line.kind === 'custom' ? (
                    <input
                      id={`label-${line.key}`}
                      aria-label={t('col_item')}
                      disabled={locked}
                      value={pick(line.label, locale)}
                      onChange={(event) => setLine(line.key, { label: { en: event.target.value, ar: event.target.value } })}
                      className={INPUT}
                    />
                  ) : (
                    <span className="font-medium text-navy">{pick(line.label, locale)}</span>
                  )}
                  <span className="block text-xs text-soft">{t(`per_${line.unit}`)}</span>
                </td>
                <td className="px-2 py-2">
                  <input
                    id={`qty-${line.key}`}
                    aria-label={`${t('col_qty')}: ${pick(line.label, locale)}`}
                    type="number"
                    min={0}
                    disabled={locked}
                    value={line.qty}
                    onChange={(event) => setLine(line.key, { qty: Math.max(0, Number(event.target.value) || 0) })}
                    className={`${INPUT} w-20`}
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    id={`unit-price-${line.key}`}
                    aria-label={`${t('col_unit_price')}: ${pick(line.label, locale)}`}
                    type="number"
                    step={line.unit === 'guest' ? 10 : 500}
                    disabled={locked}
                    value={line.unitPrice}
                    onChange={(event) => setLine(line.key, { unitPrice: Math.max(0, Number(event.target.value) || 0) })}
                    className={`${INPUT} w-28`}
                  />
                </td>
                <td className="px-2 py-2 text-end tabular-nums">{format.number(lineAmount(line))}</td>
                <td className="px-4 py-2 text-end">
                  {!locked && (
                    <button
                      type="button"
                      onClick={() => edit((current) => ({ ...current, lines: current.lines.filter((entry) => entry.key !== line.key) }))}
                      className="text-xs font-semibold text-status-red hover:underline"
                    >
                      {t('remove')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!locked && (
          <div className="flex flex-wrap items-end gap-2 border-t border-line px-4 py-3">
            {addable.length > 0 && (
              <>
                <label className="grid gap-1 text-xs font-semibold text-muted">
                  {t('add_item')}
                  <select id="invoice-add" value={addable.some((item) => item.id === addId) ? addId : addable[0]!.id} onChange={(event) => setAddId(event.target.value as FacilityId)} className={`${INPUT} w-56`}>
                    {addable.map((facility) => (
                      <option key={facility.id} value={facility.id}>
                        {pick(FACILITY_NAME[facility.id], locale)}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const id = addable.some((item) => item.id === addId) ? addId : addable[0]!.id;
                    const facility = hall.facilities.find((item) => item.id === id)!;
                    edit((current) => ({
                      ...current,
                      lines: [
                        ...current.lines,
                        {
                          key: `facility-${id}`,
                          kind: 'facility',
                          label: FACILITY_NAME[id],
                          qty: facility.unit === 'guest' ? current.guests : 1,
                          unitPrice: facility.price,
                          unit: facility.unit,
                        },
                      ],
                    }));
                  }}
                  className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-navy hover:bg-surface"
                >
                  + {t('add')}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                edit((current) => ({
                  ...current,
                  lines: [
                    ...current.lines,
                    {
                      key: `custom-${Date.now()}`,
                      kind: 'custom',
                      label: { en: t('custom_line_name'), ar: t('custom_line_name') },
                      qty: 1,
                      unitPrice: 1000,
                      unit: 'event',
                    },
                  ],
                }))
              }
              className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-navy hover:bg-surface"
            >
              + {t('add_custom')}
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className={CARD}>
          <h3 className="font-bold text-navy">{t('rates_title')}</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <RateInput id="rate-offer" label={t('offer_applied')} value={draft.offerPercent} disabled={locked} onChange={(value) => edit((current) => ({ ...current, offerPercent: value }))} />
            <RateInput id="rate-manual" label={t('manual_discount')} value={draft.manualDiscount} step={500} max={10_000_000} disabled={locked} onChange={(value) => edit((current) => ({ ...current, manualDiscount: value }))} />
            <RateInput id="rate-service" label={t('rate_service')} value={draft.rates.serviceCharge} disabled={locked} onChange={(value) => setRate('serviceCharge', value)} />
            <RateInput id="rate-vat" label={t('rate_vat')} value={draft.rates.vat} disabled={locked} onChange={(value) => setRate('vat', value)} />
            <RateInput id="rate-commission" label={t('rate_commission')} value={draft.rates.commission} step={0.5} disabled={locked} onChange={(value) => setRate('commission', value)} />
            <RateInput id="rate-provider" label={t('rate_provider')} value={draft.rates.provider} step={0.5} disabled={locked} onChange={(value) => setRate('provider', value)} />
            <RateInput id="rate-deposit" label={t('rate_deposit')} value={draft.rates.deposit} disabled={locked} onChange={(value) => setRate('deposit', value)} />
          </div>
        </div>

        <div className={CARD}>
          <h3 className="font-bold text-navy">{t('customer_invoice')}</h3>
          <dl className="mt-3 grid gap-1.5 text-sm tabular-nums">
            <SumRow label={t('line_subtotal')} value={format.number(sums.subtotal)} />
            {sums.discount > 0 && <SumRow label={t('offer_discount', { percent: draft.offerPercent })} value={`−${format.number(sums.discount)}`} />}
            {sums.manualDiscount > 0 && <SumRow label={t('manual_discount')} value={`−${format.number(sums.manualDiscount)}`} />}
            <SumRow label={t('line_service', { rate: draft.rates.serviceCharge })} value={format.number(sums.service)} />
            <SumRow label={t('line_vat', { rate: draft.rates.vat })} value={format.number(sums.vat)} />
            <div className="mt-1 flex justify-between border-t border-line pt-2 text-base font-bold text-navy">
              <dt>{t('line_total')}</dt>
              <dd>{money(sums.total)}</dd>
            </div>
            <SumRow label={t('line_deposit', { rate: draft.rates.deposit })} value={format.number(sums.deposit)} />
          </dl>
          <button
            type="button"
            onClick={() => edit((current) => ({ ...current, finalized: !current.finalized }))}
            className={`mt-4 w-full rounded-md px-4 py-2.5 text-sm font-semibold ${
              locked ? 'border border-line text-navy hover:bg-surface' : 'bg-navy text-paper hover:bg-navy-2'
            }`}
          >
            {locked ? t('reopen') : t('finalize')}
          </button>
        </div>
      </div>

      <div className={`mt-4 overflow-x-auto ${CARD} p-0`}>
        <table className="w-full min-w-3xl text-sm tabular-nums">
          <caption className="px-4 pt-4 text-start">
            <strong className="block text-navy">{t('split_title')}</strong>
            <span className="text-xs text-muted">{t('split_sub')}</span>
          </caption>
          <thead className="text-xs text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2 text-start font-semibold">{t('col_item')}</th>
              <th className="px-2 py-2 text-end font-semibold">{t('col_base')}</th>
              <th className="px-2 py-2 text-end font-semibold">{t('col_commission')}</th>
              <th className="px-2 py-2 text-end font-semibold">{t('col_provider')}</th>
              <th className="px-4 py-2 text-end font-semibold">{t('col_venue_net')}</th>
            </tr>
          </thead>
          <tbody>
            {parts.rows.map((row) => (
              <tr key={row.key} className="border-b border-line">
                <td className="px-4 py-2">{pick(row.label, locale)}</td>
                <td className="px-2 py-2 text-end">{format.number(row.base)}</td>
                <td className="px-2 py-2 text-end">
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <input
                      id={`line-rate-${row.key}`}
                      aria-label={`${t('rate_commission')}: ${pick(row.label, locale)}`}
                      type="number"
                      step={0.5}
                      min={0}
                      max={30}
                      disabled={locked}
                      value={row.commissionRate}
                      onChange={(event) => setLine(row.key, { commission: Math.max(0, Number(event.target.value) || 0) })}
                      className={`${INPUT} w-16 text-end`}
                    />
                    <span className="text-xs text-soft">%</span>
                    <span className="w-20">{format.number(row.commission)}</span>
                  </span>
                </td>
                <td className="px-2 py-2 text-end">
                  {format.number(row.provider)} <span className="text-xs text-soft">({row.providerRate}%)</span>
                </td>
                <td className="px-4 py-2 text-end font-semibold text-navy">{format.number(row.venueNet)}</td>
              </tr>
            ))}
            <tr className="border-b border-line text-muted">
              <td className="px-4 py-2">{t('service_row')}</td>
              <td className="px-2 py-2 text-end">{format.number(parts.extras.service)}</td>
              <td className="px-2 py-2 text-end">0</td>
              <td className="px-2 py-2 text-end">0</td>
              <td className="px-4 py-2 text-end">{format.number(parts.extras.service)}</td>
            </tr>
            <tr className="border-b border-line text-muted">
              <td className="px-4 py-2">{t('vat_row')}</td>
              <td className="px-2 py-2 text-end">{format.number(parts.extras.vat)}</td>
              <td className="px-2 py-2 text-end">0</td>
              <td className="px-2 py-2 text-end">0</td>
              <td className="px-4 py-2 text-end">—</td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="bg-surface font-bold text-navy">
              <td className="px-4 py-2.5">{t('total_row')}</td>
              <td className="px-2 py-2.5 text-end">{format.number(sums.total)}</td>
              <td className="px-2 py-2.5 text-end">{format.number(parts.sum.commission)}</td>
              <td className="px-2 py-2.5 text-end">{format.number(parts.sum.provider)}</td>
              <td className="px-4 py-2.5 text-end">{format.number(parts.sum.venueNet + parts.extras.service)}</td>
            </tr>
          </tfoot>
        </table>
        <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-3">
          <Figure label={t('hall_receives')} value={money(parts.sum.venueNet + parts.extras.service)} strong />
          <Figure label={t('platform_receives')} value={money(parts.sum.commission)} />
          <Figure label={t('provider_receives')} value={money(parts.sum.provider)} />
        </div>
      </div>
    </>
  );
}

function RateInput({
  id,
  label,
  value,
  onChange,
  disabled,
  step = 1,
  max = 100,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  step?: number;
  max?: number;
}) {
  return (
    <label className="grid gap-1 text-xs font-semibold text-muted" htmlFor={id}>
      {label}
      <input
        id={id}
        type="number"
        min={0}
        max={max}
        step={step}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(Math.min(max, Math.max(0, Number(event.target.value) || 0)))}
        className={INPUT}
      />
    </label>
  );
}

function SumRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-muted">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Figure({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`rounded-md p-3 ${strong ? 'bg-navy text-paper' : 'bg-ivory text-navy'}`}>
      <small className="block text-xs opacity-80">{label}</small>
      <strong className="mt-1 block text-lg">{value}</strong>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Security and offline: Venue OS only                                  */
/* ------------------------------------------------------------------ */

export function VenueSecurityBar() {
  const t = useTranslations('Hall');
  const { offline, pendingSync, setOffline } = useVenueConfig();

  return (
    <div
      className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-sm ${
        offline ? 'border-status-orange bg-status-orange-bg' : 'border-line bg-paper'
      }`}
      role="status"
    >
      <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-semibold text-navy">
          <span aria-hidden>🔒 </span>
          {t('secure_session')}
        </span>
        <span className="text-xs text-muted">{t('secure_detail')}</span>
      </span>
      <span className="flex flex-wrap items-center gap-3">
        <span className={`${PILL} ${offline ? 'bg-status-orange text-paper' : 'bg-status-green-bg text-status-green'}`}>
          ● {offline ? t('offline') : t('online')}
        </span>
        {offline && (
          <span className="text-xs text-status-orange">
            {t('pending_sync', { count: pendingSync })}
          </span>
        )}
        <button
          type="button"
          onClick={() => setOffline(!offline)}
          className="rounded-md border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface"
        >
          {offline ? t('go_online') : t('work_offline')}
        </button>
      </span>
      {offline && <p className="w-full text-xs text-muted">{t('offline_detail')}</p>}
    </div>
  );
}

const AUDIT = [
  ['09:42', 'audit_1'],
  ['09:15', 'audit_2'],
  ['Yesterday', 'audit_3'],
] as const;

export function VenueSecurityCard() {
  const t = useTranslations('Hall');

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <div className={CARD}>
        <h2 className="font-bold text-navy">{t('security_title')}</h2>
        <ul className="mt-3 grid gap-2 text-sm">
          {(['sec_2fa', 'sec_pin', 'sec_device', 'sec_roles', 'sec_audit', 'sec_offline'] as const).map((key) => (
            <li key={key} className="flex gap-2">
              <span aria-hidden className="text-status-green">✓</span>
              {t(key)}
            </li>
          ))}
        </ul>
      </div>
      <div className={CARD}>
        <h2 className="font-bold text-navy">{t('audit_title')}</h2>
        <ul className="mt-3 grid gap-2">
          {AUDIT.map(([time, key]) => (
            <li key={key} className="flex gap-3 rounded-md border border-line bg-ivory px-3 py-2 text-sm">
              <span className="w-20 shrink-0 text-xs text-soft">{time === 'Yesterday' ? t('yesterday') : time}</span>
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
