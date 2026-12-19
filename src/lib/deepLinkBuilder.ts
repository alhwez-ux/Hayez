import { attachAffiliate } from "@/config/affiliates";
import { PLATFORM_ORDER, platformById } from "./platforms";
import type { DisplayCurrency, Locale, Platform } from "./types";

export interface OfferRedirectParams {
  platformId: Platform;
  /** Real property URL on the platform host, when one exists. */
  directOfferUrl?: string;
  stayName: string;
  city: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  /** Adults when the search split them from children. Falls back to `guests`. */
  adults?: number;
  childAges?: number[];
  rooms?: number;
  currency: DisplayCurrency;
  lang: Locale;
  /** Optional stay type for local chalet search, such as Gathern. */
  unitType?: string;
  /** Click id stored with the booking log and, when an affiliate slot is on, sent as the platform tracking param. */
  clickId?: string;
  /** Alias of clickId used by callers that already speak in sub-id terms. */
  subId?: string;
}

function hostsMatch(candidate: string, official: string): boolean {
  const strip = (host: string) => host.toLowerCase().replace(/^www\./, "");
  const left = strip(candidate);
  const right = strip(official);
  return left === right || left.endsWith(`.${right}`);
}

function isExampleHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "example.com" || host.endsWith(".example.com");
}

function isOriginOnly(url: URL): boolean {
  const path = url.pathname.replace(/\/+$/, "");
  const meaningful = [...url.searchParams.keys()].some((key) => key !== "utm_source" && key !== "utm_medium");
  return (path === "" || path === "/") && !meaningful;
}

function finish(url: URL, params: OfferRedirectParams): string {
  url.searchParams.set("utm_source", "hayez");
  url.searchParams.set("utm_medium", "comparison");
  if (url.protocol !== "https:") throw new Error("Hayez refused a non-https booking link.");
  if (isExampleHost(url.hostname)) throw new Error("Hayez refused an example.com booking link.");
  if (isOriginOnly(url)) throw new Error("Hayez refused a homepage booking link.");
  const trackingId = params.clickId?.trim() || params.subId?.trim();
  attachAffiliate(url, params.platformId, trackingId);
  return url.toString();
}

function adults(guests: number): string {
  return String(Math.max(1, Math.round(guests) || 1));
}

function bookingParty(params: OfferRedirectParams): { adults: string; children: string; rooms: string; ages: number[] } {
  const adultCount = Math.min(30, Math.max(1, Math.round(params.adults ?? params.guests) || 1));
  const ages = (params.childAges ?? [])
    .filter((age) => Number.isInteger(age) && age >= 0 && age <= 17)
    .slice(0, 10);
  const rooms = Math.min(adultCount, 30, Math.max(1, Math.round(params.rooms ?? 1) || 1));
  return { adults: String(adultCount), children: String(ages.length), rooms: String(rooms), ages };
}

function applyBookingParty(url: URL, params: OfferRedirectParams) {
  const party = bookingParty(params);
  url.searchParams.set("group_adults", party.adults);
  url.searchParams.set("group_children", party.children);
  url.searchParams.set("no_rooms", party.rooms);
  url.searchParams.delete("age");
  for (const age of party.ages) url.searchParams.append("age", String(age));
}

function stayNights(checkIn: string, checkOut: string): number {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 1;
  return Math.min(30, Math.round((end - start) / 86_400_000));
}

function varint(value: number): number[] {
  const bytes: number[] = [];
  let rest = value >>> 0;
  while (rest > 127) {
    bytes.push((rest & 0x7f) | 0x80);
    rest >>>= 7;
  }
  bytes.push(rest);
  return bytes;
}

function protoVarint(field: number, value: number): number[] {
  return [(field << 3) | 0, ...varint(value)];
}

function protoBytes(field: number, payload: number[]): number[] {
  return [(field << 3) | 2, ...varint(payload.length), ...payload];
}

function protoText(field: number, value: string): number[] {
  return protoBytes(field, [...value].map((char) => char.charCodeAt(0) & 0xff));
}

function bytesToBase64(bytes: number[]): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=+$/, "");
}

/** Google Hotels reads the stay from `ts`, not from checkin/checkout. */
function googleHotelsTs(params: OfferRedirectParams): string | null {
  const checkIn = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.checkIn);
  const checkOut = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.checkOut);
  if (!checkIn || !checkOut) return null;
  const nights = stayNights(params.checkIn, params.checkOut);
  const party = bookingParty(params);
  const checkInDate = [
    ...protoVarint(1, Number(checkIn[1])),
    ...protoVarint(2, Number(checkIn[2])),
    ...protoVarint(3, Number(checkIn[3])),
  ];
  const checkOutDate = [
    ...protoVarint(1, Number(checkOut[1])),
    ...protoVarint(2, Number(checkOut[2])),
    ...protoVarint(3, Number(checkOut[3])),
  ];
  const stay = [
    ...protoBytes(1, checkInDate),
    ...protoBytes(2, checkOutDate),
    ...protoVarint(3, nights),
  ];
  const stayContainer = [...protoBytes(2, stay), ...protoBytes(6, protoVarint(1, 1))];
  const search = [...protoBytes(1, protoBytes(3, [])), ...protoBytes(2, stayContainer)];
  const travelerEntries: number[][] = [];
  for (let adult = 0; adult < Number(party.adults); adult += 1) {
    travelerEntries.push(protoBytes(1, protoVarint(1, 3)));
  }
  for (const age of party.ages) {
    travelerEntries.push(protoBytes(1, [...protoVarint(1, 2), ...protoVarint(2, age)]));
  }
  const travelers = [...travelerEntries.flat(), ...protoVarint(2, 1)];
  const filters = [...protoBytes(1, protoText(7, params.currency)), ...protoBytes(3, [])];
  const message = [
    ...protoVarint(1, 1),
    ...protoBytes(2, travelers.flat()),
    ...protoBytes(3, search),
    ...protoBytes(5, filters),
  ];
  return bytesToBase64(message.flat());
}

function isGoogleStayUrl(url: URL): boolean {
  if (!isGoogleHost(url.hostname)) return false;
  return /\/travel\/hotels|\/travel\/search|\/hotels/.test(url.pathname);
}

function isGoogleHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  return host === "google.com" || host.endsWith(".google.com");
}

function isGoogleHotelsPath(url: URL): boolean {
  if (!isGoogleHost(url.hostname)) return false;
  const path = url.pathname.toLowerCase();
  return path.includes("/travel/hotels") || path === "/hotels" || path.startsWith("/hotels/");
}

function locksGoogleProperty(url: URL): boolean {
  const path = url.pathname.toLowerCase();
  return path.includes("/entity/") || path.includes("/place/") || url.searchParams.has("property_token");
}

/** Writes the selected stay onto a Google Hotels or Google Travel URL, replacing a one-night `ts`. */
function applyGoogleHotelsStay(url: URL, params: OfferRedirectParams) {
  const party = bookingParty(params);
  const query = stayText(params);
  if (query && !locksGoogleProperty(url) && !url.searchParams.get("q")) url.searchParams.set("q", query);
  url.searchParams.set("checkin", params.checkIn);
  url.searchParams.set("checkout", params.checkOut);
  url.searchParams.set("dates", `${params.checkIn},${params.checkOut}`);
  url.searchParams.set("adults", party.adults);
  url.searchParams.set("children", party.children);
  url.searchParams.delete("child_ages");
  if (party.ages.length > 0) url.searchParams.set("child_ages", party.ages.join(","));
  url.searchParams.set("hl", langCode(params.lang, "short"));
  url.searchParams.set("curr", params.currency);
  const ts = googleHotelsTs(params);
  if (ts) url.searchParams.set("ts", ts);
}

function setChildAges(url: URL, key: string, ages: number[]) {
  url.searchParams.delete(key);
  if (ages.length > 0) url.searchParams.set(key, ages.join(","));
}

function cleanStayText(value: string): string {
  return value
    .replace(/[,،;|•·/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Property name and city, each word once, with no comma or repeated token. */
export function staySearchText(name: string, city: string): string {
  const seen = new Set<string>();
  const words: string[] = [];
  for (const word of `${cleanStayText(name)} ${cleanStayText(city)}`.split(" ").filter(Boolean)) {
    const key = word.toLocaleLowerCase("ar");
    if (seen.has(key)) continue;
    seen.add(key);
    words.push(word);
  }
  return words.join(" ");
}

function stayText(params: OfferRedirectParams): string {
  return staySearchText(params.stayName, params.city);
}

const STAY_DATE = /^\d{4}-\d{2}-\d{2}$/;

function riyadhToday(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function addStayDay(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

/** A past or missing check-in becomes today in Asia/Riyadh, and check-out stays at least one night later. */
function shiftPastStay(params: OfferRedirectParams, now = new Date()): OfferRedirectParams {
  const today = riyadhToday(now);
  let checkIn = STAY_DATE.test(params.checkIn) ? params.checkIn : today;
  let checkOut = STAY_DATE.test(params.checkOut) ? params.checkOut : "";
  if (checkIn < today) checkIn = today;
  if (!checkOut || checkOut <= checkIn) checkOut = addStayDay(checkIn);
  if (checkIn === params.checkIn && checkOut === params.checkOut) return params;
  return { ...params, checkIn, checkOut };
}

function langCode(lang: Locale, style: "short" | "booking" | "agoda"): string {
  if (style === "booking") return lang === "ar" ? "ar" : "en-us";
  if (style === "agoda") return lang === "ar" ? "ar-sa" : "en-us";
  return lang === "ar" ? "ar" : "en";
}

function readHttps(raw: string | undefined): URL | null {
  if (!raw || !raw.trim()) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || isExampleHost(url.hostname) || isOriginOnly(url)) return null;
  return url;
}

function isPlatformHost(platform: Platform, url: URL): boolean {
  return hostsMatch(url.hostname, new URL(platformById(platform).baseUrl).hostname);
}

/** The built link opens Google Hotels, not the booking platform itself. */
export function isGoogleHotelsDestination(raw: string): boolean {
  const url = readHttps(raw);
  return url != null && isGoogleHotelsPath(url);
}

/** The built link opens the platform host, outside Google. */
export function isPlatformDestination(platform: Platform, raw: string): boolean {
  const url = readHttps(raw);
  return url != null && !isGoogleOwnedHost(url.hostname) && isPlatformHost(platform, url);
}

/** Known stay platform for an https URL, never Google. */
export function platformForHttpsHost(raw: string): Platform | null {
  const url = readHttps(raw);
  if (!url || isGoogleOwnedHost(url.hostname)) return null;
  for (const id of PLATFORM_ORDER) {
    if (id === "googlehotels") continue;
    if (isPlatformHost(id, url)) return id;
  }
  return null;
}

function isGoogleOwnedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  return (
    host === "google.com" ||
    host.endsWith(".google.com") ||
    host.includes("googleadservices") ||
    host.includes("googleusercontent") ||
    host.includes("gstatic")
  );
}

function searchUrl(params: OfferRedirectParams): URL {
  const query = stayText(params);
  const city = params.city.trim() || query;
  const name = params.stayName.trim() || query;
  const count = adults(params.guests);
  const checkIn = params.checkIn;
  const checkOut = params.checkOut;
  const currency = params.currency;
  const language = langCode(params.lang, "short");

  switch (params.platformId) {
    case "booking": {
      const url = new URL(params.lang === "ar" ? "https://www.booking.com/searchresults.ar.html" : "https://www.booking.com/searchresults.html");
      const exact = staySearchText(name, city);
      url.searchParams.set("ss", exact);
      url.searchParams.set("ssne", exact);
      url.searchParams.set("ssne_untouched", exact);
      url.searchParams.set("sb", "1");
      url.searchParams.set("src", "searchresults");
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      applyBookingParty(url, params);
      url.searchParams.set("selected_currency", currency);
      url.searchParams.set("lang", langCode(params.lang, "booking"));
      return url;
    }
    case "agoda": {
      const url = new URL("https://www.agoda.com/search");
      const party = bookingParty(params);
      url.searchParams.set("searchText", query);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("adults", party.adults);
      url.searchParams.set("children", party.children);
      url.searchParams.set("rooms", party.rooms);
      setChildAges(url, "childAges", party.ages);
      url.searchParams.set("currency", currency);
      url.searchParams.set("locale", langCode(params.lang, "agoda"));
      return url;
    }
    case "airbnb": {
      const url = new URL(`https://www.airbnb.com/s/${encodeURIComponent(city)}/homes`);
      const party = bookingParty(params);
      url.searchParams.set("query", name);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("adults", party.adults);
      url.searchParams.set("children", party.children);
      url.searchParams.set("currency", currency);
      return url;
    }
    case "expedia": {
      const url = new URL("https://www.expedia.com/Hotel-Search");
      const party = bookingParty(params);
      url.searchParams.set("destination", query);
      url.searchParams.set("startDate", checkIn);
      url.searchParams.set("endDate", checkOut);
      url.searchParams.set("adults", party.adults);
      url.searchParams.set("children", party.children);
      setChildAges(url, "childAges", party.ages);
      url.searchParams.set("currency", currency);
      return url;
    }
    case "hotelscom": {
      const url = new URL("https://www.hotels.com/Hotel-Search");
      const party = bookingParty(params);
      url.searchParams.set("destination", query);
      url.searchParams.set("startDate", checkIn);
      url.searchParams.set("endDate", checkOut);
      url.searchParams.set("adults", party.adults);
      url.searchParams.set("children", party.children);
      setChildAges(url, "childAges", party.ages);
      url.searchParams.set("currency", currency);
      return url;
    }
    case "vrbo": {
      const url = new URL("https://www.vrbo.com/search");
      url.searchParams.set("destination", query);
      url.searchParams.set("startDate", checkIn);
      url.searchParams.set("endDate", checkOut);
      url.searchParams.set("adults", count);
      return url;
    }
    case "trip": {
      const url = new URL("https://www.trip.com/hotels/list");
      const party = bookingParty(params);
      url.searchParams.set("searchWord", query);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("adult", party.adults);
      url.searchParams.set("adults", party.adults);
      url.searchParams.set("children", party.children);
      setChildAges(url, "ages", party.ages);
      url.searchParams.set("curr", currency);
      url.searchParams.set("locale", language);
      return url;
    }
    case "oyo": {
      const url = new URL("https://www.oyorooms.com/search");
      url.searchParams.set("location", query);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("guests", count);
      return url;
    }
    case "hostelworld": {
      const url = new URL("https://www.hostelworld.com/s");
      url.searchParams.set("q", query);
      url.searchParams.set("dateFrom", checkIn);
      url.searchParams.set("dateTo", checkOut);
      url.searchParams.set("guests", count);
      return url;
    }
    case "plumguide": {
      const url = new URL("https://www.plumguide.com/search");
      url.searchParams.set("query", query);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("guests", count);
      return url;
    }
    case "sonder": {
      const url = new URL("https://www.sonder.com/search");
      url.searchParams.set("query", query);
      url.searchParams.set("check_in", checkIn);
      url.searchParams.set("check_out", checkOut);
      url.searchParams.set("guests", count);
      return url;
    }
    case "gathern": {
      const url = new URL("https://gathern.co/search");
      const party = bookingParty(params);
      url.searchParams.set("q", name);
      url.searchParams.set("city", city);
      url.searchParams.set("check_in", checkIn);
      url.searchParams.set("check_out", checkOut);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("adults", party.adults);
      url.searchParams.set("children", party.children);
      url.searchParams.set("guests", String(Number(party.adults) + party.ages.length));
      url.searchParams.set("unit_type", params.unitType?.trim() || "stay");
      return url;
    }
    case "bedinroom": {
      const url = new URL("https://www.bedinroom.com/search");
      url.searchParams.set("destination", query);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("guests", count);
      return url;
    }
    case "tarhal": {
      const url = new URL("https://tyrhal.com/search");
      url.searchParams.set("q", query);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("guests", count);
      return url;
    }
    case "almosafer": {
      const url = new URL(`https://www.almosafer.com/${language}/hotels/search`);
      const party = bookingParty(params);
      url.searchParams.set("q", query);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("adults", party.adults);
      url.searchParams.set("children", party.children);
      setChildAges(url, "childAges", party.ages);
      url.searchParams.set("currency", currency);
      return url;
    }
    case "almatar": {
      const url = new URL(`https://www.almatar.com/${language}/hotels/search`);
      url.searchParams.set("q", query);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("adults", count);
      url.searchParams.set("currency", currency);
      return url;
    }
    case "nusuk": {
      const url = new URL("https://www.nusuk.sa/hotels");
      url.searchParams.set("q", query);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("guests", count);
      return url;
    }
    case "estraha": {
      const url = new URL("https://www.estraha.com/property-listing");
      url.searchParams.set("q", query);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("guests", count);
      return url;
    }
    case "trivago": {
      const url = new URL(params.lang === "ar" ? "https://www.trivago.com/ar-SA/srl" : "https://www.trivago.com/en-US/srl");
      url.searchParams.set("search", query);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("adults", count);
      return url;
    }
    case "googlehotels": {
      const url = new URL("https://www.google.com/travel/hotels");
      applyGoogleHotelsStay(url, params);
      return url;
    }
    case "wego": {
      const url = new URL("https://www.wego.com/hotels");
      url.searchParams.set("q", query);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("guests", count);
      url.searchParams.set("currency", currency);
      return url;
    }
    case "skyscanner": {
      const url = new URL("https://www.skyscanner.com/hotels/search");
      url.searchParams.set("q", query);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("adults", count);
      return url;
    }
    case "kayak": {
      const url = new URL("https://www.kayak.com/hotels");
      url.searchParams.set("destination", query);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("adults", count);
      return url;
    }
    case "momondo": {
      const url = new URL("https://www.momondo.com/hotels");
      url.searchParams.set("destination", query);
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("adults", count);
      return url;
    }
    case "marriott": {
      const url = new URL("https://www.marriott.com/search/default.mi");
      url.searchParams.set("destinationAddress", query);
      url.searchParams.set("fromDate", checkIn);
      url.searchParams.set("toDate", checkOut);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("numAdultsPerRoom", count);
      return url;
    }
    case "hilton": {
      const url = new URL(`https://www.hilton.com/${language}/search/`);
      url.searchParams.set("query", query);
      url.searchParams.set("arrivalDate", checkIn);
      url.searchParams.set("departureDate", checkOut);
      url.searchParams.set("numAdults", count);
      return url;
    }
    case "ihg": {
      const url = new URL("https://www.ihg.com/hotels/gb/en/find-hotels/hotel/list");
      url.searchParams.set("qDest", query);
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("qAdlt", count);
      return url;
    }
    case "accor": {
      const url = new URL("https://all.accor.com/a/en/destination.html");
      url.searchParams.set("destination", query);
      url.searchParams.set("dateIn", checkIn);
      url.searchParams.set("dateOut", checkOut);
      url.searchParams.set("adults", count);
      return url;
    }
    case "hyatt": {
      const url = new URL("https://www.hyatt.com/search");
      url.searchParams.set("q", query);
      url.searchParams.set("checkinDate", checkIn);
      url.searchParams.set("checkoutDate", checkOut);
      url.searchParams.set("adults", count);
      return url;
    }
    case "wyndham": {
      const url = new URL("https://www.wyndhamhotels.com/search");
      url.searchParams.set("q", query);
      url.searchParams.set("checkInDate", checkIn);
      url.searchParams.set("checkOutDate", checkOut);
      url.searchParams.set("adults", count);
      return url;
    }
    case "radisson": {
      const url = new URL("https://www.radissonhotels.com/en-us/search");
      url.searchParams.set("q", query);
      url.searchParams.set("checkInDate", checkIn);
      url.searchParams.set("checkOutDate", checkOut);
      url.searchParams.set("adults", count);
      return url;
    }
    default: {
      const uncovered: never = params.platformId;
      throw new Error(`No deep link for ${String(uncovered)}`);
    }
  }
}

/** Writes the selected stay onto every Hayez accommodation platform, overwriting a one-night default. */
function stampSelectedStay(url: URL, params: OfferRedirectParams): void {
  if (params.platformId === "googlehotels" || isGoogleStayUrl(url)) {
    applyGoogleHotelsStay(url, params);
    return;
  }
  const party = bookingParty(params);
  const checkIn = params.checkIn;
  const checkOut = params.checkOut;
  const currency = params.currency;
  const guests = String(Number(party.adults) + party.ages.length);
  switch (params.platformId) {
    case "booking":
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      applyBookingParty(url, params);
      url.searchParams.set("selected_currency", currency);
      url.searchParams.set("lang", langCode(params.lang, "booking"));
      break;
    case "agoda":
      url.searchParams.set("checkIn", checkIn);
      url.searchParams.set("checkOut", checkOut);
      url.searchParams.set("rooms", party.rooms);
      url.searchParams.set("locale", langCode(params.lang, "agoda"));
      setChildAges(url, "childAges", party.ages);
      break;
    case "airbnb":
    case "skyscanner":
    case "kayak":
    case "momondo":
    case "plumguide":
    case "bedinroom":
    case "tarhal":
    case "estraha":
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      break;
    case "expedia":
    case "hotelscom":
    case "vrbo":
      url.searchParams.set("startDate", checkIn);
      url.searchParams.set("endDate", checkOut);
      setChildAges(url, "childAges", party.ages);
      break;
    case "trip":
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("adult", party.adults);
      url.searchParams.set("curr", currency);
      setChildAges(url, "ages", party.ages);
      break;
    case "oyo":
      url.searchParams.set("checkin", checkIn);
      url.searchParams.set("checkout", checkOut);
      url.searchParams.set("guests", guests);
      break;
    case "hostelworld":
      url.searchParams.set("dateFrom", checkIn);
      url.searchParams.set("dateTo", checkOut);
      url.searchParams.set("guests", guests);
      break;
    case "sonder":
      url.searchParams.set("check_in", checkIn);
      url.searchParams.set("check_out", checkOut);
      url.searchParams.set("guests", guests);
      break;
    case "gathern":
      url.searchParams.set("check_in", checkIn);
      url.searchParams.set("check_out", checkOut);
      url.searchParams.set("guests", guests);
      break;
    case "almosafer":
    case "almatar":
    case "nusuk":
    case "wego":
    case "trivago":
      setChildAges(url, "childAges", party.ages);
      break;
    case "marriott":
      url.searchParams.set("fromDate", checkIn);
      url.searchParams.set("toDate", checkOut);
      url.searchParams.set("numAdultsPerRoom", party.adults);
      url.searchParams.set("children", party.children);
      break;
    case "hilton":
      url.searchParams.set("arrivalDate", checkIn);
      url.searchParams.set("departureDate", checkOut);
      url.searchParams.set("numAdults", party.adults);
      url.searchParams.set("numChildren", party.children);
      break;
    case "ihg":
      url.searchParams.set("qAdlt", party.adults);
      url.searchParams.set("qChld", party.children);
      break;
    case "accor":
      url.searchParams.set("dateIn", checkIn);
      url.searchParams.set("dateOut", checkOut);
      break;
    case "hyatt":
      url.searchParams.set("checkinDate", checkIn);
      url.searchParams.set("checkoutDate", checkOut);
      break;
    case "wyndham":
    case "radisson":
      url.searchParams.set("checkInDate", checkIn);
      url.searchParams.set("checkOutDate", checkOut);
      break;
    default: {
      const uncovered: never = params.platformId;
      throw new Error(`No stay params for ${String(uncovered)}`);
    }
  }
  url.searchParams.set("checkIn", checkIn);
  url.searchParams.set("checkOut", checkOut);
  url.searchParams.set("adults", party.adults);
  url.searchParams.set("children", party.children);
  url.searchParams.set("guests", guests);
  url.searchParams.set("currency", currency);
  if (party.ages.length > 0 && !url.searchParams.get("childAges") && !url.searchParams.get("ages") && !url.searchParams.has("age")) {
    url.searchParams.set("childAges", party.ages.join(","));
  }
}

export function buildOfferRedirectUrl(params: OfferRedirectParams): string {
  const stayed = shiftPastStay(params);
  const direct = readHttps(stayed.directOfferUrl);
  if (direct) {
    if (isGoogleHotelsPath(direct)) applyGoogleHotelsStay(direct, stayed);
    else if (isPlatformHost(stayed.platformId, direct)) stampSelectedStay(direct, stayed);
    return finish(direct, stayed);
  }
  const url = searchUrl(stayed);
  stampSelectedStay(url, stayed);
  return finish(url, stayed);
}

/**
 * Opens the booking platform itself. A Google Hotels URL is never returned:
 * a known off-Google property link is used when it is https, otherwise a dated search on that platform.
 */
export function buildDirectPlatformUrl(params: OfferRedirectParams): string {
  const stayed = shiftPastStay(params);
  const direct = readHttps(stayed.directOfferUrl);
  if (direct && !isGoogleOwnedHost(direct.hostname) && !isGoogleHotelsPath(direct)) {
    const hostPlatform = platformForHttpsHost(direct.toString());
    const platformId = hostPlatform ?? (stayed.platformId === "googlehotels" ? "booking" : stayed.platformId);
    const routed = { ...stayed, platformId };
    if (hostPlatform) stampSelectedStay(direct, routed);
    else stampGenericStay(direct, routed);
    return finish(direct, routed);
  }
  const platformId = stayed.platformId === "googlehotels" ? "booking" : stayed.platformId;
  const routed = { ...stayed, platformId, directOfferUrl: undefined };
  const url = searchUrl(routed);
  stampSelectedStay(url, routed);
  if (isGoogleOwnedHost(url.hostname)) throw new Error("Hayez refused a Google Hotels booking link.");
  return finish(url, routed);
}

function stampGenericStay(url: URL, params: OfferRedirectParams): void {
  const party = bookingParty(params);
  url.searchParams.set("checkIn", params.checkIn);
  url.searchParams.set("checkOut", params.checkOut);
  url.searchParams.set("adults", party.adults);
  url.searchParams.set("children", party.children);
  url.searchParams.set("currency", params.currency);
  if (party.ages.length > 0) url.searchParams.set("childAges", party.ages.join(","));
}
