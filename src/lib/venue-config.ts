'use client';

import { useCallback, useSyncExternalStore } from 'react';
import {
  DEFAULT_OFFERS,
  DEFAULT_RATES,
  HALLS,
  getHall,
  type CustomService,
  type Hall,
  type HallFacility,
  type HallPackage,
  type Offer,
  type Setting,
  type Slot,
} from './catalog';
import { buildLines, type Line, type Rates, type Selection } from './pricing';

/**
 * Everything the hall manager configures and the customer picks, kept in the
 * visitor's browser like the rest of the demo.
 */

export type HallEdits = Pick<Hall, 'rental' | 'facilities' | 'packages' | 'services'>;

export type InvoiceDraft = {
  ref: string;
  hallId: string;
  customer: string;
  date: string;
  slot: Slot;
  guests: number;
  lines: Line[];
  offerPercent: number;
  manualDiscount: number;
  rates: Rates;
  finalized: boolean;
};

export type SearchPrefs = {
  time: 'any' | Slot;
  setting: 'any' | Exclude<Setting, 'both'>;
};

export type VenueConfigState = {
  halls: Record<string, HallEdits>;
  offers: Offer[];
  selection: Selection;
  invoices: Record<string, InvoiceDraft>;
  search: SearchPrefs;
  /** Venue OS offline simulation: edits queue until the connection returns. */
  offline: boolean;
  pendingSync: number;
};

export const VENUE_CONFIG_KEY = 'hh-venue-config-v1';

export const DEFAULT_SELECTION: Selection = {
  hallId: 'royal-garden',
  date: '2027-10-15',
  slot: 'evening',
  guests: 300,
  mode: 'package',
  packageId: 'wedding-plus',
  facilities: ['photography'],
  services: [],
  extraHours: 1,
};

function seedInvoice(
  ref: string,
  customer: string,
  selection: Selection,
  offerPercent: number,
): InvoiceDraft {
  const hall = getHall(selection.hallId)!;
  return {
    ref,
    hallId: hall.id,
    customer,
    date: selection.date,
    slot: selection.slot,
    guests: selection.guests,
    lines: buildLines(hall, selection),
    offerPercent,
    manualDiscount: 0,
    rates: { ...DEFAULT_RATES },
    finalized: false,
  };
}

const DEFAULT_INVOICES: Record<string, InvoiceDraft> = {
  'MTR-2031': seedInvoice('MTR-2031', 'Mahmoud & Salma', DEFAULT_SELECTION, 10),
  'MTR-2017': seedInvoice(
    'MTR-2017',
    'Omar & Mariam',
    {
      ...DEFAULT_SELECTION,
      date: '2027-09-28',
      guests: 350,
      mode: 'custom',
      facilities: ['buffet', 'decoration', 'dj', 'valet'],
    },
    0,
  ),
};

const DEFAULT_STATE: VenueConfigState = {
  halls: {},
  offers: DEFAULT_OFFERS,
  selection: DEFAULT_SELECTION,
  invoices: DEFAULT_INVOICES,
  search: { time: 'any', setting: 'any' },
  offline: false,
  pendingSync: 0,
};

function read(): VenueConfigState {
  try {
    const raw = window.localStorage.getItem(VENUE_CONFIG_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<VenueConfigState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      invoices: { ...DEFAULT_INVOICES, ...(parsed.invoices ?? {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function write(state: VenueConfigState) {
  try {
    window.localStorage.setItem(VENUE_CONFIG_KEY, JSON.stringify(state));
  } catch {
    // Persistence is a convenience only.
  }
}

let snapshot: VenueConfigState | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): VenueConfigState {
  snapshot ??= read();
  return snapshot;
}

function getServerSnapshot(): VenueConfigState {
  return DEFAULT_STATE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== VENUE_CONFIG_KEY) return;
    snapshot = null;
    for (const notify of listeners) notify();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function update(patch: (current: VenueConfigState) => VenueConfigState) {
  snapshot = patch(getSnapshot());
  write(snapshot);
  for (const notify of listeners) notify();
}

/** A venue-side change: counts toward the offline queue when offline. */
function venueEdit(patch: (current: VenueConfigState) => VenueConfigState) {
  update((current) => {
    const next = patch(current);
    return current.offline
      ? { ...next, pendingSync: current.pendingSync + 1 }
      : next;
  });
}

/** A hall with the manager's edits applied. */
export function hallWithEdits(state: VenueConfigState, hallId: string): Hall | undefined {
  const base = getHall(hallId);
  if (!base) return undefined;
  const edits = state.halls[hallId];
  return edits ? { ...base, ...edits } : base;
}

export function allHallsWithEdits(state: VenueConfigState): Hall[] {
  return HALLS.map((hall) => hallWithEdits(state, hall.id)!);
}

function editsOf(state: VenueConfigState, hallId: string): HallEdits {
  const hall = hallWithEdits(state, hallId)!;
  return {
    rental: hall.rental,
    facilities: hall.facilities,
    packages: hall.packages,
    services: hall.services,
  };
}

export function useVenueConfig() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setRental = useCallback((hallId: string, rental: number) => {
    venueEdit((current) => ({
      ...current,
      halls: { ...current.halls, [hallId]: { ...editsOf(current, hallId), rental } },
    }));
  }, []);

  const setFacility = useCallback(
    (hallId: string, id: HallFacility['id'], patch: Partial<HallFacility>) => {
      venueEdit((current) => {
        const edits = editsOf(current, hallId);
        return {
          ...current,
          halls: {
            ...current.halls,
            [hallId]: {
              ...edits,
              facilities: edits.facilities.map((facility) =>
                facility.id === id ? { ...facility, ...patch } : facility,
              ),
            },
          },
        };
      });
    },
    [],
  );

  const setPackage = useCallback(
    (hallId: string, id: string, patch: Partial<HallPackage>) => {
      venueEdit((current) => {
        const edits = editsOf(current, hallId);
        return {
          ...current,
          halls: {
            ...current.halls,
            [hallId]: {
              ...edits,
              packages: edits.packages.map((entry) =>
                entry.id === id ? { ...entry, ...patch } : entry,
              ),
            },
          },
        };
      });
    },
    [],
  );

  const addService = useCallback((hallId: string, service: CustomService) => {
    venueEdit((current) => {
      const edits = editsOf(current, hallId);
      return {
        ...current,
        halls: {
          ...current.halls,
          [hallId]: { ...edits, services: [...edits.services, service] },
        },
      };
    });
  }, []);

  const removeService = useCallback((hallId: string, id: string) => {
    venueEdit((current) => {
      const edits = editsOf(current, hallId);
      return {
        ...current,
        halls: {
          ...current.halls,
          [hallId]: {
            ...edits,
            services: edits.services.filter((service) => service.id !== id),
          },
        },
      };
    });
  }, []);

  const addOffer = useCallback((offer: Offer) => {
    venueEdit((current) => ({ ...current, offers: [offer, ...current.offers] }));
  }, []);

  const toggleOffer = useCallback((id: string) => {
    venueEdit((current) => ({
      ...current,
      offers: current.offers.map((offer) =>
        offer.id === id ? { ...offer, paused: !offer.paused } : offer,
      ),
    }));
  }, []);

  const removeOffer = useCallback((id: string) => {
    venueEdit((current) => ({
      ...current,
      offers: current.offers.filter((offer) => offer.id !== id),
    }));
  }, []);

  const setSelection = useCallback((patch: Partial<Selection>) => {
    update((current) => ({
      ...current,
      selection: { ...current.selection, ...patch },
    }));
  }, []);

  /** Sends the customer's selection to the venue as booking MTR-2031's draft. */
  const sendSelection = useCallback((offerPercent: number) => {
    update((current) => {
      const hall = hallWithEdits(current, current.selection.hallId);
      if (!hall) return current;
      return {
        ...current,
        invoices: {
          ...current.invoices,
          'MTR-2031': {
            ...seedInvoice('MTR-2031', 'Mahmoud & Salma', current.selection, offerPercent),
            lines: buildLines(hall, current.selection),
          },
        },
      };
    });
  }, []);

  const updateInvoice = useCallback(
    (ref: string, patch: (draft: InvoiceDraft) => InvoiceDraft) => {
      venueEdit((current) => {
        const draft = current.invoices[ref];
        if (!draft) return current;
        return {
          ...current,
          invoices: { ...current.invoices, [ref]: patch(draft) },
        };
      });
    },
    [],
  );

  const setSearch = useCallback((patch: Partial<SearchPrefs>) => {
    update((current) => ({ ...current, search: { ...current.search, ...patch } }));
  }, []);

  const setOffline = useCallback((offline: boolean) => {
    update((current) => ({
      ...current,
      offline,
      // Coming back online syncs the queue.
      pendingSync: offline ? current.pendingSync : 0,
    }));
  }, []);

  const resetConfig = useCallback(() => {
    update(() => DEFAULT_STATE);
  }, []);

  return {
    ...state,
    setRental,
    setFacility,
    setPackage,
    addService,
    removeService,
    addOffer,
    toggleOffer,
    removeOffer,
    setSelection,
    sendSelection,
    updateInvoice,
    setSearch,
    setOffline,
    resetConfig,
  };
}

/** Exported for tests. */
export function resetVenueConfigCache() {
  snapshot = null;
}

export { DEFAULT_STATE as VENUE_CONFIG_DEFAULT };
