import { describe, expect, it } from 'vitest';
import { DEFAULT_OFFERS, DEFAULT_RATES, getHall } from '@/lib/catalog';
import { bestOffer, buildLines, split, totals, type Selection } from '@/lib/pricing';

const hall = getHall('royal-garden')!;
const base: Selection = {
  hallId: 'royal-garden',
  date: '2027-10-15',
  slot: 'evening',
  guests: 300,
  mode: 'custom',
  packageId: 'wedding-plus',
  facilities: ['buffet', 'dj'],
  services: [],
  extraHours: 1,
};

describe('pricing', () => {
  it('sums rental and picked facilities, counting per-guest items per guest', () => {
    const lines = buildLines(hall, base);
    expect(lines.map((line) => line.key)).toEqual(['rental', 'facility-buffet', 'facility-dj']);
    expect(lines[1]!.qty).toBe(300);
    expect(totals(lines, 0).subtotal).toBe(hall.rental + 300 * 220 + 8000);
  });

  it('skips unavailable and included facilities', () => {
    const lines = buildLines(hall, { ...base, facilities: ['bridal-room', 'security'] });
    expect(lines).toHaveLength(1);
  });

  it('does not charge again for items already in the package', () => {
    const lines = buildLines(hall, { ...base, mode: 'package', facilities: ['buffet', 'photography'] });
    expect(lines.map((line) => line.key)).toEqual(['package-wedding-plus', 'facility-photography']);
  });

  it('makes the daytime slot cheaper', () => {
    const day = totals(buildLines(hall, { ...base, slot: 'day' }), 0).subtotal;
    const evening = totals(buildLines(hall, base), 0).subtotal;
    expect(day).toBeLessThan(evening);
  });

  it('applies the live offer for the hall and date', () => {
    expect(bestOffer(DEFAULT_OFFERS, 'royal-garden', '2027-10-15')?.percent).toBe(10);
    expect(bestOffer(DEFAULT_OFFERS, 'garden-37', '2027-10-15')).toBeUndefined();
  });

  it('splits each line into commission, provider share and the hall net', () => {
    const lines = buildLines(hall, base);
    const sums = totals(lines, 10);
    const result = split(lines, sums, { ...DEFAULT_RATES });
    expect(result.sum.base).toBeCloseTo(sums.afterDiscount, -1);
    for (const row of result.rows) {
      expect(row.commission + row.provider + row.venueNet).toBe(row.base);
    }
  });
});
