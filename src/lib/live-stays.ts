import { buildOfferRedirectUrl, staySearchText } from "./deepLinkBuilder";
import { quoteFromStayAllIn, readStayAllIn, roundMoney, type StayQuote } from "./pricing";
import { RATING_SCALE } from "./platforms";
import { knownCity, referenceStaysFor } from "./reference-stays";
import type { Amenity, DisplayCurrency, Offer, OfferCurrency, Platform, StayType, UnifiedStay } from "./types";
import { nightsBetween, normalizeText } from "./utils";

export type StayDataMode = "live" | "reference";
export type StayProviderId = "serpapi" | "rapidapi" | "amadeus" | "reference";
/** Why the response is or is not a live quote for this exact search. */
export type LiveFetchStatus = "live" | "disabled" | "unavailable";

export interface CatalogQuery {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  adults?: number;
  childAges?: number[];
  currency?: string;
}

export interface StayCatalog {
  mode: StayDataMode;
  provider: StayProviderId;
  /** `disabled` means no live provider key is set. `unavailable` means a key exists but the provider failed. */
  liveStatus: LiveFetchStatus;
  nights: number;
  count: number;
  results: UnifiedStay[];
  /** False when this request cannot see SERPAPI_KEY. */
  serpApiEnabled: boolean;
  /** Safe provider failure text. Present only when the key exists and the live call failed. */
  liveError?: string;
  /** Dates actually sent to the live provider, never in the past. */
  checkIn: string;
  checkOut: string;
}

/** Eight minutes: long enough to avoid repeat calls, short enough to stay near the platform price. */
export const LIVE_CACHE_TTL_MS = 8 * 60 * 1000;
/** A destination search keeps requesting pages until it can show this many stays. */
export const MIN_SEARCH_RESULTS = 20;
const MAX_RESULT_PAGES = 3;

interface LiveQuery {
  city: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  childAges: number[];
  currency: OfferCurrency;
  nights: number;
}

interface LiveCacheEntry {
  expiresAt: number;
  catalog: StayCatalog;
}

const liveCache = new Map<string, LiveCacheEntry>();

export function liveSearchKey(input: {
  city: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  childAges: number[];
  currency: string;
}): string {
  const children = [...input.childAges].sort((left, right) => left - right).join(",");
  return [normalizeText(input.city), input.checkIn, input.checkOut, String(input.adults), children, input.currency].join("|");
}

function readLiveCache(key: string, now = Date.now()): StayCatalog | null {
  const entry = liveCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    liveCache.delete(key);
    return null;
  }
  return entry.catalog;
}

function writeLiveCache(key: string, catalog: StayCatalog, now = Date.now()): void {
  liveCache.set(key, { expiresAt: now + LIVE_CACHE_TTL_MS, catalog });
  if (liveCache.size < 80) return;
  for (const [cachedKey, entry] of liveCache) {
    if (entry.expiresAt <= now) liveCache.delete(cachedKey);
  }
}

const OFFER_CURRENCIES = new Set<OfferCurrency>(["SAR", "USD", "AED", "QAR", "GBP", "EUR", "TRY"]);

const CITY_CODES: Record<string, string> = {
  riyadh: "RUH",
  الرياض: "RUH",
  jeddah: "JED",
  جده: "JED",
  madinah: "MED",
  medina: "MED",
  المدينه: "MED",
  "المدينه المنوره": "MED",
  dammam: "DMM",
  الدمام: "DMM",
  khobar: "DHA",
  "al khobar": "DHA",
  الخبر: "DHA",
  abha: "AHB",
  ابها: "AHB",
  "khamis mushait": "KMX",
  "خميس مشيط": "KMX",
  dubai: "DXB",
  دبي: "DXB",
  doha: "DOH",
  الدوحه: "DOH",
  london: "LON",
  لندن: "LON",
  istanbul: "IST",
  اسطنبول: "IST",
  taif: "TIF",
  الطائف: "TIF",
  alula: "ULH",
  "al ula": "ULH",
  العلا: "ULH",
  "al bahah": "ABT",
  الباحه: "ABT",
  jazan: "GIZ",
  jizan: "GIZ",
  جازان: "GIZ",
  yanbu: "YNB",
  ينبع: "YNB",
  tabuk: "TUU",
  تبوك: "TUU",
  hail: "HAS",
  حائل: "HAS",
  qassim: "ELQ",
  gassim: "ELQ",
  القصيم: "ELQ",
  kuwait: "KWI",
  الكويت: "KWI",
  bahrain: "BAH",
  البحرين: "BAH",
  muscat: "MCT",
  مسقط: "MCT",
  salalah: "SLL",
  صلاله: "SLL",
  cairo: "CAI",
  القاهره: "CAI",
  "sharm el sheikh": "SSH",
  sharm: "SSH",
  "شرم الشيخ": "SSH",
  paris: "PAR",
  باريس: "PAR",
  rome: "ROM",
  roma: "ROM",
  روما: "ROM",
  "kuala lumpur": "KUL",
  كوالالمبور: "KUL",
};

const CITY_GEO: Record<string, { latitude: number; longitude: number }> = {
  makkah: { latitude: 21.4225, longitude: 39.8262 },
  mecca: { latitude: 21.4225, longitude: 39.8262 },
  مكه: { latitude: 21.4225, longitude: 39.8262 },
  "مكه المكرمه": { latitude: 21.4225, longitude: 39.8262 },
  taif: { latitude: 21.4373, longitude: 40.5127 },
  الطائف: { latitude: 21.4373, longitude: 40.5127 },
  alula: { latitude: 26.6086, longitude: 37.9232 },
  العلا: { latitude: 26.6086, longitude: 37.9232 },
  "al bahah": { latitude: 20.0129, longitude: 41.4677 },
  الباحه: { latitude: 20.0129, longitude: 41.4677 },
  jazan: { latitude: 16.8892, longitude: 42.5511 },
  جازان: { latitude: 16.8892, longitude: 42.5511 },
  yanbu: { latitude: 24.0895, longitude: 38.0618 },
  ينبع: { latitude: 24.0895, longitude: 38.0618 },
  tabuk: { latitude: 28.3838, longitude: 36.555 },
  تبوك: { latitude: 28.3838, longitude: 36.555 },
  hail: { latitude: 27.5114, longitude: 41.7208 },
  حائل: { latitude: 27.5114, longitude: 41.7208 },
  qassim: { latitude: 26.326, longitude: 43.975 },
  القصيم: { latitude: 26.326, longitude: 43.975 },
  kuwait: { latitude: 29.3759, longitude: 47.9774 },
  الكويت: { latitude: 29.3759, longitude: 47.9774 },
  bahrain: { latitude: 26.2235, longitude: 50.5876 },
  البحرين: { latitude: 26.2235, longitude: 50.5876 },
  muscat: { latitude: 23.588, longitude: 58.3829 },
  مسقط: { latitude: 23.588, longitude: 58.3829 },
  salalah: { latitude: 17.0151, longitude: 54.0924 },
  صلاله: { latitude: 17.0151, longitude: 54.0924 },
  cairo: { latitude: 30.0444, longitude: 31.2357 },
  القاهره: { latitude: 30.0444, longitude: 31.2357 },
  "sharm el sheikh": { latitude: 27.9158, longitude: 34.33 },
  "شرم الشيخ": { latitude: 27.9158, longitude: 34.33 },
  paris: { latitude: 48.8566, longitude: 2.3522 },
  باريس: { latitude: 48.8566, longitude: 2.3522 },
  rome: { latitude: 41.9028, longitude: 12.4964 },
  روما: { latitude: 41.9028, longitude: 12.4964 },
  "kuala lumpur": { latitude: 3.139, longitude: 101.6869 },
  كوالالمبور: { latitude: 3.139, longitude: 101.6869 },
};

/** Read a server env var when the request runs. A direct process.env.NAME lookup can be frozen at build time. */
export function readServerEnv(name: string): string {
  const source = process["env"] as Record<string, string | undefined> | undefined;
  const value = source?.[name];
  return typeof value === "string" ? value.trim() : "";
}

function key(name: string): string {
  return readServerEnv(name);
}

function safeProviderError(error: unknown): string {
  if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) return "connection timed out";
  const raw = error instanceof Error ? error.message : "provider request failed";
  return raw.replace(/api_key=[^&\s]+/gi, "api_key=(hidden)").replace(/https?:\/\/\S+/g, "[url]").slice(0, 160);
}

const STAY_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HOTEL_CURRENCIES = new Set<OfferCurrency>(["SAR", "USD", "AED", "QAR", "GBP", "EUR", "TRY"]);

function riyadhToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function parseStayDate(value: string): string | null {
  if (!STAY_DATE.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return null;
  return value;
}

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

/** Check-in is today or later in Asia/Riyadh, and check-out is at least one night after it. */
export function normalizeStayDates(checkIn: string, checkOut: string, now = new Date()): { checkIn: string; checkOut: string } {
  const today = riyadhToday(now);
  let start = parseStayDate(checkIn);
  let end = parseStayDate(checkOut);
  if (!start || start < today) start = today;
  if (!end || end <= start) end = addDays(start, 1);
  return { checkIn: start, checkOut: end };
}

/** Google Hotels query without the API key. Ages under 1 are sent as 1, and children are omitted when there are none. */
export function googleHotelsParams(input: {
  city: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  childAges: number[];
  currency: string;
}): URLSearchParams {
  const dates = normalizeStayDates(input.checkIn, input.checkOut);
  const params = new URLSearchParams();
  params.set("engine", "google_hotels");
  const query = input.city.trim().replace(/\s+/g, " ");
  if (query) params.set("q", query);
  params.set("check_in_date", dates.checkIn);
  params.set("check_out_date", dates.checkOut);
  params.set("adults", String(Math.min(30, Math.max(1, Math.round(input.adults) || 1))));
  const ages = input.childAges
    .filter((age) => Number.isInteger(age) && age >= 0 && age <= 17)
    .slice(0, 10)
    .map((age) => Math.min(17, Math.max(1, age)));
  if (ages.length > 0) {
    params.set("children", String(ages.length));
    params.set("children_ages", ages.join(","));
  }
  const currency = input.currency.trim().toUpperCase();
  if (HOTEL_CURRENCIES.has(currency as OfferCurrency)) params.set("currency", currency);
  params.set("gl", "sa");
  params.set("hl", "ar");
  return params;
}

function redactProviderUrl(url: string): string {
  return url.replace(/([?&]api_key=)[^&]*/gi, "$1(hidden)");
}

function asCurrency(value: string | undefined): OfferCurrency {
  const upper = (value ?? "SAR").toUpperCase();
  return OFFER_CURRENCIES.has(upper as OfferCurrency) ? (upper as OfferCurrency) : "SAR";
}

function httpsImages(values: Array<string | undefined>): string[] {
  const unique: string[] = [];
  for (const value of values) {
    if (!value || !value.startsWith("https://") || unique.includes(value)) continue;
    unique.push(value);
  }
  return unique;
}

function slug(value: string): string {
  const text = value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
  return text.slice(0, 80) || "stay";
}

function stayTypeFrom(raw: string | undefined, name: string): StayType {
  const text = `${raw ?? ""} ${name}`.toLowerCase();
  if (text.includes("chalet") || text.includes("شاليه")) return "chalet";
  if (text.includes("resort") || text.includes("منتجع")) return "resort";
  if (text.includes("apartment") || text.includes("apart") || text.includes("شقق") || text.includes("serviced")) {
    return "apartment";
  }
  return "hotel";
}

function mapAmenities(values: string[] | undefined): Amenity[] {
  const found = new Set<Amenity>();
  for (const value of values ?? []) {
    const text = value.toLowerCase();
    if (text.includes("wi-fi") || text.includes("wifi") || text.includes("wireless")) found.add("wifi");
    if (text.includes("pool")) found.add("pool");
    if (text.includes("view")) found.add("view");
    if (text.includes("cancel")) found.add("freeCancellation");
    if (text.includes("parking")) found.add("parking");
    if (text.includes("breakfast")) found.add("breakfast");
    if (text.includes("kitchen")) found.add("kitchen");
    if (text.includes("beach")) found.add("beach");
    if (text.includes("gym") || text.includes("fitness")) found.add("gym");
    if (text.includes("family")) found.add("family");
  }
  return [...found];
}

function linkCurrency(currency: OfferCurrency): DisplayCurrency {
  return currency === "USD" || currency === "AED" ? currency : "SAR";
}

function offerFrom(input: {
  platform: Platform;
  currency: OfferCurrency;
  quote: StayQuote;
  rating: number;
  ratingScale: number;
  reviews: number;
  directOfferUrl?: string;
  /** True when this platform priced the searched dates itself. */
  datedAvailability?: boolean;
  name: string;
  city: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  childAges?: number[];
  nights: number;
  unitType?: StayType;
}): Offer {
  const quote = quoteFromStayAllIn(input.quote.totalStayAllIn, input.quote.nights, input.quote.taxesStay);
  const totalNightlyPrice = quote.totalStayAllIn / quote.nights;
  const baseNightlyPrice = quote.baseStay / quote.nights;
  const taxesAndFees = quote.taxesStay / quote.nights;
  const scale = input.ratingScale > 0 ? input.ratingScale : RATING_SCALE[input.platform];
  const safeRating = Math.max(0, input.rating);
  const bookingUrl = buildOfferRedirectUrl({
    platformId: input.platform,
    directOfferUrl: input.directOfferUrl,
    stayName: input.name,
    city: input.city,
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    guests: input.guests,
    adults: input.guests,
    childAges: input.childAges,
    currency: linkCurrency(input.currency),
    lang: "ar",
    unitType: input.unitType,
  });
  return {
    platform: input.platform,
    pricePerNight: totalNightlyPrice,
    totalPrice: totalNightlyPrice,
    baseNightlyPrice,
    taxesAndFees,
    totalNightlyPrice,
    priceBasis: "stay",
    quotedStayAllIn: quote.totalStayAllIn,
    quotedNights: quote.nights,
    datedAvailability: input.datedAvailability === true,
    currency: input.currency,
    taxesIncluded: true,
    originalRating: safeRating,
    ratingScale: scale,
    reviewCount: Math.max(0, Math.round(input.reviews)),
    normalizedRating: scale > 0 ? Math.round((Math.min(safeRating, scale) / scale) * 1000) / 10 : 0,
    bookingUrl,
    directOfferUrl: input.directOfferUrl,
    freeCancellation: false,
  };
}

function cityLabels(destination: string): { ar: string; en: string; cityId: string; country: UnifiedStay["country"]; countryCode: string; coordinates: { lat: number; lng: number } } {
  const known = knownCity(destination);
  if (known) {
    return {
      ar: known.city.ar,
      en: known.city.en,
      cityId: known.cityId,
      country: known.country,
      countryCode: known.countryCode,
      coordinates: known.coordinates,
    };
  }
  const label = destination.trim();
  return {
    ar: label,
    en: label,
    cityId: slug(label),
    country: { ar: "", en: "" },
    countryCode: "",
    coordinates: { lat: 0, lng: 0 },
  };
}

async function fetchJson(url: string, init: RequestInit, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
    if (!response.ok) {
      const body = await response.text();
      if (response.status === 400) {
        console.error("[hayez] provider 400", redactProviderUrl(url), body.replace(/api_key=[^&\s"]+/gi, "api_key=(hidden)").slice(0, 400));
      }
      let detail = `Stay provider responded ${response.status}`;
      try {
        const parsed = asRecord(JSON.parse(body));
        const message = asString(parsed?.error);
        if (message && !/api_key/i.test(message)) detail = message.slice(0, 160);
      } catch {
        // The provider body was not JSON.
      }
      throw new Error(detail);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return undefined;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function money(value: unknown): number | undefined {
  const record = asRecord(value);
  return asNumber(record?.value) ?? asNumber(record?.amount) ?? asNumber(value);
}

/** Booking all-in is `all_inclusive_amount`. Gross is pre-tax and is not added again. */
function readBookingStay(hotel: Record<string, unknown>, nights: number): StayQuote | null {
  const breakdown = asRecord(hotel.composite_price_breakdown);
  const allInclusive = money(breakdown?.all_inclusive_amount);
  const gross = money(breakdown?.gross_amount);
  const perNightGross = money(breakdown?.gross_amount_per_night);
  const excluded = money(breakdown?.excluded_amount);
  const minTotal = asNumber(hotel.min_total_price);

  if (allInclusive != null) {
    return readStayAllIn({
      nights,
      stayAllIn: allInclusive,
      stayBeforeTax: gross != null && gross <= allInclusive + 0.01 ? gross : undefined,
      nightlyBeforeTax: perNightGross,
    });
  }

  if (gross != null) {
    const stayAllIn = excluded != null ? roundMoney(gross + excluded) : gross;
    return readStayAllIn({
      nights,
      stayAllIn,
      stayBeforeTax: gross,
      nightlyBeforeTax: perNightGross,
    });
  }

  return readStayAllIn({
    nights,
    stayAllIn: minTotal,
    nightlyBeforeTax: perNightGross,
  });
}

/**
 * Amadeus `price.total` is the stay all-in. Taxes listed beside it are already inside that total.
 * When `total` matches the average nightly base, it is a nightly figure and is multiplied once.
 */
function readAmadeusStay(price: Record<string, unknown> | null, nights: number): StayQuote | null {
  if (!price) return null;
  const total = asNumber(price.total);
  const base = asNumber(price.base);
  const averageBase = asNumber(asRecord(asRecord(price.variations)?.average)?.base);
  const taxSum = asArray(price.taxes).reduce<number>((sum, tax) => sum + (asNumber(asRecord(tax)?.amount) ?? 0), 0);
  if (total == null || total <= 0) return null;

  const totalLooksNightly = averageBase != null && nights > 1 && total <= averageBase * 1.35;
  const baseLooksNightly =
    base != null &&
    nights > 1 &&
    (totalLooksNightly || (base * nights <= total * (totalLooksNightly ? nights : 1) * 1.05 && base * 1.5 < total));
  const stayAllIn = totalLooksNightly ? roundMoney(total * nights) : total;
  const stayBefore = base == null ? undefined : baseLooksNightly ? roundMoney(base * nights) : base;
  const stayTaxes = taxSum > 0 ? roundMoney(baseLooksNightly || totalLooksNightly ? taxSum * nights : taxSum) : 0;
  let taxesStay: number | undefined;
  if (stayBefore != null && stayTaxes > 0 && Math.abs(stayBefore + stayTaxes - stayAllIn) <= 1) {
    taxesStay = roundMoney(Math.min(stayAllIn, stayTaxes));
  } else if (stayBefore != null && stayBefore <= stayAllIn + 0.01) {
    taxesStay = roundMoney(stayAllIn - Math.min(stayBefore, stayAllIn));
  } else if (stayTaxes > 0 && stayTaxes < stayAllIn) {
    taxesStay = stayTaxes;
  }

  return readStayAllIn({ nights, stayAllIn, taxesStay });
}

function httpsUrl(value: unknown): string | undefined {
  const text = asString(value);
  return text.startsWith("https://") ? text : undefined;
}

function platformFromSource(source: string): Platform | null {
  const text = source.toLowerCase();
  if (!text || text.includes("google hotels") || text.includes("فنادق جوجل")) return null;
  if (text.includes("booking") || text.includes("بوكينج") || text.includes("بوكينغ")) return "booking";
  if (text.includes("agoda") || text.includes("أجودا") || text.includes("اجودا")) return "agoda";
  if (text.includes("airbnb") || text.includes("air bnb") || text.includes("إير بي") || text.includes("اير بي")) return "airbnb";
  if (text.includes("expedia") || text.includes("إكسبيديا") || text.includes("اكسبيديا")) return "expedia";
  if (text.includes("hotels.com") || text.includes("hotelscom") || text.includes("هوتيلز")) return "hotelscom";
  if (text.includes("vrbo")) return "vrbo";
  if (!text.includes("tripadvisor") && (text.includes("trip.com") || text.includes("تريب"))) return "trip";
  if (text.includes("almosafer") || text.includes("al mosafer") || text.includes("المسافر")) return "almosafer";
  if (text.includes("gathern") || text.includes("جاذر")) return "gathern";
  if (text.includes("marriott") || text.includes("ماريوت")) return "marriott";
  if (text.includes("hilton") || text.includes("هيلتون")) return "hilton";
  if (text.includes("ihg") || text.includes("holiday inn") || text.includes("هوليداي إن") || text.includes("هوليداي ان")) return "ihg";
  if (text.includes("accor") || text.includes("أكور") || text.includes("اكور")) return "accor";
  if (text.includes("hyatt") || text.includes("حياة") || text.includes("هايات")) return "hyatt";
  if (text.includes("wyndham")) return "wyndham";
  if (text.includes("radisson") || text.includes("راديسون")) return "radisson";
  if (text.includes("oyo")) return "oyo";
  if (text.includes("hostelworld")) return "hostelworld";
  return null;
}

function platformFromHost(raw: string): Platform | null {
  let host = "";
  try {
    host = new URL(raw).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
  const named: Array<[string, Platform]> = [
    ["booking.com", "booking"],
    ["agoda.com", "agoda"],
    ["airbnb.", "airbnb"],
    ["expedia.", "expedia"],
    ["hotels.com", "hotelscom"],
    ["vrbo.com", "vrbo"],
    ["trip.com", "trip"],
    ["almosafer.com", "almosafer"],
    ["gathern.co", "gathern"],
    ["marriott.com", "marriott"],
    ["hilton.com", "hilton"],
    ["ihg.com", "ihg"],
    ["accor.com", "accor"],
    ["hyatt.com", "hyatt"],
    ["wyndhamhotels.com", "wyndham"],
    ["radissonhotels.com", "radisson"],
    ["oyorooms.com", "oyo"],
    ["hostelworld.com", "hostelworld"],
  ];
  for (const [needle, platform] of named) {
    if (host === needle || host.endsWith(`.${needle}`) || host.includes(needle)) return platform;
  }
  return null;
}

/** SerpApi often wraps the real booking URL inside a Google click tracker. */
export function unwrapProviderLink(raw: string): string {
  let current = raw.trim();
  for (let depth = 0; depth < 3; depth += 1) {
    let url: URL;
    try {
      url = new URL(current);
    } catch {
      return current;
    }
    const host = url.hostname.toLowerCase();
    const wrapped =
      host === "google.com" ||
      host.endsWith(".google.com") ||
      host.includes("googleadservices") ||
      host.includes("googleusercontent");
    if (!wrapped) return current;
    let next = "";
    for (const key of ["pcurl", "adurl", "url", "q", "u", "redirect", "destination"]) {
      const value = url.searchParams.get(key)?.trim() ?? "";
      if (value.startsWith("https://") || value.startsWith("http://")) {
        next = value;
        break;
      }
    }
    if (!next || next === current) return current;
    current = next;
  }
  return current;
}

function providerLabel(value: string): string {
  const text = value.trim();
  if (!text || /^https?:\/\//i.test(text)) return "";
  return text;
}

function isGoogleHotelsLink(raw: string): boolean {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host !== "google.com" && !host.endsWith(".google.com")) return false;
    const path = url.pathname.toLowerCase();
    return path.includes("/travel/hotels") || path === "/hotels" || path.startsWith("/hotels/");
  } catch {
    return false;
  }
}

function specificHttps(raw: string): string | undefined {
  const text = raw.trim();
  if (!text.startsWith("https://")) return undefined;
  try {
    const url = new URL(text);
    const path = url.pathname.replace(/\/+$/, "");
    const meaningful = [...url.searchParams.keys()].some((key) => key !== "utm_source" && key !== "utm_medium");
    if ((path === "" || path === "/") && !meaningful) return undefined;
    return text;
  } catch {
    return undefined;
  }
}

/** Property page for this offer: the platform URL, otherwise a Google Hotels property URL. A bare click tracker is not a property page. */
function directTarget(platform: Platform, rawLink: string): string | undefined {
  const unwrapped = unwrapProviderLink(rawLink);
  if (specificHttps(unwrapped) && platformFromHost(unwrapped) === platform) return unwrapped;
  if (isGoogleHotelsLink(unwrapped)) return unwrapped;
  if (isGoogleHotelsLink(rawLink)) return rawLink;
  return undefined;
}

/** Real booking platform for one SerpApi price row. A Google tracker URL never wins over `source`. */
export function classifyProviderOffer(source: string, logo: string, link: string): { platform: Platform; directUrl?: string } | null {
  const platform = platformFromSource(providerLabel(source)) ?? platformFromSource(providerLabel(logo)) ?? platformFromHost(unwrapProviderLink(link));
  if (!platform) return null;
  return { platform, directUrl: directTarget(platform, link) };
}

/** Google Hotels entity page for this property, never a city search or another site's URL. */
function googlePropertyUrl(property: Record<string, unknown>): string | undefined {
  const link = httpsUrl(property.link);
  const token = asString(property.property_token);
  const googleProperty =
    Boolean(link) &&
    link!.includes("google.") &&
    (link!.includes("/entity/") || link!.includes("property_token=") || link!.includes("/travel/hotels"));
  if (googleProperty) return link;
  if (token) return `https://www.google.com/travel/hotels/entity/${encodeURIComponent(token)}`;
  return undefined;
}

function reviewCountOf(property: Record<string, unknown>): number {
  const nested = asRecord(property.reviews);
  return (
    asNumber(property.reviews) ??
    asNumber(property.reviews_count) ??
    asNumber(nested?.total) ??
    asNumber(nested?.count) ??
    0
  );
}

function offerLink(row: Record<string, unknown>): string | undefined {
  return (
    httpsUrl(row.link) ||
    httpsUrl(row.booking_link) ||
    httpsUrl(row.tracking_link) ||
    httpsUrl(row.directBookingUrl) ||
    httpsUrl(row.direct_booking_url)
  );
}

function isOutsideGoogle(raw: string): string | undefined {
  const unwrapped = specificHttps(unwrapProviderLink(raw));
  if (!unwrapped) return undefined;
  try {
    const host = new URL(unwrapped).hostname.toLowerCase().replace(/^www\./, "");
    if (
      host === "google.com" ||
      host.endsWith(".google.com") ||
      host.includes("googleadservices") ||
      host.includes("googleusercontent") ||
      host.includes("gstatic")
    ) {
      return undefined;
    }
    return unwrapped;
  } catch {
    return undefined;
  }
}

/** Direct booking URL for `platform` from a SerpApi property payload. Google hosts are skipped. */
export function externalOfferLink(property: Record<string, unknown>, platform: Platform): string | undefined {
  const rows = [...asArray(property.featured_prices), ...asArray(property.prices)];
  let anyExternal: string | undefined;
  for (const price of rows) {
    const row = asRecord(price);
    if (!row) continue;
    const source = asString(row.source);
    const logo = asString(row.logo) || asString(row.source_icon);
    const external = isOutsideGoogle(offerLink(row) ?? "");
    if (!external) continue;
    const classified =
      platformFromSource(providerLabel(source)) ?? platformFromSource(providerLabel(logo)) ?? platformFromHost(external);
    if (platform !== "googlehotels" && classified === platform) return external;
    if (!anyExternal && classified && classified !== "googlehotels") anyExternal = external;
  }
  return platform === "googlehotels" ? anyExternal : undefined;
}

function readPropertyToken(property: Record<string, unknown>): string | undefined {
  const token = asString(property.property_token);
  if (token) return token;
  const link = asString(property.link);
  const entity = /\/entity\/([^/?#]+)/.exec(link);
  if (!entity?.[1]) return undefined;
  try {
    return decodeURIComponent(entity[1]);
  } catch {
    return entity[1];
  }
}

/** Property-details lookup. Returns an off-Google link, or undefined when the key or token is missing or the call fails. */
export async function lookupExternalPlatformLink(input: {
  propertyToken: string;
  platform: Platform;
  propertyName: string;
  city: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  childAges: number[];
  currency: string;
}): Promise<string | undefined> {
  const apiKey = readServerEnv("SERPAPI_KEY");
  const propertyToken = input.propertyToken.trim();
  if (!apiKey || !propertyToken) return undefined;
  try {
    const params = googleHotelsParams({
      city: input.city,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      adults: input.adults,
      childAges: input.childAges,
      currency: input.currency,
    });
    const query = staySearchText(input.propertyName, input.city);
    if (query) params.set("q", query);
    params.set("property_token", propertyToken);
    const url = new URL("https://serpapi.com/search.json");
    params.forEach((value, name) => url.searchParams.set(name, value));
    url.searchParams.set("api_key", apiKey);
    const payload = asRecord(await fetchJson(url.toString(), { method: "GET" }, 6000));
    if (!payload || asString(payload.error)) return undefined;
    const nested = asRecord(payload.property);
    const prices = nested?.prices ?? payload.prices;
    const featured = nested?.featured_prices ?? payload.featured_prices;
    return externalOfferLink({ ...payload, ...(nested ?? {}), prices, featured_prices: featured }, input.platform);
  } catch {
    return undefined;
  }
}

export interface SerpPlatformPick {
  platform: Platform;
  direct?: string;
  quote: StayQuote;
  /** False when the figure is only the general property rate, not this platform's dated offer. */
  datedAvailability: boolean;
}

/** Cheapest documented offer per booking platform. Google Hotels is used only when no booking platform is present. */
export function selectSerpPlatforms(property: Record<string, unknown>, nights: number, fallback: StayQuote): SerpPlatformPick[] {
  const bestByPlatform = new Map<Platform, { direct?: string; quote: StayQuote }>();
  const consider = (platform: Platform, direct: string | undefined, rowQuote: StayQuote) => {
    const current = bestByPlatform.get(platform);
    if (!current || rowQuote.totalStayAllIn < current.quote.totalStayAllIn) {
      bestByPlatform.set(platform, { direct: direct ?? current?.direct, quote: rowQuote });
      return;
    }
    if (!current.direct && direct) bestByPlatform.set(platform, { direct, quote: current.quote });
  };
  const priceRows = [...asArray(property.prices), ...asArray(property.featured_prices)];
  for (const price of priceRows) {
    const row = asRecord(price);
    if (!row) continue;
    const source = asString(row.source);
    const logo = asString(row.logo) || asString(row.source_icon);
    const link = offerLink(row) ?? "";
    const classified = classifyProviderOffer(source, logo, link);
    if (!classified) continue;
    const nightlyRow = asRecord(row.rate_per_night);
    const totalRow = asRecord(row.total_rate);
    const rowQuote = readStayAllIn({
      nights,
      stayAllIn: asNumber(totalRow?.extracted_lowest),
      nightlyAllIn: asNumber(nightlyRow?.extracted_lowest),
      stayBeforeTax: asNumber(totalRow?.extracted_before_taxes_fees),
      nightlyBeforeTax: asNumber(nightlyRow?.extracted_before_taxes_fees),
    });
    if (!rowQuote) continue;
    consider(classified.platform, classified.directUrl, rowQuote);
  }
  const bookingPlatforms = [...bestByPlatform.keys()].filter((platform) => platform !== "googlehotels");
  const propertyUrl = googlePropertyUrl(property);
  if (bookingPlatforms.length === 0 && propertyUrl) consider("googlehotels", propertyUrl, fallback);
  if (bookingPlatforms.length === 0 && !bestByPlatform.has("googlehotels")) consider("googlehotels", undefined, fallback);
  const chosen = (bookingPlatforms.length > 0 ? bookingPlatforms : [...bestByPlatform.keys()]).sort((left, right) => {
    const leftPrice = bestByPlatform.get(left)?.quote.totalStayAllIn ?? Number.POSITIVE_INFINITY;
    const rightPrice = bestByPlatform.get(right)?.quote.totalStayAllIn ?? Number.POSITIVE_INFINITY;
    return leftPrice - rightPrice;
  });
  const propertyPage = googlePropertyUrl(property);
  const dated = bookingPlatforms.length > 0;
  return chosen.flatMap((platform) => {
    const picked = bestByPlatform.get(platform);
    if (!picked) return [];
    return [{ platform, direct: picked.direct ?? propertyPage, quote: picked.quote, datedAvailability: dated && platform !== "googlehotels" }];
  });
}

async function searchSerpApi(input: LiveQuery): Promise<UnifiedStay[]> {
  const params = googleHotelsParams(input);
  if (!params.get("q")) return [];
  const place = cityLabels(input.city);
  const stays: UnifiedStay[] = [];
  const seenStays = new Set<string>();
  let nextPageToken = "";

  for (let page = 0; page < MAX_RESULT_PAGES && stays.length < MIN_SEARCH_RESULTS; page += 1) {
  const url = new URL("https://serpapi.com/search.json");
  params.forEach((value, name) => url.searchParams.set(name, value));
  url.searchParams.set("api_key", key("SERPAPI_KEY"));
  if (nextPageToken) url.searchParams.set("next_page_token", nextPageToken);

  let payload: Record<string, unknown> | null;
  try {
    payload = asRecord(await fetchJson(url.toString(), { method: "GET" }, page === 0 ? 20000 : 12000));
  } catch (error) {
    if (stays.length > 0) break;
    throw error;
  }
  const providerError = asString(payload?.error);
  if (providerError) {
    if (stays.length > 0) break;
    throw new Error(providerError);
  }
  const properties = asArray(payload?.properties);
  const before = stays.length;

  for (const item of properties) {
    const property = asRecord(item);
    if (!property) continue;
    const name = asString(property.name);
    if (!name) continue;
    const nightly = asRecord(property.rate_per_night);
    const total = asRecord(property.total_rate);
    const quote = readStayAllIn({
      nights: input.nights,
      stayAllIn: asNumber(total?.extracted_lowest),
      nightlyAllIn: asNumber(nightly?.extracted_lowest),
      stayBeforeTax: asNumber(total?.extracted_before_taxes_fees),
      nightlyBeforeTax: asNumber(nightly?.extracted_before_taxes_fees),
    });
    if (!quote) continue;
    const images = httpsImages(
      asArray(property.images).flatMap((image) => {
        const record = asRecord(image);
        return [asString(record?.original_image), asString(record?.thumbnail)];
      }),
    );
    const rating = asNumber(property.overall_rating) ?? 0;
    const ratingScale = rating > 0 && rating <= 5 ? 5 : RATING_SCALE.googlehotels;
    const gps = asRecord(property.gps_coordinates);
    const stayId = `live-${slug(`${name}-${place.cityId}`)}`;
    if (seenStays.has(stayId)) continue;
    seenStays.add(stayId);
    const unitType = stayTypeFrom(asString(property.type), name);
    const reviewCount = reviewCountOf(property);
    const offers: Offer[] = selectSerpPlatforms(property, input.nights, quote).map((picked) =>
      offerFrom({
        platform: picked.platform,
        currency: input.currency,
        quote: picked.quote,
        rating,
        ratingScale,
        reviews: reviewCount,
        directOfferUrl: picked.direct,
        datedAvailability: picked.datedAvailability,
        name,
        city: place.en,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        guests: input.adults,
        childAges: input.childAges,
        nights: input.nights,
        unitType,
      }),
    );
    stays.push({
      id: stayId,
      name: { ar: name, en: name },
      type: unitType,
      country: place.country,
      countryCode: place.countryCode,
      city: { ar: place.ar, en: place.en },
      cityId: place.cityId,
      neighborhood: { ar: place.ar, en: place.en },
      coordinates: {
        lat: asNumber(gps?.latitude) ?? place.coordinates.lat,
        lng: asNumber(gps?.longitude) ?? place.coordinates.lng,
      },
      images,
      amenities: mapAmenities(asArray(property.amenities).map((amenity) => asString(amenity))),
      offers,
      googleReviews: [],
      propertyToken: readPropertyToken(property),
      maxGuests: Math.max(input.adults + input.childAges.length, 2),
      description: {
        ar: asString(property.description) || name,
        en: asString(property.description) || name,
      },
    });
    if (stays.length >= MIN_SEARCH_RESULTS) break;
  }

  nextPageToken =
    asString(asRecord(payload?.serpapi_pagination)?.next_page_token) ||
    asString(asRecord(payload?.pagination)?.next_page_token);
  if (!nextPageToken || stays.length === before) break;
  }

  return stays;
}

async function searchRapidApi(input: LiveQuery): Promise<UnifiedStay[]> {
  const headers = {
    "X-RapidAPI-Key": key("RAPIDAPI_KEY"),
    "X-RapidAPI-Host": "booking-com.p.rapidapi.com",
  };
  const locationsUrl = new URL("https://booking-com.p.rapidapi.com/v1/hotels/locations");
  locationsUrl.searchParams.set("name", input.city);
  locationsUrl.searchParams.set("locale", "en-us");
  const locationsPayload = await fetchJson(locationsUrl.toString(), { headers });
  const locations = asArray(asRecord(locationsPayload)?.result ?? locationsPayload);
  const location = locations.map(asRecord).find((item) => item && asString(item.dest_id));
  if (!location) return [];

  const searchUrl = new URL("https://booking-com.p.rapidapi.com/v1/hotels/search");
  searchUrl.searchParams.set("dest_id", asString(location.dest_id));
  searchUrl.searchParams.set("dest_type", asString(location.dest_type) || "city");
  searchUrl.searchParams.set("checkin_date", input.checkIn);
  searchUrl.searchParams.set("checkout_date", input.checkOut);
  searchUrl.searchParams.set("adults_number", String(input.adults));
  searchUrl.searchParams.set("children_number", String(input.childAges.length));
  if (input.childAges.length > 0) searchUrl.searchParams.set("children_ages", input.childAges.join(","));
  searchUrl.searchParams.set("room_number", "1");
  searchUrl.searchParams.set("locale", "en-us");
  searchUrl.searchParams.set("currency", input.currency);
  searchUrl.searchParams.set("units", "metric");
  searchUrl.searchParams.set("order_by", "popularity");
  searchUrl.searchParams.set("filter_by_currency", input.currency);
  const place = cityLabels(input.city);
  const stays: UnifiedStay[] = [];
  const seen = new Set<string>();

  for (let page = 0; page < MAX_RESULT_PAGES && stays.length < MIN_SEARCH_RESULTS; page += 1) {
  searchUrl.searchParams.set("page_number", String(page));
  let payload: Record<string, unknown> | null;
  try {
    payload = asRecord(await fetchJson(searchUrl.toString(), { headers }));
  } catch (error) {
    if (stays.length > 0) break;
    throw error;
  }
  const rows = asArray(payload?.result);
  if (rows.length === 0) break;
  const before = stays.length;

  for (const item of rows) {
    const hotel = asRecord(item);
    if (!hotel) continue;
    const name = asString(hotel.hotel_name) || asString(hotel.hotel_name_trans);
    if (!name) continue;
    const stayKey = slug(`${name}-${place.cityId}`);
    if (seen.has(stayKey)) continue;
    seen.add(stayKey);
    const quote = readBookingStay(hotel, input.nights);
    if (!quote) continue;
    const link = asString(hotel.url);
    const directOfferUrl = link.startsWith("https://www.booking.com") || link.startsWith("https://booking.com")
      ? link
      : link.startsWith("/hotel/")
        ? `https://www.booking.com${link}`
        : undefined;
    stays.push({
      id: `live-${slug(`${name}-${place.cityId}`)}`,
      name: { ar: name, en: name },
      type: stayTypeFrom(asString(hotel.accommodation_type_name), name),
      country: place.country,
      countryCode: place.countryCode,
      city: { ar: place.ar, en: place.en },
      cityId: place.cityId,
      neighborhood: { ar: asString(hotel.city) || place.ar, en: asString(hotel.city) || place.en },
      coordinates: {
        lat: asNumber(hotel.latitude) ?? place.coordinates.lat,
        lng: asNumber(hotel.longitude) ?? place.coordinates.lng,
      },
      images: httpsImages([asString(hotel.max_1440_photo_url), asString(hotel.main_photo_url)]),
      amenities: [],
      offers: [
        offerFrom({
          platform: "booking",
          currency: input.currency,
          quote,
          rating: asNumber(hotel.review_score) ?? 0,
          ratingScale: 10,
          reviews: asNumber(hotel.review_nr) ?? 0,
          directOfferUrl,
          datedAvailability: true,
          name,
          city: place.en,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          guests: input.adults,
          childAges: input.childAges,
          nights: input.nights,
          unitType: stayTypeFrom(asString(hotel.accommodation_type_name), name),
        }),
      ],
      googleReviews: [],
      maxGuests: Math.max(input.adults + input.childAges.length, 2),
      description: { ar: name, en: name },
    });
    if (stays.length >= MIN_SEARCH_RESULTS) break;
  }
  if (stays.length === before) break;
  }

  return stays;
}

async function amadeusToken(): Promise<string> {
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: key("AMADEUS_CLIENT_ID"),
    client_secret: key("AMADEUS_CLIENT_SECRET"),
  });
  const payload = asRecord(
    await fetchJson("https://api.amadeus.com/v1/security/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    }),
  );
  const token = asString(payload?.access_token);
  if (!token) throw new Error("Amadeus did not return a token");
  return token;
}

async function searchAmadeus(input: LiveQuery): Promise<UnifiedStay[]> {
  const token = await amadeusToken();
  const headers = { Authorization: `Bearer ${token}` };
  const normalized = normalizeText(input.city);
  const cityCode = CITY_CODES[normalized];
  const geo = CITY_GEO[normalized];
  const listUrl = new URL(
    cityCode
      ? "https://api.amadeus.com/v1/reference-data/locations/hotels/by-city"
      : "https://api.amadeus.com/v1/reference-data/locations/hotels/by-geocode",
  );
  if (cityCode) {
    listUrl.searchParams.set("cityCode", cityCode);
    listUrl.searchParams.set("radius", "20");
  } else if (geo) {
    listUrl.searchParams.set("latitude", String(geo.latitude));
    listUrl.searchParams.set("longitude", String(geo.longitude));
    listUrl.searchParams.set("radius", "8");
  } else {
    return [];
  }
  listUrl.searchParams.set("radiusUnit", "KM");
  listUrl.searchParams.set("hotelSource", "ALL");

  const listed = asRecord(await fetchJson(listUrl.toString(), { headers }));
  const hotelIds = asArray(listed?.data)
    .map((item) => asString(asRecord(item)?.hotelId))
    .filter(Boolean)
    .slice(0, MIN_SEARCH_RESULTS * MAX_RESULT_PAGES);
  if (hotelIds.length === 0) return [];

  const place = cityLabels(input.city);
  const stays: UnifiedStay[] = [];
  const seen = new Set<string>();

  for (let index = 0; index < hotelIds.length && stays.length < MIN_SEARCH_RESULTS; index += 20) {
  const offersUrl = new URL("https://api.amadeus.com/v3/shopping/hotel-offers");
  offersUrl.searchParams.set("hotelIds", hotelIds.slice(index, index + 20).join(","));
  offersUrl.searchParams.set("adults", String(input.adults));
  offersUrl.searchParams.set("checkInDate", input.checkIn);
  offersUrl.searchParams.set("checkOutDate", input.checkOut);
  offersUrl.searchParams.set("currency", input.currency);
  offersUrl.searchParams.set("bestRateOnly", "true");

  let offered: Record<string, unknown> | null;
  try {
    offered = asRecord(await fetchJson(offersUrl.toString(), { headers }));
  } catch (error) {
    if (stays.length > 0) break;
    throw error;
  }

  for (const item of asArray(offered?.data)) {
    const row = asRecord(item);
    const hotel = asRecord(row?.hotel);
    const offerRow = asRecord(asArray(row?.offers)[0]);
    const price = asRecord(offerRow?.price);
    const name = asString(hotel?.name);
    if (!name) continue;
    const stayKey = slug(`${name}-${place.cityId}`);
    if (seen.has(stayKey)) continue;
    seen.add(stayKey);
    const quote = readAmadeusStay(price, input.nights);
    if (!quote) continue;
    stays.push({
      id: `live-${slug(`${name}-${place.cityId}`)}`,
      name: { ar: name, en: name },
      type: "hotel",
      country: place.country,
      countryCode: place.countryCode,
      city: { ar: place.ar, en: place.en },
      cityId: place.cityId,
      neighborhood: { ar: place.ar, en: place.en },
      coordinates: {
        lat: asNumber(hotel?.latitude) ?? place.coordinates.lat,
        lng: asNumber(hotel?.longitude) ?? place.coordinates.lng,
      },
      images: [],
      amenities: [],
      offers: [
        offerFrom({
          platform: "booking",
          currency: asCurrency(asString(price?.currency) || input.currency),
          quote,
          rating: 0,
          ratingScale: 10,
          reviews: 0,
          datedAvailability: true,
          name,
          city: place.en,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          guests: input.adults,
          childAges: input.childAges,
          nights: input.nights,
          unitType: "hotel",
        }),
      ],
      googleReviews: [],
      maxGuests: Math.max(input.adults + input.childAges.length, 2),
      description: { ar: name, en: name },
    });
    if (stays.length >= MIN_SEARCH_RESULTS) break;
  }
  }

  return stays;
}

function liveProviderEnabled(): boolean {
  return Boolean(key("SERPAPI_KEY") || key("RAPIDAPI_KEY") || (key("AMADEUS_CLIENT_ID") && key("AMADEUS_CLIENT_SECRET")));
}

function partyAges(ages: number[] | undefined): number[] {
  return (ages ?? [])
    .filter((age) => Number.isInteger(age) && age >= 0 && age <= 17)
    .slice(0, 10)
    .sort((left, right) => left - right);
}

async function tryLive(input: LiveQuery): Promise<{ provider: Exclude<StayProviderId, "reference">; results: UnifiedStay[] } | { error: string } | null> {
  const attempts: Array<{ id: Exclude<StayProviderId, "reference">; enabled: boolean; run: () => Promise<UnifiedStay[]> }> = [
    { id: "serpapi", enabled: Boolean(key("SERPAPI_KEY")), run: () => searchSerpApi(input) },
    { id: "rapidapi", enabled: Boolean(key("RAPIDAPI_KEY")), run: () => searchRapidApi(input) },
    {
      id: "amadeus",
      enabled: Boolean(key("AMADEUS_CLIENT_ID") && key("AMADEUS_CLIENT_SECRET")),
      run: () => searchAmadeus(input),
    },
  ];
  const failures: string[] = [];

  for (const attempt of attempts) {
    if (!attempt.enabled) continue;
    try {
      const results = await attempt.run();
      if (results.length > 0) return { provider: attempt.id, results };
      failures.push(`${attempt.id}: empty response`);
    } catch (error) {
      failures.push(`${attempt.id}: ${safeProviderError(error)}`);
    }
  }
  return failures.length > 0 ? { error: failures.join(" | ") } : null;
}

function topUpSearchResults(city: string, stays: UnifiedStay[]): UnifiedStay[] {
  if (!city || stays.length >= MIN_SEARCH_RESULTS) return stays;
  const seen = new Set(stays.map((stay) => normalizeText(stay.name.en)));
  const filler = referenceStaysFor(city).filter((stay) => {
    const key = normalizeText(stay.name.en);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (filler.length === 0) return stays;
  return [...stays, ...filler].slice(0, MIN_SEARCH_RESULTS);
}

export async function loadStayCatalog(query: CatalogQuery): Promise<StayCatalog> {
  const stayDates = normalizeStayDates(query.checkIn ?? "", query.checkOut ?? "");
  const checkIn = stayDates.checkIn;
  const checkOut = stayDates.checkOut;
  const nights = nightsBetween(checkIn, checkOut);
  const adults = Math.min(30, Math.max(1, Math.round(query.adults ?? query.guests ?? 2) || 2));
  const childAges = partyAges(query.childAges);
  const city = query.destination?.trim() ?? "";
  const currency = asCurrency(query.currency);
  const serpApiEnabled = key("SERPAPI_KEY").length > 0;
  const enabled = liveProviderEnabled();
  const cacheKey = liveSearchKey({ city, checkIn, checkOut, adults, childAges, currency });

  if (city && enabled) {
    const cached = readLiveCache(cacheKey);
    if (cached) return cached;
    const live = await tryLive({ city, checkIn, checkOut, adults, childAges, currency, nights });
    if (live && "results" in live) {
      const results = topUpSearchResults(city, live.results);
      const catalog: StayCatalog = {
        mode: "live",
        provider: live.provider,
        liveStatus: "live",
        nights,
        count: results.length,
        results,
        serpApiEnabled,
        checkIn,
        checkOut,
      };
      writeLiveCache(cacheKey, catalog);
      return catalog;
    }
    const results = topUpSearchResults(city, referenceStaysFor(city));
    return {
      mode: "reference",
      provider: "reference",
      liveStatus: "unavailable",
      liveError: live && "error" in live ? live.error : "live provider returned no result",
      nights,
      count: results.length,
      results,
      serpApiEnabled,
      checkIn,
      checkOut,
    };
  }

  const results = topUpSearchResults(city, referenceStaysFor(city));
  return {
    mode: "reference",
    provider: "reference",
    liveStatus: "disabled",
    nights,
    count: results.length,
    results,
    serpApiEnabled,
    checkIn,
    checkOut,
  };
}
