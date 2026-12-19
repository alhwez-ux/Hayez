import { isAffiliateEnabled } from "@/config/affiliates";
import { fromSar } from "./currency";
import { buildOfferRedirectUrl, type OfferRedirectParams } from "./deepLinkBuilder";
import { PLATFORM_META } from "./platforms";
import type { BookingClickLog } from "./dbService";
import type { BookingClick, DisplayCurrency, Locale, Platform, StayType } from "./types";

const CLICK_LOG_KEY = "hayez.clicks";

export interface BookingClickInput {
  stayId: string;
  stayName: string;
  propertyName?: string;
  stayType: StayType;
  city: string;
  platform: Platform;
  bookingUrl: string;
  clickId?: string;
  pricePerNightSar: number;
  nightlyPrice: number;
  totalPrice: number;
  priceShown?: number;
  affiliateApplied?: boolean;
  nights: number;
  guests: number;
  currency: DisplayCurrency;
  locale: Locale;
}

function finiteCount(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.round(value);
}

function finitePrice(value: number, fallback: number): number {
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function createClickId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `click-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function trackBookingClick(input: BookingClickInput): BookingClick | null {
  try {
    const nights = finiteCount(input.nights, 1);
    const guests = finiteCount(input.guests, 1);
    const nightlyPrice = finitePrice(input.nightlyPrice, Math.round(fromSar(input.pricePerNightSar, input.currency)));
    const totalPrice = finitePrice(input.totalPrice, nightlyPrice * nights);
    const priceShown = finitePrice(input.priceShown ?? totalPrice, totalPrice);
    const clickId = input.clickId?.trim() || createClickId();
    const propertyName = input.propertyName?.trim() || input.stayName.trim() || input.city.trim();
    const platformName = PLATFORM_META[input.platform][input.locale];
    const affiliateApplied = input.affiliateApplied ?? isAffiliateEnabled(input.platform);
    const entry: BookingClick = {
      ...input,
      id: clickId,
      clickId,
      propertyName,
      platformName,
      price: Math.round(nightlyPrice),
      nightlyPrice,
      totalPrice,
      priceShown,
      affiliateApplied,
      nights,
      guests,
      timestamp: new Date().toISOString(),
    };

    const log: BookingClickLog = {
      id: entry.id,
      clickId: entry.clickId,
      stayId: entry.stayId,
      stayName: entry.stayName,
      propertyName: entry.propertyName,
      city: entry.city,
      stayType: entry.stayType,
      platformId: entry.platform,
      platformName: entry.platformName,
      platform: entry.platformName,
      totalPrice: entry.totalPrice,
      nightlyPrice: entry.nightlyPrice,
      priceShown: entry.priceShown,
      currency: entry.currency,
      nights: entry.nights,
      guests: entry.guests,
      lang: entry.locale,
      affiliateApplied: entry.affiliateApplied,
      timestamp: entry.timestamp,
    };

    if (typeof window !== "undefined") {
      try {
        const previous = JSON.parse(window.localStorage.getItem(CLICK_LOG_KEY) || "[]") as BookingClick[];
        const history = Array.isArray(previous) ? previous : [];
        history.push(entry);
        window.localStorage.setItem(CLICK_LOG_KEY, JSON.stringify(history.slice(-200)));
      } catch {
        /* Private mode or a full quota should not block the booking tab. */
      }

      void import("./dbService")
        .then((service) => service.logBookingClick(log))
        .catch(() => undefined);
      void fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(log),
        keepalive: true,
      }).catch(() => undefined);
    }

    return entry;
  } catch {
    return null;
  }
}

/**
 * Stamps the click id onto the anchor, then records the click without waiting.
 * The browser still opens the existing target="_blank" link on its own.
 */
export function trackBookingNavigation(
  event: { currentTarget: HTMLAnchorElement },
  redirect: OfferRedirectParams,
  input: Omit<BookingClickInput, "bookingUrl" | "clickId" | "affiliateApplied">,
): void {
  const clickId = createClickId();
  let bookingUrl = event.currentTarget.href;
  let affiliateApplied = false;
  try {
    bookingUrl = buildOfferRedirectUrl({ ...redirect, clickId });
    event.currentTarget.href = bookingUrl;
    affiliateApplied = isAffiliateEnabled(redirect.platformId);
  } catch {
    affiliateApplied = false;
  }
  trackBookingClick({
    ...input,
    bookingUrl,
    clickId,
    affiliateApplied,
    propertyName: input.propertyName ?? input.stayName,
    priceShown: input.priceShown ?? input.totalPrice,
  });
}

export function readClickLog(): BookingClick[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CLICK_LOG_KEY) || "[]") as BookingClick[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
