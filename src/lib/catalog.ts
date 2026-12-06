/**
 * Operators, halls and their sellable items: the data behind hall settings,
 * à-la-carte pricing, offers and the final invoice.
 *
 * Venue feedback this models:
 *  - three operator categories (clubs, hall companies, hotels), each owning
 *    several halls with their own settings;
 *  - per-hall facilities that are available or not, included or charged, with
 *    the final price the customer pays, plus custom services;
 *  - packages that bundle facilities, while customers may also pick items one
 *    by one and see the summed price;
 *  - flash and fixed-period offers set by the hall manager.
 *
 * Long free text (addresses, descriptions) is bilingual data rather than
 * message keys: it belongs to each venue, the way a real listing would.
 */

export type Bi = { en: string; ar: string };

export const OPERATOR_TYPES = ['club', 'hall', 'hotel'] as const;
export type OperatorType = (typeof OPERATOR_TYPES)[number];

export const FACILITY_IDS = [
  'decoration',
  'buffet',
  'cake',
  'dj',
  'lighting',
  'photography',
  'zaffa',
  'screens',
  'valet',
  'bridal-room',
  'security',
  'fireworks',
  'generator',
  'extra-hour',
] as const;
export type FacilityId = (typeof FACILITY_IDS)[number];

/** How a facility's price is counted on the invoice. */
export const UNITS = ['event', 'guest', 'hour'] as const;
export type Unit = (typeof UNITS)[number];

export type HallFacility = {
  id: FacilityId;
  /** The hall offers it at all. Unavailable items show, but cannot be picked. */
  available: boolean;
  /** Part of the hall rental at no extra cost. */
  included: boolean;
  /** Final price to the customer per unit, EGP, before service and VAT. */
  price: number;
  unit: Unit;
};

export type HallPackage = {
  id: string;
  name: Bi;
  /** Package price in EGP for the evening slot, hall rental included. */
  price: number;
  includes: FacilityId[];
};

export type CustomService = {
  id: string;
  name: Bi;
  price: number;
  unit: Unit;
};

export type Setting = 'indoor' | 'outdoor' | 'both';

export type HallDetails = {
  size: number;
  ceiling: Bi;
  parking: Bi;
  catering: Bi;
  address: Bi;
  about: Bi;
};

export type Hall = {
  /** Same id as the public listing in venues.ts. */
  id: string;
  name: string;
  operatorId: string;
  setting: Setting;
  capacityMin: number;
  capacityMax: number;
  /** Hall rental for the evening slot, EGP. */
  rental: number;
  photos: string[];
  details: HallDetails;
  facilities: HallFacility[];
  packages: HallPackage[];
  services: CustomService[];
};

export type Operator = {
  id: string;
  type: OperatorType;
  name: Bi;
  area: Bi;
  hallIds: string[];
};

export const SLOTS = ['evening', 'day'] as const;
export type Slot = (typeof SLOTS)[number];
/** Daytime rental is cheaper; the multiplier applies to rental only. */
export const SLOT_RENTAL_FACTOR: Record<Slot, number> = { evening: 1, day: 0.75 };
export const SLOT_TIME: Record<Slot, string> = {
  evening: '8:00 PM – 1:00 AM',
  day: '1:00 PM – 6:00 PM',
};

/** Fees agreed in the pilot; editable per booking at the final invoice. */
export const DEFAULT_RATES = {
  serviceCharge: 12,
  vat: 14,
  deposit: 20,
  commission: 5,
  provider: 2.5,
} as const;

export const FACILITY_NAME: Record<FacilityId, Bi> = {
  decoration: { en: 'Kosha and decoration', ar: 'الكوشة والديكور' },
  buffet: { en: 'Open buffet', ar: 'بوفيه مفتوح' },
  cake: { en: 'Wedding cake', ar: 'تورتة الفرح' },
  dj: { en: 'DJ and sound', ar: 'دي جي وصوت' },
  lighting: { en: 'Stage lighting', ar: 'إضاءة المسرح' },
  photography: { en: 'Photo and video', ar: 'تصوير فوتو وفيديو' },
  zaffa: { en: 'Zaffa band', ar: 'فرقة زفة' },
  screens: { en: 'LED screens', ar: 'شاشات LED' },
  valet: { en: 'Valet parking', ar: 'فاليه للعربيات' },
  'bridal-room': { en: 'Bridal room', ar: 'أوضة العروسة' },
  security: { en: 'Security team', ar: 'فريق أمن' },
  fireworks: { en: 'Cold fireworks', ar: 'شماريخ باردة' },
  generator: { en: 'Backup generator', ar: 'مولد كهرباء احتياطي' },
  'extra-hour': { en: 'Extra hour', ar: 'ساعة زيادة' },
};

const BASE_FACILITIES: Record<FacilityId, Omit<HallFacility, 'id'>> = {
  decoration: { available: true, included: false, price: 15000, unit: 'event' },
  buffet: { available: true, included: false, price: 220, unit: 'guest' },
  cake: { available: true, included: false, price: 5000, unit: 'event' },
  dj: { available: true, included: false, price: 8000, unit: 'event' },
  lighting: { available: true, included: false, price: 7000, unit: 'event' },
  photography: { available: true, included: false, price: 15000, unit: 'event' },
  zaffa: { available: true, included: false, price: 8000, unit: 'event' },
  screens: { available: true, included: false, price: 6000, unit: 'event' },
  valet: { available: true, included: false, price: 5000, unit: 'event' },
  'bridal-room': { available: true, included: true, price: 0, unit: 'event' },
  security: { available: true, included: true, price: 0, unit: 'event' },
  fireworks: { available: true, included: false, price: 5000, unit: 'event' },
  generator: { available: true, included: true, price: 0, unit: 'event' },
  'extra-hour': { available: true, included: false, price: 12000, unit: 'hour' },
};

/** Builds a hall's facility list from the base table plus its exceptions. */
function facilities(
  overrides: Partial<Record<FacilityId, Partial<HallFacility>>> = {},
): HallFacility[] {
  return FACILITY_IDS.map((id) => ({
    id,
    ...BASE_FACILITIES[id],
    ...overrides[id],
  }));
}

/** Hall rental is about 45% of the popular package price. */
function rentalOf(packagePrice: number): number {
  return Math.round((packagePrice * 0.45) / 1000) * 1000;
}

/** Packages are cheaper than picking the same items one by one. */
function packages(packagePrice: number): HallPackage[] {
  return [
    {
      id: 'hall-only',
      name: { en: 'Hall only', ar: 'القاعة فقط' },
      price: rentalOf(packagePrice),
      includes: [],
    },
    {
      id: 'wedding-plus',
      name: { en: 'Wedding Plus', ar: 'باقة الفرح بلس' },
      price: packagePrice,
      includes: ['buffet', 'decoration', 'dj', 'cake'],
    },
    {
      id: 'signature',
      name: { en: 'Signature', ar: 'الباقة المميزة' },
      price: Math.round((packagePrice * 1.35) / 1000) * 1000,
      includes: ['buffet', 'decoration', 'dj', 'cake', 'photography', 'lighting', 'zaffa'],
    },
  ];
}

const gallery = (main: string, extras: number[]) => [
  main,
  ...extras.map((n) => `extra-${n}.jpg`),
];

export const HALLS: Hall[] = [
  {
    id: 'royal-garden',
    name: 'Royal Garden',
    operatorId: 'royal-garden-club',
    setting: 'outdoor',
    capacityMin: 250,
    capacityMax: 450,
    rental: rentalOf(145000),
    photos: gallery('royal-garden.jpg', [1, 2, 6, 7]),
    details: {
      size: 1800,
      ceiling: { en: 'Open air + 600 m² covered tent', ar: 'مفتوح + خيمة مغطاة 600 م²' },
      parking: { en: '250 cars + valet', ar: '250 عربية + فاليه' },
      catering: {
        en: 'In-house kitchen; outside caterers allowed with a fee',
        ar: 'مطبخ داخلي، ومسموح بمتعهد من بره برسوم',
      },
      address: {
        en: '90th Street, near the Fifth Settlement roundabout, New Cairo',
        ar: 'شارع التسعين، جنب دوران التجمع الخامس',
      },
      about: {
        en: 'A landscaped club garden for up to 450 guests, with palm trees, a covered tent for winter evenings, a bridal suite with a private entrance and a kosha facing the lawn.',
        ar: 'حديقة نادي منسّقة تكفي لحد 450 فرد، فيها نخل وخيمة مغطاة لليالي الشتا، وجناح للعروسة بمدخل خاص، وكوشة في وش النجيلة.',
      },
    },
    facilities: facilities({ fireworks: { price: 6000 } }),
    packages: packages(145000),
    services: [
      {
        id: 'horse-carriage',
        name: { en: 'Horse carriage entrance', ar: 'دخلة بالحنطور' },
        price: 7500,
        unit: 'event',
      },
    ],
  },
  {
    id: 'cedar-hall',
    name: 'Cedar Hall',
    operatorId: 'royal-garden-club',
    setting: 'indoor',
    capacityMin: 280,
    capacityMax: 400,
    rental: rentalOf(112000),
    photos: gallery('cedar-hall.jpg', [3, 5, 1, 7]),
    details: {
      size: 1100,
      ceiling: { en: '5 m', ar: '5 م' },
      parking: { en: 'Club parking, 300 cars', ar: 'جراج النادي، 300 عربية' },
      catering: { en: 'Club caterer or approved list', ar: 'متعهد النادي أو قائمة معتمدة' },
      address: { en: 'Inside Royal Garden Club, New Cairo', ar: 'جوه نادي رويال جاردن، التجمع الخامس' },
      about: {
        en: 'The club’s indoor banquet hall with round tables for 280–400 guests. Club members get 10% off.',
        ar: 'قاعة الحفلات الداخلية للنادي بترابيزات مدورة لـ 280–400 فرد. الأعضاء ليهم خصم 10%.',
      },
    },
    facilities: facilities({
      fireworks: { available: false },
      valet: { available: false },
    }),
    packages: packages(112000),
    services: [],
  },
  {
    id: 'luma-hall',
    name: 'Luma Hall',
    operatorId: 'luma-events',
    setting: 'indoor',
    capacityMin: 200,
    capacityMax: 350,
    rental: rentalOf(129000),
    photos: gallery('luma-hall.jpg', [3, 5, 2, 7]),
    details: {
      size: 900,
      ceiling: { en: '6 m with crystal chandeliers', ar: '6 م بنجف كريستال' },
      parking: { en: '120 cars', ar: '120 عربية' },
      catering: { en: 'In-house only', ar: 'مطبخ القاعة بس' },
      address: { en: 'Teseen Street, New Cairo', ar: 'شارع التسعين، التجمع الخامس' },
      about: {
        en: 'A classic indoor ballroom with crystal chandeliers, a raised stage, a built-in LED wall and a sprung dance floor.',
        ar: 'قاعة داخلية كلاسيك بنجف كريستال ومسرح مرتفع وشاشة LED وأرضية رقص.',
      },
    },
    facilities: facilities({
      screens: { included: true, price: 0 },
      fireworks: { available: false },
    }),
    packages: packages(129000),
    services: [],
  },
  {
    id: 'garden-37',
    name: 'Garden 37',
    operatorId: 'luma-events',
    setting: 'outdoor',
    capacityMin: 180,
    capacityMax: 300,
    rental: rentalOf(118000),
    photos: gallery('garden-37.jpg', [6, 1, 2, 7]),
    details: {
      size: 1200,
      ceiling: { en: 'Open air', ar: 'مفتوح' },
      parking: { en: '180 cars + valet', ar: '180 عربية + فاليه' },
      catering: { en: 'Outside caterers allowed', ar: 'مسموح بمتعهد من بره' },
      address: { en: 'Al Wahat Road, Sheikh Zayed', ar: 'طريق الواحات، الشيخ زايد' },
      about: {
        en: 'A private garden with string lights, an outdoor stage and a buffet pavilion. Good for daytime engagements and evening weddings.',
        ar: 'جنينة خاصة بإضاءة معلقة ومسرح خارجي وجناح للبوفيه. مناسبة لخطوبة الصبح أو فرح بالليل.',
      },
    },
    facilities: facilities({ screens: { available: false } }),
    packages: packages(118000),
    services: [],
  },
  {
    id: 'lake-house',
    name: 'Lake House',
    operatorId: 'luma-events',
    setting: 'outdoor',
    capacityMin: 200,
    capacityMax: 400,
    rental: rentalOf(142000),
    photos: gallery('lake-house.jpg', [6, 7, 1, 2]),
    details: {
      size: 1500,
      ceiling: { en: 'Open air + glass pavilion', ar: 'مفتوح + جناح زجاج' },
      parking: { en: '200 cars', ar: '200 عربية' },
      catering: { en: 'In-house kitchen', ar: 'مطبخ داخلي' },
      address: { en: 'Lake district, New Cairo', ar: 'منطقة البحيرات، التجمع الخامس' },
      about: {
        en: 'A lakeside lawn for ceremonies by the water, a glass pavilion for dinner, a bridal room and a jetty for photos.',
        ar: 'نجيلة على البحيرة لكتب الكتاب جنب الميه، وجناح زجاج للعشا، وأوضة للعروسة ومرسى للتصوير.',
      },
    },
    facilities: facilities(),
    packages: packages(142000),
    services: [],
  },
  {
    id: 'nile-palace',
    name: 'Nile Palace',
    operatorId: 'nile-palace-hotel',
    setting: 'both',
    capacityMin: 300,
    capacityMax: 500,
    rental: rentalOf(135000),
    photos: gallery('nile-palace.jpg', [3, 7, 5, 1]),
    details: {
      size: 1400,
      ceiling: { en: 'Indoor hall 5.5 m + open terrace', ar: 'قاعة 5.5 م + تراس مفتوح' },
      parking: { en: 'Valet only, 150 cars', ar: 'فاليه بس، 150 عربية' },
      catering: { en: 'Hotel kitchen', ar: 'مطبخ الفندق' },
      address: { en: 'Corniche El Maadi, Maadi', ar: 'كورنيش المعادي' },
      about: {
        en: 'The hotel ballroom opens onto a Nile-view terrace: zaffa outside, dinner inside, and a sunset photo spot.',
        ar: 'قاعة الفندق بتفتح على تراس على النيل: الزفة بره والعشا جوه، ومكان تصوير وقت الغروب.',
      },
    },
    facilities: facilities({
      valet: { included: true, price: 0 },
      buffet: { price: 260 },
    }),
    packages: packages(135000),
    services: [
      {
        id: 'bridal-suite-night',
        name: { en: 'Bridal suite, one night', ar: 'جناح العروسين، ليلة' },
        price: 9500,
        unit: 'event',
      },
    ],
  },
  {
    id: 'palm-palace',
    name: 'Palm Palace',
    operatorId: 'palm-palace-hotel',
    setting: 'indoor',
    capacityMin: 350,
    capacityMax: 600,
    rental: rentalOf(158000),
    photos: gallery('palm-palace.jpg', [5, 3, 7, 2]),
    details: {
      size: 2200,
      ceiling: { en: '8 m with a large stage and LED screen', ar: '8 م بمسرح كبير وشاشة LED' },
      parking: { en: '400 cars', ar: '400 عربية' },
      catering: { en: 'Hotel kitchen only', ar: 'مطبخ الفندق بس' },
      address: { en: 'Abbas El Akkad Street, Nasr City', ar: 'شارع عباس العقاد، مدينة نصر' },
      about: {
        en: 'The hotel’s grand ballroom for 350–600 guests, with a large stage, LED screen, two bridal suites and a VIP lounge.',
        ar: 'القاعة الكبيرة في الفندق لـ 350–600 فرد، بمسرح كبير وشاشة LED وجناحين للعروسة وصالة VIP.',
      },
    },
    facilities: facilities({
      screens: { included: true, price: 0 },
      buffet: { price: 260 },
      fireworks: { available: false },
    }),
    packages: packages(158000),
    services: [
      {
        id: 'bridal-suite-night',
        name: { en: 'Bridal suite, one night', ar: 'جناح العروسين، ليلة' },
        price: 8500,
        unit: 'event',
      },
    ],
  },
  {
    id: 'palm-roof',
    name: 'Palm Roof Terrace',
    operatorId: 'palm-palace-hotel',
    setting: 'outdoor',
    capacityMin: 120,
    capacityMax: 220,
    rental: rentalOf(88000),
    photos: gallery('extra-6.jpg', [1, 2, 7, 3]),
    details: {
      size: 650,
      ceiling: { en: 'Open roof with string lights', ar: 'روف مفتوح بإضاءة معلقة' },
      parking: { en: 'Hotel parking, 400 cars', ar: 'جراج الفندق، 400 عربية' },
      catering: { en: 'Hotel kitchen only', ar: 'مطبخ الفندق بس' },
      address: { en: 'Abbas El Akkad Street, Nasr City', ar: 'شارع عباس العقاد، مدينة نصر' },
      about: {
        en: 'A rooftop terrace on the same hotel for smaller engagements and katb ketab, with city views.',
        ar: 'روف على نفس الفندق للخطوبة وكتب الكتاب الأصغر، بفيو على المدينة.',
      },
    },
    facilities: facilities({
      fireworks: { available: false },
      screens: { available: false },
      'extra-hour': { price: 8000 },
    }),
    packages: packages(88000),
    services: [],
  },
];

export const OPERATORS: Operator[] = [
  {
    id: 'royal-garden-club',
    type: 'club',
    name: { en: 'Royal Garden Sporting Club', ar: 'نادي رويال جاردن الرياضي' },
    area: { en: 'New Cairo', ar: 'التجمع الخامس' },
    hallIds: ['royal-garden', 'cedar-hall'],
  },
  {
    id: 'luma-events',
    type: 'hall',
    name: { en: 'Luma Events Halls', ar: 'قاعات لوما للحفلات' },
    area: { en: 'New Cairo · Sheikh Zayed', ar: 'التجمع الخامس · الشيخ زايد' },
    hallIds: ['luma-hall', 'garden-37', 'lake-house'],
  },
  {
    id: 'nile-palace-hotel',
    type: 'hotel',
    name: { en: 'Nile Palace Hotel', ar: 'فندق نايل بالاس' },
    area: { en: 'Maadi', ar: 'المعادي' },
    hallIds: ['nile-palace'],
  },
  {
    id: 'palm-palace-hotel',
    type: 'hotel',
    name: { en: 'Palm Palace Hotel', ar: 'فندق بالم بالاس' },
    area: { en: 'Nasr City', ar: 'مدينة نصر' },
    hallIds: ['palm-palace', 'palm-roof'],
  },
];

export const DEFAULT_HALL_ID = 'royal-garden';

export function getHall(id: string): Hall | undefined {
  return HALLS.find((hall) => hall.id === id);
}

export function getOperator(id: string): Operator | undefined {
  return OPERATORS.find((operator) => operator.id === id);
}

export function operatorOfHall(hallId: string): Operator | undefined {
  return OPERATORS.find((operator) => operator.hallIds.includes(hallId));
}

/** Path to a photo in /public, prefixed for the GitHub Pages sub-path. */
export function photoUrl(file: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/img/${file}`;
}

export function pick(text: Bi, locale: string): string {
  return locale === 'ar' ? text.ar : text.en;
}

export type OfferKind = 'flash' | 'period';

export type Offer = {
  id: string;
  kind: OfferKind;
  hallId: string;
  title: Bi;
  percent: number;
  /** ISO date-time the offer starts. */
  startsAt: string;
  /** ISO date-time the offer ends. */
  endsAt: string;
  /** Event dates the discount applies to; empty means any date. */
  eventFrom?: string;
  eventTo?: string;
  paused?: boolean;
};

/**
 * The demo runs on a fixed "today" so offers look the same for everyone and
 * the 15 October 2027 story stays coherent.
 */
export const DEMO_NOW = '2027-09-20T10:00:00';

export const DEFAULT_OFFERS: Offer[] = [
  {
    id: 'flash-royal',
    kind: 'flash',
    hallId: 'royal-garden',
    title: { en: '48-hour flash offer', ar: 'عرض لحظي 48 ساعة' },
    percent: 10,
    startsAt: '2027-09-19T12:00:00',
    endsAt: '2027-09-21T12:00:00',
  },
  {
    id: 'weekday-luma',
    kind: 'period',
    hallId: 'luma-hall',
    title: { en: 'October weekdays', ar: 'أيام الأسبوع في أكتوبر' },
    percent: 15,
    startsAt: '2027-09-01T00:00:00',
    endsAt: '2027-10-31T23:59:00',
    eventFrom: '2027-10-01',
    eventTo: '2027-10-31',
  },
  {
    id: 'winter-garden',
    kind: 'period',
    hallId: 'garden-37',
    title: { en: 'Winter season', ar: 'موسم الشتا' },
    percent: 12,
    startsAt: '2027-11-01T00:00:00',
    endsAt: '2028-02-28T23:59:00',
  },
];

export type OfferStatus = 'active' | 'scheduled' | 'ended' | 'paused';

export function offerStatus(offer: Offer, now = DEMO_NOW): OfferStatus {
  if (offer.paused) return 'paused';
  if (now < offer.startsAt) return 'scheduled';
  if (now > offer.endsAt) return 'ended';
  return 'active';
}

/** Hours left on an active offer, rounded up, for the flash countdown. */
export function hoursLeft(offer: Offer, now = DEMO_NOW): number {
  const ms = Date.parse(offer.endsAt) - Date.parse(now);
  return Math.max(0, Math.ceil(ms / 3_600_000));
}
