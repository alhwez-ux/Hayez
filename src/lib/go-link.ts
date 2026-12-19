import { isPlatformDestination } from "./deepLinkBuilder";
import { PLATFORM_ORDER } from "./platforms";
import type { DisplayCurrency, Locale, Platform, StayType } from "./types";

export interface GoLinkInput {
  propertyToken?: string;
  platform: Platform;
  propertyName: string;
  city: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  childAges?: number[];
  currency: DisplayCurrency;
  clickId?: string;
  directOfferUrl?: string;
  stayId: string;
  stayName: string;
  stayType: StayType;
  nights: number;
  nightlyPrice: number;
  totalPrice: number;
  lang: Locale;
  rooms?: number;
}

export interface GoQuery {
  propertyToken: string;
  platform: Platform;
  propertyName: string;
  city: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  childAges: number[];
  currency: DisplayCurrency;
  clickId: string;
  direct: string;
  stayId: string;
  stayName: string;
  stayType: StayType;
  nights: number;
  nightlyPrice: number;
  totalPrice: number;
  lang: Locale;
  rooms: number;
}

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function childAgesOf(ages: number[] | undefined): number[] {
  return (ages ?? []).filter((age) => Number.isInteger(age) && age >= 0 && age <= 17).slice(0, 10);
}

function money(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100) / 100;
}

/** Card href. The server at `/api/go` resolves the off-Google platform link. */
export function buildGoHref(input: GoLinkInput): string {
  const params = new URLSearchParams();
  const token = input.propertyToken?.trim();
  if (token) params.set("propertyToken", token);
  const ages = childAgesOf(input.childAges);
  const children = ages.length > 0 ? ages.length : Math.min(10, Math.max(0, Math.round(input.children) || 0));
  params.set("platform", input.platform);
  params.set("propertyName", clip(input.propertyName, 180));
  params.set("city", clip(input.city, 80));
  params.set("checkIn", input.checkIn);
  params.set("checkOut", input.checkOut);
  params.set("adults", String(Math.min(30, Math.max(1, Math.round(input.adults) || 1))));
  params.set("children", String(children));
  if (ages.length > 0) params.set("childAges", ages.join(","));
  params.set("currency", input.currency);
  if (input.clickId?.trim()) params.set("clickId", input.clickId.trim());
  if (input.directOfferUrl && isPlatformDestination(input.platform, input.directOfferUrl)) {
    params.set("direct", input.directOfferUrl);
  }
  params.set("stayId", clip(input.stayId, 160));
  params.set("stayName", clip(input.stayName || input.propertyName, 180));
  params.set("stayType", input.stayType);
  params.set("nights", String(Math.max(1, Math.round(input.nights) || 1)));
  params.set("nightlyPrice", String(money(input.nightlyPrice)));
  params.set("totalPrice", String(money(input.totalPrice)));
  params.set("lang", input.lang);
  params.set("rooms", String(Math.min(30, Math.max(1, Math.round(input.rooms ?? 1) || 1))));
  return `/api/go?${params.toString()}`;
}

function asPlatform(value: string | null): Platform {
  if (value && (PLATFORM_ORDER as readonly string[]).includes(value)) return value as Platform;
  return "booking";
}

function asCurrency(value: string | null): DisplayCurrency {
  if (value === "USD" || value === "AED") return value;
  return "SAR";
}

function asStayType(value: string | null): StayType {
  if (value === "apartment" || value === "chalet" || value === "resort") return value;
  return "hotel";
}

function asLang(value: string | null): Locale {
  return value === "en" ? "en" : "ar";
}

function agesFrom(raw: string | null, count: number): number[] {
  const parsed = (raw ?? "")
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((age) => Number.isInteger(age) && age >= 0 && age <= 17)
    .slice(0, 10);
  if (parsed.length > 0) return parsed;
  const children = Math.min(10, Math.max(0, Math.round(count) || 0));
  return Array.from({ length: children }, () => 10);
}

export function parseGoQuery(url: URL): GoQuery {
  const adults = Math.min(30, Math.max(1, Math.round(Number(url.searchParams.get("adults")) || 2)));
  const children = Math.min(10, Math.max(0, Math.round(Number(url.searchParams.get("children")) || 0)));
  const childAges = agesFrom(url.searchParams.get("childAges"), children);
  const propertyName = clip(url.searchParams.get("propertyName") ?? "", 180);
  const city = clip(url.searchParams.get("city") ?? "", 80) || propertyName;
  const nights = Math.round(Number(url.searchParams.get("nights")));
  const nightly = Number(url.searchParams.get("nightlyPrice"));
  const total = Number(url.searchParams.get("totalPrice"));
  return {
    propertyToken: clip(url.searchParams.get("propertyToken") ?? "", 800),
    platform: asPlatform(url.searchParams.get("platform")),
    propertyName: propertyName || city || "stay",
    city: city || propertyName || "stay",
    checkIn: url.searchParams.get("checkIn")?.trim() ?? "",
    checkOut: url.searchParams.get("checkOut")?.trim() ?? "",
    adults,
    children: childAges.length,
    childAges,
    currency: asCurrency(url.searchParams.get("currency")),
    clickId: clip(url.searchParams.get("clickId") ?? "", 80),
    direct: clip(url.searchParams.get("direct") ?? "", 2000),
    stayId: clip(url.searchParams.get("stayId") ?? "", 160),
    stayName: clip(url.searchParams.get("stayName") ?? "", 180) || propertyName || city || "stay",
    stayType: asStayType(url.searchParams.get("stayType")),
    nights: Number.isFinite(nights) && nights > 0 ? Math.min(30, nights) : 1,
    nightlyPrice: Number.isFinite(nightly) && nightly >= 0 ? nightly : 0,
    totalPrice: Number.isFinite(total) && total >= 0 ? total : 0,
    lang: asLang(url.searchParams.get("lang")),
    rooms: Math.min(30, Math.max(1, Math.round(Number(url.searchParams.get("rooms")) || 1))),
  };
}
