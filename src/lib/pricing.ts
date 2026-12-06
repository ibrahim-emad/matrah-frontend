/**
 * Pure pricing maths shared by the customer's event builder, the venue's final
 * invoice and the money split table. No React, so it is easy to test.
 */
import {
  DEFAULT_RATES,
  DEMO_NOW,
  FACILITY_NAME,
  SLOT_RENTAL_FACTOR,
  offerStatus,
  type Bi,
  type FacilityId,
  type Hall,
  type Offer,
  type Slot,
  type Unit,
} from './catalog';

export type BuildMode = 'package' | 'custom';

export type Selection = {
  hallId: string;
  date: string;
  slot: Slot;
  guests: number;
  mode: BuildMode;
  packageId: string;
  /** Custom mode: every picked item. Package mode: add-ons beyond the package. */
  facilities: FacilityId[];
  services: string[];
  extraHours: number;
};

export type LineKind = 'rental' | 'package' | 'facility' | 'service' | 'custom';

export type Line = {
  key: string;
  kind: LineKind;
  label: Bi;
  qty: number;
  unitPrice: number;
  unit: Unit;
  /** Per-line commission override, percent. Falls back to the invoice rate. */
  commission?: number;
};

export type Rates = {
  serviceCharge: number;
  vat: number;
  deposit: number;
  commission: number;
  provider: number;
};

export const RENTAL_LABEL: Bi = { en: 'Hall rental', ar: 'إيجار القاعة' };

export function lineAmount(line: Line): number {
  return Math.round(line.qty * line.unitPrice);
}

function qtyFor(unit: Unit, guests: number, extraHours: number): number {
  if (unit === 'guest') return guests;
  if (unit === 'hour') return Math.max(1, extraHours);
  return 1;
}

/** Turns what the customer picked into invoice lines. */
export function buildLines(hall: Hall, selection: Selection): Line[] {
  const factor = SLOT_RENTAL_FACTOR[selection.slot];
  const rentalDiscount = Math.round(hall.rental * (1 - factor));
  const lines: Line[] = [];
  let covered = new Set<FacilityId>();

  if (selection.mode === 'package') {
    const pack =
      hall.packages.find((entry) => entry.id === selection.packageId) ??
      hall.packages[0]!;
    covered = new Set(pack.includes);
    lines.push({
      key: `package-${pack.id}`,
      kind: 'package',
      label: pack.name,
      qty: 1,
      unitPrice: pack.price - rentalDiscount,
      unit: 'event',
    });
  } else {
    lines.push({
      key: 'rental',
      kind: 'rental',
      label: RENTAL_LABEL,
      qty: 1,
      unitPrice: hall.rental - rentalDiscount,
      unit: 'event',
    });
  }

  for (const id of selection.facilities) {
    if (covered.has(id)) continue;
    const facility = hall.facilities.find((entry) => entry.id === id);
    if (!facility || !facility.available || facility.included) continue;
    lines.push({
      key: `facility-${id}`,
      kind: 'facility',
      label: FACILITY_NAME[id],
      qty: qtyFor(facility.unit, selection.guests, selection.extraHours),
      unitPrice: facility.price,
      unit: facility.unit,
    });
  }

  for (const id of selection.services) {
    const service = hall.services.find((entry) => entry.id === id);
    if (!service) continue;
    lines.push({
      key: `service-${id}`,
      kind: 'service',
      label: service.name,
      qty: qtyFor(service.unit, selection.guests, selection.extraHours),
      unitPrice: service.price,
      unit: service.unit,
    });
  }

  return lines;
}

/** Facilities the customer gets at no charge: hall-included plus package items. */
export function includedFacilities(hall: Hall, selection: Selection): FacilityId[] {
  const pack =
    selection.mode === 'package'
      ? hall.packages.find((entry) => entry.id === selection.packageId)
      : undefined;
  const ids = new Set<FacilityId>(pack?.includes ?? []);
  for (const facility of hall.facilities) {
    if (facility.available && facility.included) ids.add(facility.id);
  }
  return [...ids];
}

/** The best live offer for this hall and event date, if any. */
export function bestOffer(
  offers: Offer[],
  hallId: string,
  eventDate: string,
  now = DEMO_NOW,
): Offer | undefined {
  return offers
    .filter((offer) => offer.hallId === hallId)
    .filter((offer) => offerStatus(offer, now) === 'active')
    .filter(
      (offer) =>
        (!offer.eventFrom || eventDate >= offer.eventFrom) &&
        (!offer.eventTo || eventDate <= offer.eventTo),
    )
    .sort((a, b) => b.percent - a.percent)[0];
}

export type Totals = {
  subtotal: number;
  discountPercent: number;
  discount: number;
  manualDiscount: number;
  afterDiscount: number;
  service: number;
  vat: number;
  total: number;
  deposit: number;
  balance: number;
};

export function totals(
  lines: Line[],
  discountPercent: number,
  rates: Pick<Rates, 'serviceCharge' | 'vat' | 'deposit'> = DEFAULT_RATES,
  manualDiscount = 0,
): Totals {
  const subtotal = lines.reduce((sum, line) => sum + lineAmount(line), 0);
  const discount = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = Math.max(0, subtotal - discount - manualDiscount);
  const service = Math.round((afterDiscount * rates.serviceCharge) / 100);
  const vat = Math.round(((afterDiscount + service) * rates.vat) / 100);
  const total = afterDiscount + service + vat;
  const deposit = Math.round((total * rates.deposit) / 100);
  return {
    subtotal,
    discountPercent,
    discount,
    manualDiscount,
    afterDiscount,
    service,
    vat,
    total,
    deposit,
    balance: total - deposit,
  };
}

export type SplitRow = {
  key: string;
  label: Bi;
  /** Line value after its share of discounts, EGP. */
  base: number;
  commissionRate: number;
  commission: number;
  providerRate: number;
  provider: number;
  venueNet: number;
};

/**
 * The venue's money split, line by line: what each item is worth after
 * discounts, the platform's commission on it, the payment provider's share and
 * what the venue keeps. Service charge stays with the venue and VAT passes
 * through as tax, so neither carries commission.
 */
export function split(lines: Line[], totalsValue: Totals, rates: Rates): {
  rows: SplitRow[];
  extras: { service: number; vat: number };
  sum: { base: number; commission: number; provider: number; venueNet: number };
} {
  const { subtotal, afterDiscount } = totalsValue;
  const ratio = subtotal > 0 ? afterDiscount / subtotal : 0;

  const rows = lines.map((line) => {
    const base = Math.round(lineAmount(line) * ratio);
    const commissionRate = line.commission ?? rates.commission;
    const commission = Math.round((base * commissionRate) / 100);
    const provider = Math.round((base * rates.provider) / 100);
    return {
      key: line.key,
      label: line.label,
      base,
      commissionRate,
      commission,
      providerRate: rates.provider,
      provider,
      venueNet: base - commission - provider,
    };
  });

  const sum = rows.reduce(
    (acc, row) => ({
      base: acc.base + row.base,
      commission: acc.commission + row.commission,
      provider: acc.provider + row.provider,
      venueNet: acc.venueNet + row.venueNet,
    }),
    { base: 0, commission: 0, provider: 0, venueNet: 0 },
  );

  return {
    rows,
    extras: { service: totalsValue.service, vat: totalsValue.vat },
    sum,
  };
}
