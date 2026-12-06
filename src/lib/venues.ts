/**
 * Demo venue catalogue, ported from the legacy `venues` array in app.js.
 *
 * Copy that used to be baked in as Arabic literals (area, availability label)
 * is modelled as keys here so the message catalogs stay the single source of
 * translated text.
 */
import { photoUrl, type Setting } from './catalog';

export const VENUE_AREAS = [
  'new-cairo',
  'sheikh-zayed',
  'maadi',
  'nasr-city',
] as const;
export type VenueArea = (typeof VENUE_AREAS)[number];

export const AVAILABILITY_STATES = [
  'available',
  'hold',
  'confirm-required',
  'booked',
] as const;
export type AvailabilityState = (typeof AVAILABILITY_STATES)[number];

/** Maps an availability state to the legacy badge colour. */
export const AVAILABILITY_TONE: Record<
  AvailabilityState,
  'green' | 'orange' | 'blue' | 'red'
> = {
  available: 'green',
  hold: 'orange',
  'confirm-required': 'blue',
  booked: 'red',
};

export type Venue = {
  id: string;
  /** Indoor, outdoor or both, for the search filter. */
  setting: Setting;
  name: string;
  area: VenueArea;
  capacityMin: number;
  capacityMax: number;
  priceFrom: number;
  rating: number;
  match: number;
  photo: string;
  availability: AvailabilityState;
  nextDate: string;
  features: string[];
  verified: boolean;
  /** Days since the venue last confirmed its dates — the product's core claim. */
  updatedDaysAgo: number;
  /** Typical reply time in hours. */
  respondsInHours: number;
};

/** Real hall photos (Wikimedia Commons, see public/img/credits.json). */
const photo = (file: string) => photoUrl(file);

export const venues: Venue[] = [
  {
    id: 'royal-garden',
    setting: 'outdoor',
    name: 'Royal Garden',
    area: 'new-cairo',
    capacityMin: 250,
    capacityMax: 450,
    priceFrom: 145000,
    rating: 4.9,
    match: 92,
    photo: photo('royal-garden.jpg'),
    availability: 'available',
    nextDate: '2027-10-15',
    features: ['outdoor', 'parking', 'bridal-room', 'valet'],
    verified: true,
    updatedDaysAgo: 2,
    respondsInHours: 4,
  },
  {
    id: 'luma-hall',
    setting: 'indoor',
    name: 'Luma Hall',
    area: 'new-cairo',
    capacityMin: 200,
    capacityMax: 350,
    priceFrom: 129000,
    rating: 4.8,
    match: 88,
    photo: photo('luma-hall.jpg'),
    availability: 'available',
    nextDate: '2027-10-15',
    features: ['indoor', 'stage', 'parking'],
    verified: true,
    updatedDaysAgo: 1,
    respondsInHours: 6,
  },
  {
    id: 'nile-palace',
    setting: 'both',
    name: 'Nile Palace',
    area: 'maadi',
    capacityMin: 300,
    capacityMax: 500,
    priceFrom: 135000,
    rating: 4.7,
    match: 84,
    photo: photo('nile-palace.jpg'),
    availability: 'hold',
    nextDate: '2027-10-16',
    features: ['nile-view', 'outdoor', 'parking'],
    verified: true,
    updatedDaysAgo: 5,
    respondsInHours: 12,
  },
  {
    id: 'garden-37',
    setting: 'outdoor',
    name: 'Garden 37',
    area: 'sheikh-zayed',
    capacityMin: 180,
    capacityMax: 300,
    priceFrom: 118000,
    rating: 4.7,
    match: 81,
    photo: photo('garden-37.jpg'),
    availability: 'available',
    nextDate: '2027-10-15',
    features: ['garden', 'sound', 'valet'],
    verified: true,
    updatedDaysAgo: 3,
    respondsInHours: 5,
  },
  {
    id: 'palm-palace',
    setting: 'indoor',
    name: 'Palm Palace',
    area: 'nasr-city',
    capacityMin: 350,
    capacityMax: 600,
    priceFrom: 158000,
    rating: 4.6,
    match: 79,
    photo: photo('palm-palace.jpg'),
    availability: 'confirm-required',
    nextDate: '2027-10-15',
    features: ['indoor', 'large-stage', 'parking'],
    verified: true,
    updatedDaysAgo: 9,
    respondsInHours: 18,
  },
  {
    id: 'lake-house',
    setting: 'outdoor',
    name: 'Lake House',
    area: 'new-cairo',
    capacityMin: 200,
    capacityMax: 400,
    priceFrom: 142000,
    rating: 4.8,
    match: 86,
    photo: photo('lake-house.jpg'),
    availability: 'booked',
    nextDate: '2027-10-22',
    features: ['lake-view', 'outdoor', 'bridal-room'],
    verified: true,
    updatedDaysAgo: 4,
    respondsInHours: 8,
  },
  {
    id: 'cedar-hall',
    setting: 'indoor',
    name: 'Cedar Hall',
    area: 'new-cairo',
    capacityMin: 280,
    capacityMax: 400,
    priceFrom: 112000,
    rating: 4.6,
    match: 83,
    photo: photo('cedar-hall.jpg'),
    availability: 'available',
    nextDate: '2027-10-15',
    features: ['indoor', 'stage', 'parking'],
    verified: true,
    updatedDaysAgo: 1,
    respondsInHours: 3,
  },
  {
    id: 'palm-roof',
    setting: 'outdoor',
    name: 'Palm Roof Terrace',
    area: 'nasr-city',
    capacityMin: 120,
    capacityMax: 220,
    priceFrom: 88000,
    rating: 4.5,
    match: 72,
    photo: photo('extra-6.jpg'),
    availability: 'available',
    nextDate: '2027-10-15',
    features: ['outdoor', 'parking'],
    verified: true,
    updatedDaysAgo: 2,
    respondsInHours: 6,
  },
];

export const DEFAULT_VENUE_ID = 'royal-garden';

export function getVenue(id: string): Venue | undefined {
  return venues.find((venue) => venue.id === id);
}

/** Falls back to the demo's hero venue, matching the legacy `|| venues[0]`. */
export function getVenueOrDefault(id: string): Venue {
  return getVenue(id) ?? venues[0]!;
}
