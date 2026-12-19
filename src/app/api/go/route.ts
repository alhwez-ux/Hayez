import { travelpayoutsInjected, wrapTravelpayoutsLink } from "@/config/affiliates";
import { isBookingClickLog, logBookingClick, type BookingClickLog } from "@/lib/dbService";
import { platformForHttpsHost } from "@/lib/deepLinkBuilder";
import { resolveGoExit } from "@/lib/go-redirect";
import { PLATFORM_META } from "@/lib/platforms";
import type { Platform } from "@/lib/types";
import { nightsBetween } from "@/lib/utils";
import { after, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 15;

const TRAVELPAYOUTS_CHECK_MS = 10 * 60 * 1000;
const travelpayoutsReady = new Map<Platform, { ok: boolean; until: number }>();

function landedPlatform(location: string, requested: Platform): Platform {
  return platformForHttpsHost(location) ?? (requested === "googlehotels" ? "booking" : requested);
}

/** Travelpayouts returns 302 only when this marker is subscribed to the campaign. */
async function travelpayoutsAccepts(platform: Platform, wrapped: string): Promise<boolean> {
  const cached = travelpayoutsReady.get(platform);
  if (cached && cached.until > Date.now()) return cached.ok;
  let ok = false;
  try {
    const probe = await fetch(wrapped, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    const next = probe.headers.get("location") ?? "";
    ok = probe.status >= 300 && probe.status < 400 && next.startsWith("https://");
  } catch {
    ok = false;
  }
  travelpayoutsReady.set(platform, { ok, until: Date.now() + TRAVELPAYOUTS_CHECK_MS });
  return ok;
}

async function trackedExit(location: string, platform: Platform, clickId: string): Promise<{ location: string; affiliateApplied: boolean }> {
  const wrapped = wrapTravelpayoutsLink(location, platform, clickId);
  if (!wrapped || !travelpayoutsInjected(wrapped)) return { location, affiliateApplied: false };
  if (!(await travelpayoutsAccepts(platform, wrapped))) return { location, affiliateApplied: false };
  return { location: wrapped, affiliateApplied: true };
}

export async function GET(request: Request) {
  const resolved = await resolveGoExit(new URL(request.url));
  const platform = landedPlatform(resolved.location, resolved.platform);
  const tracked = await trackedExit(resolved.location, platform, resolved.clickId);
  const platformName = PLATFORM_META[resolved.platform][resolved.lang];
  const nights = resolved.nights > 0 ? resolved.nights : nightsBetween(resolved.checkIn, resolved.checkOut);
  const guests = Math.max(1, resolved.adults + resolved.childAges.length);
  const record: BookingClickLog = {
    id: resolved.clickId,
    clickId: resolved.clickId,
    stayId: resolved.stayId || `go-${resolved.clickId}`,
    stayName: resolved.stayName || resolved.propertyName,
    propertyName: resolved.propertyName,
    city: resolved.city,
    stayType: resolved.stayType,
    platformId: resolved.platform,
    platformName,
    platform: platformName,
    totalPrice: resolved.totalPrice,
    nightlyPrice: resolved.nightlyPrice,
    priceShown: resolved.totalPrice,
    currency: resolved.currency,
    nights: Math.max(1, nights),
    guests,
    lang: resolved.lang,
    affiliateApplied: tracked.affiliateApplied || resolved.affiliateApplied,
    timestamp: new Date().toISOString(),
  };

  after(() => {
    if (!isBookingClickLog(record)) return;
    void logBookingClick(record).catch(() => undefined);
  });

  const response = NextResponse.redirect(tracked.location, 302);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
