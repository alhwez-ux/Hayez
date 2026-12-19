import type { Platform } from "@/lib/types";

/**
 * Affiliate slots stay empty until a real partner id is set.
 * A slot is active only when that id is non-empty and the slot is switched on.
 *
 * Global switch: NEXT_PUBLIC_AFFILIATE_ENABLED=true
 * Per platform: NEXT_PUBLIC_AFFILIATE_BOOKING_ID and NEXT_PUBLIC_AFFILIATE_BOOKING_ENABLED
 * A per-platform switch overrides the global switch. `false` keeps that platform off.
 */

interface AffiliateSlot {
  platformId: Platform;
  id: string;
  /** Unset means "follow the global switch". */
  enabledFlag: boolean | null;
  /** Partner id query key for this platform. Existing values are left untouched. */
  partnerParam: string;
  /** Click id query key. Existing values are left untouched. */
  trackingParam: string;
}

function read(value: string | undefined): string {
  return (value ?? "").trim();
}

function flag(value: string | undefined): boolean | null {
  const raw = read(value).toLowerCase();
  if (raw === "1" || raw === "true" || raw === "yes" || raw === "on") return true;
  if (raw === "0" || raw === "false" || raw === "no" || raw === "off") return false;
  return null;
}

function slot(
  platformId: Platform,
  id: string | undefined,
  enabled: string | undefined,
  partnerParam: string,
  trackingParam: string,
): AffiliateSlot {
  return {
    platformId,
    id: read(id),
    enabledFlag: flag(enabled),
    partnerParam,
    trackingParam,
  };
}

const GLOBAL_ENABLED = flag(process.env.NEXT_PUBLIC_AFFILIATE_ENABLED) === true;

const SLOTS: Record<Platform, AffiliateSlot> = {
  booking: slot("booking", process.env.NEXT_PUBLIC_AFFILIATE_BOOKING_ID, process.env.NEXT_PUBLIC_AFFILIATE_BOOKING_ENABLED, "aid", "label"),
  agoda: slot("agoda", process.env.NEXT_PUBLIC_AFFILIATE_AGODA_ID, process.env.NEXT_PUBLIC_AFFILIATE_AGODA_ENABLED, "cid", "tag"),
  expedia: slot("expedia", process.env.NEXT_PUBLIC_AFFILIATE_EXPEDIA_ID, process.env.NEXT_PUBLIC_AFFILIATE_EXPEDIA_ENABLED, "affcid", "clickref"),
  hotelscom: slot("hotelscom", process.env.NEXT_PUBLIC_AFFILIATE_HOTELSCOM_ID, process.env.NEXT_PUBLIC_AFFILIATE_HOTELSCOM_ENABLED, "affcid", "clickref"),
  vrbo: slot("vrbo", process.env.NEXT_PUBLIC_AFFILIATE_VRBO_ID, process.env.NEXT_PUBLIC_AFFILIATE_VRBO_ENABLED, "affcid", "clickref"),
  trip: slot("trip", process.env.NEXT_PUBLIC_AFFILIATE_TRIP_ID, process.env.NEXT_PUBLIC_AFFILIATE_TRIP_ENABLED, "Allianceid", "ouid"),
  airbnb: slot("airbnb", process.env.NEXT_PUBLIC_AFFILIATE_AIRBNB_ID, process.env.NEXT_PUBLIC_AFFILIATE_AIRBNB_ENABLED, "aid", "sub_id"),
  almosafer: slot("almosafer", process.env.NEXT_PUBLIC_AFFILIATE_ALMOSAFER_ID, process.env.NEXT_PUBLIC_AFFILIATE_ALMOSAFER_ENABLED, "aid", "sub_id"),
  gathern: slot("gathern", process.env.NEXT_PUBLIC_AFFILIATE_GATHERN_ID, process.env.NEXT_PUBLIC_AFFILIATE_GATHERN_ENABLED, "aid", "sub_id"),
  almatar: slot("almatar", process.env.NEXT_PUBLIC_AFFILIATE_ALMATAR_ID, process.env.NEXT_PUBLIC_AFFILIATE_ALMATAR_ENABLED, "aid", "sub_id"),
  oyo: slot("oyo", process.env.NEXT_PUBLIC_AFFILIATE_OYO_ID, process.env.NEXT_PUBLIC_AFFILIATE_OYO_ENABLED, "aid", "sub_id"),
  hostelworld: slot("hostelworld", process.env.NEXT_PUBLIC_AFFILIATE_HOSTELWORLD_ID, process.env.NEXT_PUBLIC_AFFILIATE_HOSTELWORLD_ENABLED, "aid", "sub_id"),
  plumguide: slot("plumguide", process.env.NEXT_PUBLIC_AFFILIATE_PLUMGUIDE_ID, process.env.NEXT_PUBLIC_AFFILIATE_PLUMGUIDE_ENABLED, "aid", "sub_id"),
  sonder: slot("sonder", process.env.NEXT_PUBLIC_AFFILIATE_SONDER_ID, process.env.NEXT_PUBLIC_AFFILIATE_SONDER_ENABLED, "aid", "sub_id"),
  bedinroom: slot("bedinroom", process.env.NEXT_PUBLIC_AFFILIATE_BEDINROOM_ID, process.env.NEXT_PUBLIC_AFFILIATE_BEDINROOM_ENABLED, "aid", "sub_id"),
  tarhal: slot("tarhal", process.env.NEXT_PUBLIC_AFFILIATE_TARHAL_ID, process.env.NEXT_PUBLIC_AFFILIATE_TARHAL_ENABLED, "aid", "sub_id"),
  nusuk: slot("nusuk", process.env.NEXT_PUBLIC_AFFILIATE_NUSUK_ID, process.env.NEXT_PUBLIC_AFFILIATE_NUSUK_ENABLED, "aid", "sub_id"),
  estraha: slot("estraha", process.env.NEXT_PUBLIC_AFFILIATE_ESTRAHA_ID, process.env.NEXT_PUBLIC_AFFILIATE_ESTRAHA_ENABLED, "aid", "sub_id"),
  trivago: slot("trivago", process.env.NEXT_PUBLIC_AFFILIATE_TRIVAGO_ID, process.env.NEXT_PUBLIC_AFFILIATE_TRIVAGO_ENABLED, "aid", "label"),
  googlehotels: slot("googlehotels", process.env.NEXT_PUBLIC_AFFILIATE_GOOGLEHOTELS_ID, process.env.NEXT_PUBLIC_AFFILIATE_GOOGLEHOTELS_ENABLED, "aid", "sub_id"),
  wego: slot("wego", process.env.NEXT_PUBLIC_AFFILIATE_WEGO_ID, process.env.NEXT_PUBLIC_AFFILIATE_WEGO_ENABLED, "aid", "sub_id"),
  skyscanner: slot("skyscanner", process.env.NEXT_PUBLIC_AFFILIATE_SKYSCANNER_ID, process.env.NEXT_PUBLIC_AFFILIATE_SKYSCANNER_ENABLED, "aid", "sub_id"),
  kayak: slot("kayak", process.env.NEXT_PUBLIC_AFFILIATE_KAYAK_ID, process.env.NEXT_PUBLIC_AFFILIATE_KAYAK_ENABLED, "aid", "sub_id"),
  momondo: slot("momondo", process.env.NEXT_PUBLIC_AFFILIATE_MOMONDO_ID, process.env.NEXT_PUBLIC_AFFILIATE_MOMONDO_ENABLED, "aid", "sub_id"),
  marriott: slot("marriott", process.env.NEXT_PUBLIC_AFFILIATE_MARRIOTT_ID, process.env.NEXT_PUBLIC_AFFILIATE_MARRIOTT_ENABLED, "aid", "sub_id"),
  hilton: slot("hilton", process.env.NEXT_PUBLIC_AFFILIATE_HILTON_ID, process.env.NEXT_PUBLIC_AFFILIATE_HILTON_ENABLED, "aid", "sub_id"),
  ihg: slot("ihg", process.env.NEXT_PUBLIC_AFFILIATE_IHG_ID, process.env.NEXT_PUBLIC_AFFILIATE_IHG_ENABLED, "aid", "sub_id"),
  accor: slot("accor", process.env.NEXT_PUBLIC_AFFILIATE_ACCOR_ID, process.env.NEXT_PUBLIC_AFFILIATE_ACCOR_ENABLED, "aid", "sub_id"),
  hyatt: slot("hyatt", process.env.NEXT_PUBLIC_AFFILIATE_HYATT_ID, process.env.NEXT_PUBLIC_AFFILIATE_HYATT_ENABLED, "aid", "sub_id"),
  wyndham: slot("wyndham", process.env.NEXT_PUBLIC_AFFILIATE_WYNDHAM_ID, process.env.NEXT_PUBLIC_AFFILIATE_WYNDHAM_ENABLED, "aid", "sub_id"),
  radisson: slot("radisson", process.env.NEXT_PUBLIC_AFFILIATE_RADISSON_ID, process.env.NEXT_PUBLIC_AFFILIATE_RADISSON_ENABLED, "aid", "sub_id"),
};

function activeSlot(platformId: Platform): AffiliateSlot | null {
  const entry = SLOTS[platformId];
  if (!entry?.id) return null;
  const enabled = entry.enabledFlag === null ? GLOBAL_ENABLED : entry.enabledFlag;
  return enabled ? entry : null;
}

/**
 * Travelpayouts long links:
 * https://tp.media/r?campaign_id=&marker=&p=&trs=&u=
 * marker and trs come from TRAVELPAYOUTS_MARKER and TRAVELPAYOUTS_TRS.
 * campaign_id and p are the public program values for each booking host.
 */
const TRAVELPAYOUTS_PROGRAMS: Partial<Record<Platform, { campaignId: string; promoId: string }>> = {
  booking: { campaignId: "84", promoId: "2076" },
  agoda: { campaignId: "104", promoId: "4134" },
  trip: { campaignId: "121", promoId: "8626" },
};

function travelpayoutsMarker(): string {
  return read(process.env.TRAVELPAYOUTS_MARKER);
}

function travelpayoutsTrs(): string {
  return read(process.env.TRAVELPAYOUTS_TRS);
}

function travelpayoutsSubId(clickId?: string): string {
  return (clickId ?? "").trim().replace(/[^A-Za-z0-9_]/g, "_").slice(0, 64);
}

/** True when both Travelpayouts env values are present. */
export function isTravelpayoutsConfigured(): boolean {
  return travelpayoutsMarker().length > 0 && travelpayoutsTrs().length > 0;
}

/**
 * Wraps a platform URL in a Travelpayouts redirect when marker, trs, and a known program exist.
 * Returns null without changing anything when the env values are missing or the platform is unsupported.
 */
export function wrapTravelpayoutsLink(destination: string, platformId: Platform, clickId?: string): string | null {
  const marker = travelpayoutsMarker();
  const trs = travelpayoutsTrs();
  const program = TRAVELPAYOUTS_PROGRAMS[platformId];
  if (!marker || !trs || !program) return null;
  let target: URL;
  try {
    target = new URL(destination);
  } catch {
    return null;
  }
  if (target.protocol !== "https:") return null;
  const subId = travelpayoutsSubId(clickId);
  const tracked = new URL("https://tp.media/r");
  tracked.searchParams.set("campaign_id", program.campaignId);
  tracked.searchParams.set("marker", subId ? `${marker}.${subId}` : marker);
  tracked.searchParams.set("p", program.promoId);
  tracked.searchParams.set("trs", trs);
  tracked.searchParams.set("u", target.toString());
  return tracked.toString();
}

/** True only when the redirect URL actually carries this account's marker and trs. */
export function travelpayoutsInjected(raw: string): boolean {
  const marker = travelpayoutsMarker();
  const trs = travelpayoutsTrs();
  if (!marker || !trs) return false;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.hostname !== "tp.media") return false;
    const trackedMarker = url.searchParams.get("marker") ?? "";
    return url.searchParams.get("trs") === trs && (trackedMarker === marker || trackedMarker.startsWith(`${marker}.`));
  } catch {
    return false;
  }
}

/** True only when this platform has a non-empty partner id and affiliate tagging is switched on. */
export function isAffiliateEnabled(platformId: Platform): boolean {
  return activeSlot(platformId) !== null;
}

/**
 * Adds the partner id and click id when the slot is active.
 * Returns false without changing the URL when the slot is off or the id is empty.
 * Never replaces a query parameter the link already has.
 */
export function attachAffiliate(url: URL, platformId: Platform, clickId?: string): boolean {
  const entry = activeSlot(platformId);
  if (!entry) return false;
  if (!url.searchParams.has(entry.partnerParam)) {
    url.searchParams.set(entry.partnerParam, entry.id);
  }
  const tracking = clickId?.trim();
  if (tracking && !url.searchParams.has(entry.trackingParam)) {
    url.searchParams.set(entry.trackingParam, tracking);
  }
  return true;
}
