import { isAffiliateEnabled } from "@/config/affiliates";
import { buildDirectPlatformUrl, isPlatformDestination, platformForHttpsHost, type OfferRedirectParams } from "./deepLinkBuilder";
import { parseGoQuery, type GoQuery } from "./go-link";
import { lookupExternalPlatformLink } from "./live-stays";
import type { Platform } from "./types";

export interface ResolvedExit extends GoQuery {
  location: string;
  affiliateApplied: boolean;
}

function newClickId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `click-${Date.now()}`;
}

function leavesGoogle(href: string): boolean {
  try {
    const host = new URL(href).hostname.toLowerCase().replace(/^www\./, "");
    return !(
      host === "google.com" ||
      host.endsWith(".google.com") ||
      host.includes("googleadservices") ||
      host.includes("googleusercontent") ||
      host.includes("gstatic")
    );
  } catch {
    return false;
  }
}

function redirectParams(query: GoQuery, directOfferUrl: string | undefined, clickId: string): OfferRedirectParams {
  return {
    platformId: query.platform,
    directOfferUrl,
    stayName: query.propertyName,
    city: query.city,
    checkIn: query.checkIn,
    checkOut: query.checkOut,
    guests: Math.max(1, query.adults + query.childAges.length),
    adults: query.adults,
    childAges: query.childAges,
    rooms: query.rooms,
    currency: query.currency,
    lang: query.lang,
    clickId,
    unitType: query.stayType,
  };
}

function platformExit(params: OfferRedirectParams): string {
  try {
    const location = buildDirectPlatformUrl(params);
    if (leavesGoogle(location)) return location;
  } catch {
    /* A Google or invalid link falls through to a Booking search. */
  }
  return buildDirectPlatformUrl({ ...params, platformId: "booking", directOfferUrl: undefined });
}

/** SerpApi external link when a property token exists, otherwise a dated search on the platform itself. */
export async function resolveGoExit(requestUrl: URL): Promise<ResolvedExit> {
  const query = parseGoQuery(requestUrl);
  const clickId = query.clickId || newClickId();
  let external: string | undefined;
  if (query.propertyToken) {
    external = await lookupExternalPlatformLink({
      propertyToken: query.propertyToken,
      platform: query.platform,
      propertyName: query.propertyName,
      city: query.city,
      checkIn: query.checkIn,
      checkOut: query.checkOut,
      adults: query.adults,
      childAges: query.childAges,
      currency: query.currency,
    });
  }
  if (!external && query.direct && isPlatformDestination(query.platform, query.direct)) external = query.direct;
  const location = platformExit(redirectParams(query, external, clickId));
  const landed = platformForHttpsHost(location);
  const affiliatePlatform: Platform = landed ?? (query.platform === "googlehotels" ? "booking" : query.platform);
  return {
    ...query,
    clickId,
    location,
    affiliateApplied: isAffiliateEnabled(affiliatePlatform),
  };
}
