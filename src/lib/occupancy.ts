/** Booking.com occupancy limits: 1–30 adults, 0–10 children, 1–30 rooms, ages 0–17. */
export const ADULTS_MIN = 1;
export const ADULTS_MAX = 30;
export const CHILDREN_MAX = 10;
export const ROOMS_MIN = 1;
export const ROOMS_MAX = 30;
export const CHILD_AGE_MAX = 17;

export interface GuestParty {
  adults: number;
  /** Null until the traveller picks that child's age. */
  childAges: Array<number | null>;
  rooms: number;
}

export const DEFAULT_PARTY: GuestParty = { adults: 2, childAges: [], rooms: 1 };

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function cleanAge(value: number | null): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return clamp(value, 0, CHILD_AGE_MAX);
}

/** Keeps one adult per room, matching Booking's stepper rules. */
export function normalizeParty(party: GuestParty): GuestParty {
  let adults = clamp(party.adults, ADULTS_MIN, ADULTS_MAX);
  let rooms = clamp(party.rooms, ROOMS_MIN, ROOMS_MAX);
  if (rooms > adults) adults = rooms;
  if (adults > ADULTS_MAX) {
    adults = ADULTS_MAX;
    rooms = Math.min(rooms, adults);
  }
  rooms = Math.min(rooms, adults);
  const childAges = party.childAges.slice(0, CHILDREN_MAX).map(cleanAge);
  return { adults, rooms, childAges };
}

export function partyFromCounts(input: {
  adults?: number;
  guests?: number;
  rooms?: number;
  childAges?: Array<number | null>;
}): GuestParty {
  return normalizeParty({
    adults: input.adults ?? input.guests ?? DEFAULT_PARTY.adults,
    rooms: input.rooms ?? DEFAULT_PARTY.rooms,
    childAges: input.childAges ?? [],
  });
}

export function setAdults(party: GuestParty, adults: number): GuestParty {
  const nextAdults = clamp(adults, ADULTS_MIN, ADULTS_MAX);
  return normalizeParty({ ...party, adults: nextAdults, rooms: Math.min(party.rooms, nextAdults) });
}

export function setRooms(party: GuestParty, rooms: number): GuestParty {
  const nextRooms = clamp(rooms, ROOMS_MIN, ROOMS_MAX);
  const adults = Math.max(party.adults, nextRooms);
  return normalizeParty({ ...party, adults, rooms: nextRooms });
}

export function setChildCount(party: GuestParty, count: number): GuestParty {
  const next = clamp(count, 0, CHILDREN_MAX);
  const childAges = party.childAges.slice(0, next);
  while (childAges.length < next) childAges.push(null);
  return normalizeParty({ ...party, childAges });
}

export function setChildAge(party: GuestParty, index: number, age: number): GuestParty {
  const childAges = party.childAges.map((current, currentIndex) => (currentIndex === index ? cleanAge(age) : current));
  return normalizeParty({ ...party, childAges });
}

export function chosenChildAges(party: GuestParty): number[] | null {
  if (party.childAges.some((age) => age == null)) return null;
  return party.childAges.filter((age): age is number => age != null);
}

export function travellerCount(party: GuestParty): number {
  return party.adults + party.childAges.length;
}
