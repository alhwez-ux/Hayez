import { toSar } from "./currency";
import { isPlatformDestination } from "./deepLinkBuilder";
import { PLATFORM_ORDER } from "./platforms";
import {
  aggregateRating,
  allInNightly,
  relativePriceScore,
  smartValueScore,
  weightedRating,
} from "./scoring";
import type {
  Amenity,
  Platform,
  RankedOffer,
  ScoredStay,
  SortMode,
  StaySearchQuery,
  StayType,
  UnifiedStay,
} from "./types";
import { POPULAR_DESTINATIONS } from "./reference-stays";
import { normalizeText, roundScore, textsMatch } from "./utils";

export const BUDGET_NIGHTLY_SAR = 400;
/** Slider ceiling. Reaching it means no maximum (الكل / Any), so normal stays stay visible. */
export const PRICE_RANGE_MAX_SAR = 5000;

const SEARCH_DATES_KEY = "hayez.searchDates";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isStayDate(value: unknown): value is string {
  return typeof value === "string" && DATE_PATTERN.test(value);
}

export function readSavedDates(): { checkIn: string; checkOut: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SEARCH_DATES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { checkIn?: unknown; checkOut?: unknown };
    if (!isStayDate(parsed.checkIn) || !isStayDate(parsed.checkOut) || parsed.checkOut <= parsed.checkIn) return null;
    return { checkIn: parsed.checkIn, checkOut: parsed.checkOut };
  } catch {
    return null;
  }
}

export function saveSearchDates(checkIn: string, checkOut: string) {
  if (typeof window === "undefined" || !isStayDate(checkIn) || !isStayDate(checkOut) || checkOut <= checkIn) return;
  window.localStorage.setItem(SEARCH_DATES_KEY, JSON.stringify({ checkIn, checkOut }));
}

const SEARCH_CITY_KEY = "hayez.searchCity";
const SEARCH_OPTIONS_KEY = "hayez.searchOptions";

export function readSavedCity(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SEARCH_CITY_KEY);
    return typeof raw === "string" ? raw : null;
  } catch {
    return null;
  }
}

export function saveSearchCity(city: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SEARCH_CITY_KEY, city);
}

function asStringList<T extends string>(value: unknown, allowed: Set<T>): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is T => typeof item === "string" && allowed.has(item as T));
}

/** Persisted choices other than the city and the dates. */
export function readSavedOptions(): Partial<StaySearchQuery> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SEARCH_OPTIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const guests = Number(parsed.guests);
    const minRating = Number(parsed.minRating);
    const minPrice = Number(parsed.minPriceSar);
    const maxPrice = Number(parsed.maxPriceSar);
    const type = typeof parsed.type === "string" ? parsed.type : "";
    const sort = typeof parsed.sort === "string" ? parsed.sort : "";
    const options: Partial<StaySearchQuery> = {};
    const adults = Number(parsed.adults);
    const rooms = Number(parsed.rooms);
    const childAges = Array.isArray(parsed.childAges)
      ? parsed.childAges
          .map((age) => Number(age))
          .filter((age) => Number.isInteger(age) && age >= 0 && age <= 17)
          .slice(0, 10)
      : [];
    if (Number.isFinite(adults) && adults >= 1 && adults <= 30) {
      options.adults = Math.round(adults);
      options.childAges = childAges;
      const roomCount = Number.isFinite(rooms) ? Math.round(rooms) : 1;
      options.rooms = Math.min(options.adults, Math.max(1, roomCount));
      options.guests = options.adults + childAges.length;
    } else if (Number.isFinite(guests) && guests >= 1 && guests <= 30) {
      options.guests = Math.round(guests);
      options.adults = options.guests;
      options.rooms = 1;
      options.childAges = [];
    }
    if (type === "all" || STAY_TYPES.has(type as StayType)) options.type = type as StayType | "all";
    if (SORTS.has(sort as SortMode)) options.sort = sort as SortMode;
    else if (LEGACY_SORTS[sort]) options.sort = LEGACY_SORTS[sort];
    if (Number.isFinite(minRating) && minRating >= 0) options.minRating = minRating;
    if (Number.isFinite(minPrice) && minPrice > 0) options.minPriceSar = minPrice;
    if (Number.isFinite(maxPrice) && maxPrice > 0 && maxPrice < PRICE_RANGE_MAX_SAR) options.maxPriceSar = maxPrice;
    options.platforms = asStringList(parsed.platforms, PLATFORMS);
    options.amenities = asStringList(parsed.amenities, AMENITIES);
    return options;
  } catch {
    return {};
  }
}

export function saveSearchOptions(query: StaySearchQuery) {
  if (typeof window === "undefined") return;
  const payload = {
    guests: query.guests,
    adults: query.adults,
    childAges: query.childAges ?? [],
    rooms: query.rooms,
    type: query.type,
    sort: query.sort,
    minRating: query.minRating ?? 0,
    minPriceSar: query.minPriceSar,
    maxPriceSar: query.maxPriceSar,
    platforms: query.platforms ?? [],
    amenities: query.amenities ?? [],
  };
  window.localStorage.setItem(SEARCH_OPTIONS_KEY, JSON.stringify(payload));
}

export const DEFAULT_CHECK_IN = "2026-12-10";
export const DEFAULT_CHECK_OUT = "2026-12-12";

export const INITIAL_SEARCH: StaySearchQuery = {
  destination: "",
  checkIn: DEFAULT_CHECK_IN,
  checkOut: DEFAULT_CHECK_OUT,
  guests: 2,
  adults: 2,
  childAges: [],
  rooms: 1,
  type: "all",
  sort: "smart_value",
  minRating: 0,
  platforms: [],
  amenities: [],
};

const STAY_TYPES = new Set<StayType>(["hotel", "apartment", "chalet", "resort"]);
const SORTS = new Set<SortMode>(["smart_value", "price_asc", "price_desc", "rating_desc"]);
const LEGACY_SORTS: Record<string, SortMode> = {
  smart: "smart_value",
  price: "price_asc",
  rating: "rating_desc",
};
const PLATFORMS = new Set<Platform>(PLATFORM_ORDER);
const AMENITIES = new Set<Amenity>([
  "wifi",
  "pool",
  "view",
  "freeCancellation",
  "parking",
  "breakfast",
  "kitchen",
  "beach",
  "gym",
  "family",
]);

export function parseStaySearchParams(params: URLSearchParams): StaySearchQuery {
  const typeParam = params.get("type");
  const sortParam = params.get("sort");
  const guests = Number(params.get("guests") ?? INITIAL_SEARCH.guests);
  const adultsParam = params.get("adults");
  const roomsParam = params.get("rooms");
  const adults = adultsParam == null ? Number.NaN : Number(adultsParam);
  const rooms = roomsParam == null ? Number.NaN : Number(roomsParam);
  const minRating = Number(params.get("minRating") ?? 0);
  const minPrice = Number(params.get("minPrice"));
  const maxPrice = Number(params.get("maxPrice"));

  return {
    destination: params.get("destination") ?? "",
    checkIn: params.get("checkIn") ?? INITIAL_SEARCH.checkIn,
    checkOut: params.get("checkOut") ?? INITIAL_SEARCH.checkOut,
    guests: Number.isFinite(guests) && guests >= 1 && guests <= 40 ? Math.round(guests) : 2,
    adults: Number.isFinite(adults) ? Math.min(30, Math.max(1, Math.round(adults))) : undefined,
    rooms: Number.isFinite(rooms) ? Math.min(30, Math.max(1, Math.round(rooms))) : undefined,
    childAges: (params.get("childAges") ?? "")
      .split(",")
      .filter((age) => age.trim().length > 0)
      .map((age) => Number(age))
      .filter((age) => Number.isInteger(age) && age >= 0 && age <= 17)
      .slice(0, 10),
    type: typeParam && STAY_TYPES.has(typeParam as StayType) ? (typeParam as StayType) : "all",
    sort: resolveSort(sortParam),
    minRating: Number.isFinite(minRating) ? minRating : 0,
    minPriceSar: Number.isFinite(minPrice) && minPrice > 0 ? minPrice : undefined,
    maxPriceSar:
      Number.isFinite(maxPrice) && maxPrice > 0 && maxPrice < PRICE_RANGE_MAX_SAR ? maxPrice : undefined,
    platforms: (params.get("platforms") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter((item): item is Platform => PLATFORMS.has(item as Platform)),
    amenities: (params.get("amenities") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter((item): item is Amenity => AMENITIES.has(item as Amenity)),
  };
}

function rankOffer(offer: UnifiedStay["offers"][number]): RankedOffer {
  const nightlySar = toSar(allInNightly(offer), offer.currency);
  return {
    ...offer,
    pricePerNightSar: nightlySar,
    allInPerNightSar: nightlySar,
  };
}

/** A platform filter matches only an offer that platform priced for these dates. */
export function isDatedOffer(offer: { datedAvailability?: boolean; priceReference?: boolean }): boolean {
  return offer.datedAvailability === true && offer.priceReference !== true;
}

function visibleOffers(stay: UnifiedStay, platforms?: Platform[]): RankedOffer[] {
  const allowed = platforms?.length ? new Set(platforms) : null;
  return stay.offers
    .filter((offer) => (allowed ? allowed.has(offer.platform) && isDatedOffer(offer) : true))
    .map(rankOffer)
    .sort((a, b) => {
      const aFallback = a.platform === "googlehotels" ? 1 : 0;
      const bFallback = b.platform === "googlehotels" ? 1 : 0;
      return aFallback - bFallback || a.allInPerNightSar - b.allInPerNightSar;
    });
}

/** How many current results expose each platform, ignoring the platform chip so other counts stay visible. */
export function countStaysByPlatform(stays: UnifiedStay[], query: StaySearchQuery): Partial<Record<Platform, number>> {
  const present = new Set<Platform>();
  for (const stay of stays) {
    for (const offer of stay.offers) {
      if (isDatedOffer(offer)) present.add(offer.platform);
    }
  }
  const counts: Partial<Record<Platform, number>> = {};
  for (const platform of present) {
    counts[platform] = rankStays(stays, { ...query, platforms: [platform] }).length;
  }
  return counts;
}

function resolveSort(sortParam: string | null): SortMode {
  if (!sortParam) return "smart_value";
  if (SORTS.has(sortParam as SortMode)) return sortParam as SortMode;
  return LEGACY_SORTS[sortParam] ?? "smart_value";
}

function matchesDestination(stay: UnifiedStay, destination?: string): boolean {
  const query = normalizeText(destination ?? "");
  if (!query) return true;
  const aliases = POPULAR_DESTINATIONS.find((item) => item.id === stay.cityId)?.aliases ?? [];
  const fields = [
    stay.city.ar,
    stay.city.en,
    stay.cityId,
    stay.neighborhood.ar,
    stay.neighborhood.en,
    stay.country.ar,
    stay.country.en,
    stay.name.ar,
    stay.name.en,
    ...aliases,
  ];
  return fields.some((field) => textsMatch(query, field));
}

interface PeerPrice {
  id: string;
  price: number;
}

function leaveOneOutAverage(peers: PeerPrice[], stayId: string, fallback: number): number {
  const others = peers.filter((peer) => peer.id !== stayId);
  if (others.length === 0) return fallback;
  return others.reduce((sum, peer) => sum + peer.price, 0) / others.length;
}

export function rankStays(stays: UnifiedStay[], query: StaySearchQuery = INITIAL_SEARCH): ScoredStay[] {
  const platforms = query.platforms ?? [];
  const groups = new Map<string, PeerPrice[]>();
  for (const stay of stays) {
    const offers = visibleOffers(stay, platforms);
    if (offers.length === 0) continue;
    const key = `${stay.cityId}:${stay.type}`;
    const prices = groups.get(key) ?? [];
    prices.push({
      id: stay.id,
      price: Math.min(...offers.map((offer) => offer.allInPerNightSar)),
    });
    groups.set(key, prices);
  }

  const scored: ScoredStay[] = [];

  for (const stay of stays) {
    if (!matchesDestination(stay, query.destination)) continue;
    if (query.type && query.type !== "all" && stay.type !== query.type) continue;
    if (query.guests && stay.maxGuests < query.guests) continue;
    if (query.amenities?.length && !query.amenities.every((amenity) => stay.amenities.includes(amenity))) {
      continue;
    }

    const offers = visibleOffers(stay, platforms);
    if (offers.length === 0) continue;

    const lowestOffer = offers[0];
    if (!lowestOffer) continue;

    const { rating, reviews } = aggregateRating(offers);
    const shownRating = roundScore(rating);
    if (query.minRating && shownRating < query.minRating) continue;
    if (query.minPriceSar != null && lowestOffer.allInPerNightSar < query.minPriceSar) continue;
    if (query.maxPriceSar != null && lowestOffer.allInPerNightSar > query.maxPriceSar) continue;

    const ownAllIn = Math.min(...offers.map((offer) => offer.allInPerNightSar));
    const peerPrices = groups.get(`${stay.cityId}:${stay.type}`) ?? [{ id: stay.id, price: ownAllIn }];
    const peerAverage = leaveOneOutAverage(peerPrices, stay.id, ownAllIn);
    const ratingScore = weightedRating(rating, reviews);
    const priceScore = relativePriceScore(ownAllIn, peerAverage);

    scored.push({
      ...stay,
      visibleOffers: offers,
      lowestOffer,
      lowestNightlySar: lowestOffer.allInPerNightSar,
      aggregateRating: shownRating,
      totalReviews: reviews,
      weightedRating: roundScore(ratingScore),
      priceScore: roundScore(priceScore),
      smartScore: smartValueScore(ratingScore, priceScore),
      isBestValue: false,
    });
  }

  const availabilityRank = (stay: ScoredStay) => {
    if (stay.visibleOffers.some((offer) => isDatedOffer(offer) && isPlatformDestination(offer.platform, offer.directOfferUrl ?? ""))) {
      return 0;
    }
    if (stay.visibleOffers.some((offer) => isDatedOffer(offer))) return 1;
    return 2;
  };
  const bestRank = scored.reduce((best, stay) => Math.min(best, availabilityRank(stay)), 2);
  const best = scored.reduce<ScoredStay | null>((current, stay) => {
    if (availabilityRank(stay) !== bestRank) return current;
    if (!current) return stay;
    if (stay.smartScore > current.smartScore) return stay;
    if (stay.smartScore === current.smartScore && stay.lowestNightlySar < current.lowestNightlySar) {
      return stay;
    }
    return current;
  }, null);

  if (best) best.isBestValue = true;

  const sort = query.sort ?? "smart_value";
  scored.sort((a, b) => {
    const availability = availabilityRank(a) - availabilityRank(b);
    if (availability !== 0) return availability;
    if (sort === "price_asc") {
      return a.lowestNightlySar - b.lowestNightlySar || b.smartScore - a.smartScore;
    }
    if (sort === "price_desc") {
      return b.lowestNightlySar - a.lowestNightlySar || b.smartScore - a.smartScore;
    }
    if (sort === "rating_desc") {
      return b.aggregateRating - a.aggregateRating || b.totalReviews - a.totalReviews;
    }
    return b.smartScore - a.smartScore || a.lowestNightlySar - b.lowestNightlySar;
  });

  return scored;
}
