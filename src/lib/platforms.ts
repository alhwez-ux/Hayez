import type { Platform, StayType } from "./types";

export type PlatformCategory = "ota" | "local_chalets" | "metasearch" | "hotel_chain";
export type PlatformRegion = "saudi_gulf" | "global";

export interface PlatformRecord {
  id: Platform;
  nameAr: string;
  nameEn: string;
  category: PlatformCategory;
  supportedTypes: readonly StayType[];
  region: PlatformRegion;
  /** Light badge background. */
  brandColor: string;
  /** Saturated dot color for filter chips and offer rows. */
  accent: string;
  baseUrl: string;
  ratingScale: 5 | 10;
  searchPath: string;
}

const hotel: StayType[] = ["hotel"];
const hotelResort: StayType[] = ["hotel", "resort"];
const hotelApartmentResort: StayType[] = ["hotel", "apartment", "resort"];
const allTypes: StayType[] = ["hotel", "apartment", "chalet", "resort"];

export const PLATFORMS: readonly PlatformRecord[] = [
  {
    id: "booking",
    nameAr: "بوكينج",
    nameEn: "Booking.com",
    category: "ota",
    supportedTypes: allTypes,
    region: "global",
    brandColor: "#D6E6FA",
    accent: "#003B95",
    baseUrl: "https://www.booking.com",
    ratingScale: 10,
    searchPath: "https://www.booking.com/searchresults.html?ss={q}",
  },
  {
    id: "agoda",
    nameAr: "أجودا",
    nameEn: "Agoda",
    category: "ota",
    supportedTypes: hotelApartmentResort,
    region: "global",
    brandColor: "#FAD6E4",
    accent: "#E12D6A",
    baseUrl: "https://www.agoda.com",
    ratingScale: 10,
    searchPath: "https://www.agoda.com/search?q={q}",
  },
  {
    id: "airbnb",
    nameAr: "إير بي إن بي",
    nameEn: "Airbnb",
    category: "ota",
    supportedTypes: allTypes,
    region: "global",
    brandColor: "#FFE0E1",
    accent: "#FF5A5F",
    baseUrl: "https://www.airbnb.com",
    ratingScale: 5,
    searchPath: "https://www.airbnb.com/s/{q}/homes",
  },
  {
    id: "expedia",
    nameAr: "إكسبيديا",
    nameEn: "Expedia",
    category: "ota",
    supportedTypes: hotelApartmentResort,
    region: "global",
    brandColor: "#FDEFC7",
    accent: "#C49212",
    baseUrl: "https://www.expedia.com",
    ratingScale: 10,
    searchPath: "https://www.expedia.com/Hotel-Search?destination={q}",
  },
  {
    id: "hotelscom",
    nameAr: "هوتيلز دوت كوم",
    nameEn: "Hotels.com",
    category: "ota",
    supportedTypes: hotelResort,
    region: "global",
    brandColor: "#F8D4D4",
    accent: "#D32F2F",
    baseUrl: "https://www.hotels.com",
    ratingScale: 10,
    searchPath: "https://www.hotels.com/Hotel-Search?destination={q}",
  },
  {
    id: "vrbo",
    nameAr: "فيربو",
    nameEn: "Vrbo",
    category: "ota",
    supportedTypes: ["apartment", "chalet"],
    region: "global",
    brandColor: "#D9E4FA",
    accent: "#1E4FBF",
    baseUrl: "https://www.vrbo.com",
    ratingScale: 5,
    searchPath: "https://www.vrbo.com/search?destination={q}",
  },
  {
    id: "trip",
    nameAr: "تريب دوت كوم",
    nameEn: "Trip.com",
    category: "ota",
    supportedTypes: hotelApartmentResort,
    region: "global",
    brandColor: "#D6E7FF",
    accent: "#287DFA",
    baseUrl: "https://www.trip.com",
    ratingScale: 10,
    searchPath: "https://www.trip.com/hotels/list?searchWord={q}",
  },
  {
    id: "oyo",
    nameAr: "أويو",
    nameEn: "OYO",
    category: "ota",
    supportedTypes: hotel,
    region: "global",
    brandColor: "#FBD6D3",
    accent: "#EE2E24",
    baseUrl: "https://www.oyorooms.com",
    ratingScale: 10,
    searchPath: "https://www.oyorooms.com/search?location={q}",
  },
  {
    id: "hostelworld",
    nameAr: "هوستل وورلد",
    nameEn: "Hostelworld",
    category: "ota",
    supportedTypes: hotel,
    region: "global",
    brandColor: "#FDE1D4",
    accent: "#F25B27",
    baseUrl: "https://www.hostelworld.com",
    ratingScale: 10,
    searchPath: "https://www.hostelworld.com/s?q={q}",
  },
  {
    id: "plumguide",
    nameAr: "بلام جايد",
    nameEn: "Plum Guide",
    category: "ota",
    supportedTypes: ["apartment", "chalet"],
    region: "global",
    brandColor: "#E6DDF5",
    accent: "#6B4C9A",
    baseUrl: "https://www.plumguide.com",
    ratingScale: 5,
    searchPath: "https://www.plumguide.com/search?query={q}",
  },
  {
    id: "sonder",
    nameAr: "سوندر",
    nameEn: "Sonder",
    category: "ota",
    supportedTypes: ["hotel", "apartment"],
    region: "global",
    brandColor: "#E8E8E8",
    accent: "#1A1A1A",
    baseUrl: "https://www.sonder.com",
    ratingScale: 10,
    searchPath: "https://www.sonder.com/search?query={q}",
  },
  {
    id: "gathern",
    nameAr: "جاذر إن",
    nameEn: "Gathern",
    category: "local_chalets",
    supportedTypes: ["chalet", "apartment"],
    region: "saudi_gulf",
    brandColor: "#D4F0E0",
    accent: "#1F8F52",
    baseUrl: "https://gathern.co",
    ratingScale: 10,
    searchPath: "https://gathern.co/?q={q}",
  },
  {
    id: "bedinroom",
    nameAr: "بيد إن روم",
    nameEn: "bedinroom",
    category: "local_chalets",
    supportedTypes: ["hotel", "apartment"],
    region: "saudi_gulf",
    brandColor: "#DDE2F5",
    accent: "#3E4C86",
    baseUrl: "https://www.bedinroom.com",
    ratingScale: 10,
    searchPath: "https://www.bedinroom.com/?q={q}",
  },
  {
    id: "tarhal",
    nameAr: "ترحال",
    nameEn: "Tyrhal",
    category: "local_chalets",
    supportedTypes: ["chalet", "apartment", "resort"],
    region: "saudi_gulf",
    brandColor: "#F8E7CF",
    accent: "#C4842A",
    baseUrl: "https://tyrhal.com",
    ratingScale: 5,
    searchPath: "https://tyrhal.com/?q={q}",
  },
  {
    id: "almosafer",
    nameAr: "المسافر",
    nameEn: "Almosafer",
    category: "local_chalets",
    supportedTypes: ["hotel", "apartment"],
    region: "saudi_gulf",
    brandColor: "#E6D9FB",
    accent: "#6C2BD9",
    baseUrl: "https://www.almosafer.com",
    ratingScale: 10,
    searchPath: "https://www.almosafer.com/en/hotels?q={q}",
  },
  {
    id: "almatar",
    nameAr: "المطار",
    nameEn: "Almatar",
    category: "local_chalets",
    supportedTypes: ["hotel", "apartment"],
    region: "saudi_gulf",
    brandColor: "#D2F3F1",
    accent: "#0E8F8A",
    baseUrl: "https://www.almatar.com",
    ratingScale: 10,
    searchPath: "https://www.almatar.com/en/hotels?q={q}",
  },
  {
    id: "nusuk",
    nameAr: "نسك",
    nameEn: "Nusuk",
    category: "local_chalets",
    supportedTypes: hotel,
    region: "saudi_gulf",
    brandColor: "#D5F0E6",
    accent: "#0B6B4F",
    baseUrl: "https://www.nusuk.sa",
    ratingScale: 10,
    searchPath: "https://www.nusuk.sa/?q={q}",
  },
  {
    id: "estraha",
    nameAr: "استراحة",
    nameEn: "Estraha",
    category: "local_chalets",
    supportedTypes: ["chalet", "apartment"],
    region: "saudi_gulf",
    brandColor: "#D9F2E3",
    accent: "#2F7D4A",
    baseUrl: "https://www.estraha.com",
    ratingScale: 10,
    searchPath: "https://www.estraha.com/property-listing?q={q}",
  },
  {
    id: "trivago",
    nameAr: "تريفاجو",
    nameEn: "Trivago",
    category: "metasearch",
    supportedTypes: hotel,
    region: "global",
    brandColor: "#D3EEF8",
    accent: "#007FAD",
    baseUrl: "https://www.trivago.com",
    ratingScale: 10,
    searchPath: "https://www.trivago.com/en-US/srl?search={q}",
  },
  {
    id: "googlehotels",
    nameAr: "فنادق جوجل",
    nameEn: "Google Hotels",
    category: "metasearch",
    supportedTypes: hotel,
    region: "global",
    brandColor: "#D6E6FC",
    accent: "#1A73E8",
    baseUrl: "https://www.google.com/travel/hotels",
    ratingScale: 10,
    searchPath: "https://www.google.com/travel/hotels?q={q}",
  },
  {
    id: "wego",
    nameAr: "ويجو",
    nameEn: "Wego",
    category: "metasearch",
    supportedTypes: hotel,
    region: "global",
    brandColor: "#D4F7F4",
    accent: "#0E9B92",
    baseUrl: "https://www.wego.com",
    ratingScale: 10,
    searchPath: "https://www.wego.com/hotels?q={q}",
  },
  {
    id: "skyscanner",
    nameAr: "سكاي سكانر للفنادق",
    nameEn: "Skyscanner Hotels",
    category: "metasearch",
    supportedTypes: hotel,
    region: "global",
    brandColor: "#D6E7FB",
    accent: "#0770E3",
    baseUrl: "https://www.skyscanner.com",
    ratingScale: 10,
    searchPath: "https://www.skyscanner.com/hotels?q={q}",
  },
  {
    id: "kayak",
    nameAr: "كاياك",
    nameEn: "Kayak",
    category: "metasearch",
    supportedTypes: hotel,
    region: "global",
    brandColor: "#FFE4D2",
    accent: "#FF690F",
    baseUrl: "https://www.kayak.com",
    ratingScale: 10,
    searchPath: "https://www.kayak.com/hotels?q={q}",
  },
  {
    id: "momondo",
    nameAr: "موموندو",
    nameEn: "Momondo",
    category: "metasearch",
    supportedTypes: hotel,
    region: "global",
    brandColor: "#E4DEFF",
    accent: "#6B4EFF",
    baseUrl: "https://www.momondo.com",
    ratingScale: 10,
    searchPath: "https://www.momondo.com/hotels?q={q}",
  },
  {
    id: "marriott",
    nameAr: "ماريوت بونفوي",
    nameEn: "Marriott Bonvoy",
    category: "hotel_chain",
    supportedTypes: hotelResort,
    region: "global",
    brandColor: "#F3D5E0",
    accent: "#8B1E3F",
    baseUrl: "https://www.marriott.com",
    ratingScale: 10,
    searchPath: "https://www.marriott.com/search/default.mi?destinationAddress={q}",
  },
  {
    id: "hilton",
    nameAr: "هيلتون أونرز",
    nameEn: "Hilton Honors",
    category: "hotel_chain",
    supportedTypes: hotelResort,
    region: "global",
    brandColor: "#D6E4F8",
    accent: "#0C4DA2",
    baseUrl: "https://www.hilton.com",
    ratingScale: 10,
    searchPath: "https://www.hilton.com/en/locations/?query={q}",
  },
  {
    id: "ihg",
    nameAr: "إنتركونتيننتال / هوليداي إن",
    nameEn: "IHG One Rewards",
    category: "hotel_chain",
    supportedTypes: hotelResort,
    region: "global",
    brandColor: "#FBE3D0",
    accent: "#E87722",
    baseUrl: "https://www.ihg.com",
    ratingScale: 10,
    searchPath: "https://www.ihg.com/hotels/gb/en/find-hotels/hotel/list?qDest={q}",
  },
  {
    id: "accor",
    nameAr: "أكور / سوفيتيل / نوفوتيل",
    nameEn: "Accor ALL",
    category: "hotel_chain",
    supportedTypes: hotelResort,
    region: "global",
    brandColor: "#D9DEEA",
    accent: "#1E2A4A",
    baseUrl: "https://all.accor.com",
    ratingScale: 10,
    searchPath: "https://all.accor.com/a/en/destination.html?destination={q}",
  },
  {
    id: "hyatt",
    nameAr: "حياة",
    nameEn: "World of Hyatt",
    category: "hotel_chain",
    supportedTypes: hotelResort,
    region: "global",
    brandColor: "#F3EBDF",
    accent: "#8C7355",
    baseUrl: "https://www.hyatt.com",
    ratingScale: 10,
    searchPath: "https://www.hyatt.com/search?q={q}",
  },
  {
    id: "wyndham",
    nameAr: "ويندهام",
    nameEn: "Wyndham Rewards",
    category: "hotel_chain",
    supportedTypes: hotelResort,
    region: "global",
    brandColor: "#D6E6F8",
    accent: "#0057B8",
    baseUrl: "https://www.wyndhamhotels.com",
    ratingScale: 10,
    searchPath: "https://www.wyndhamhotels.com/search?q={q}",
  },
  {
    id: "radisson",
    nameAr: "راديسون",
    nameEn: "Radisson Hotels",
    category: "hotel_chain",
    supportedTypes: hotelResort,
    region: "global",
    brandColor: "#F8D4DA",
    accent: "#C8102E",
    baseUrl: "https://www.radissonhotels.com",
    ratingScale: 10,
    searchPath: "https://www.radissonhotels.com/en-us/search?q={q}",
  },
];

type Covered = (typeof PLATFORMS)[number]["id"];
type MissingPlatform = Exclude<Platform, Covered>;
const platformCoverage: MissingPlatform extends never ? true : MissingPlatform = true;
void platformCoverage;

const BY_ID = Object.fromEntries(PLATFORMS.map((item) => [item.id, item])) as Record<Platform, PlatformRecord>;

export function platformById(id: Platform): PlatformRecord {
  return BY_ID[id];
}

export const RATING_SCALE: Record<Platform, number> = Object.fromEntries(
  PLATFORMS.map((item) => [item.id, item.ratingScale]),
) as Record<Platform, number>;

export const PLATFORM_META: Record<Platform, { ar: string; en: string; color: string }> = Object.fromEntries(
  PLATFORMS.map((item) => [item.id, { ar: item.nameAr, en: item.nameEn, color: item.accent }]),
) as Record<Platform, { ar: string; en: string; color: string }>;

export const PLATFORM_ORDER: Platform[] = PLATFORMS.map((item) => item.id);

const STAY_CATEGORIES = new Set<PlatformCategory>(["ota", "local_chalets", "metasearch", "hotel_chain"]);

/** Every stay platform and stay metasearch engine. Flights and transit stay out. */
export const STAY_PLATFORMS: readonly PlatformRecord[] = PLATFORMS.filter((item) => STAY_CATEGORIES.has(item.category));

export const STAY_PLATFORM_IDS: Platform[] = STAY_PLATFORMS.map((item) => item.id);

export interface ListingTarget {
  name: string;
  city: string;
  listingKey: string;
}

const DESTINATION_KEYS = ["ss", "q", "destination", "query", "search", "searchWord", "location", "destinationAddress", "qDest", "search_keywords"];

function hasStayQuery(url: URL): boolean {
  if (DESTINATION_KEYS.some((key) => (url.searchParams.get(key) ?? "").trim().length > 1)) return true;
  return url.pathname
    .split("/")
    .filter(Boolean)
    .some((part) => {
      const text = decodeURIComponent(part);
      return text.length > 2 && !["s", "homes", "hotels", "en", "en-us", "en-gb", "search", "hotel-search", "a"].includes(text.toLowerCase());
    });
}

function isBareOrigin(url: URL, baseUrl: string): boolean {
  const base = new URL(baseUrl);
  const path = url.pathname.replace(/\/+$/, "");
  return url.origin === base.origin && (path === "" || path === base.pathname.replace(/\/+$/, "")) && !hasStayQuery(url);
}

function fillPattern(pattern: string, queryText: string, listingKey: string): URL {
  return new URL(pattern.replaceAll("{q}", encodeURIComponent(queryText)).replaceAll("{key}", encodeURIComponent(listingKey)));
}

/**
 * Listing-level handoff. Opens that platform's public search/details for this stay,
 * never the marketing homepage.
 */
export function listingUrl(platform: Platform, target: ListingTarget): string {
  const record = BY_ID[platform];
  const name = target.name.trim();
  const city = target.city.trim();
  const listingKey = target.listingKey.trim() || [name, city, platform].filter(Boolean).join("-");
  const queryText = [name, city].filter(Boolean).join(" ") || listingKey;
  let url = fillPattern(record.searchPath, queryText, listingKey);
  if (!hasStayQuery(url) || isBareOrigin(url, record.baseUrl)) {
    url = fillPattern(record.searchPath, queryText, listingKey);
    if (!hasStayQuery(url)) url.searchParams.set("q", queryText);
  }
  if (!hasStayQuery(url) || isBareOrigin(url, record.baseUrl)) {
    url = new URL("/search", record.baseUrl.endsWith("/") ? record.baseUrl : `${record.baseUrl}/`);
    url.searchParams.set("q", queryText);
  }
  url.searchParams.set("hayez_listing", listingKey);
  url.searchParams.set("utm_source", "hayez");
  url.searchParams.set("utm_medium", "comparison");
  return url.toString();
}

/** @deprecated Prefer `listingUrl` so the handoff names the stay and city. */
export function platformSearchUrl(platform: Platform, query: string): string {
  const text = query.trim();
  return listingUrl(platform, { name: text, city: "", listingKey: text || platform });
}
