import { get, ref, remove, set, push } from "firebase/database";
import { getHayezDatabase } from "./firebase";
import type { DisplayCurrency, Locale, StayType } from "./types";

/**
 * Proposed Realtime Database rules (also in database.rules.json).
 * Deploy from the Firebase console or CLI. Do not leave the database world-readable.
 *
 * - Root read/write is denied.
 * - booking_clicks/$clickId is create-only. Each click is stored under its unique clickId.
 *   The payload always includes platform and timestamp, plus city, propertyName, priceShown,
 *   affiliateApplied, and clickId. Nobody can read click logs.
 * - favorites/$sessionId is readable only with that session key (16+ characters). Each stay write
 *   must include stayId and city. Listing every session is denied.
 *
 * {
 *   "rules": {
 *     ".read": false,
 *     ".write": false,
 *     "booking_clicks": {
 *       ".read": false,
 *       ".write": false,
 *       "$clickId": {
 *         ".read": false,
 *         ".write": "!data.exists() && newData.exists()",
 *         ".validate": "newData.hasChildren(['platformId','city','timestamp','stayId','stayName','stayType','platformName','totalPrice','nightlyPrice','currency','nights','guests','lang']) && newData.child('platformId').isString() && newData.child('platformId').val().length > 0 && newData.child('city').isString() && newData.child('city').val().length > 0 && newData.child('timestamp').isString() && newData.child('timestamp').val().length >= 10 && newData.child('totalPrice').isNumber() && newData.child('nightlyPrice').isNumber() && newData.child('nights').isNumber() && newData.child('nights').val() > 0 && newData.child('guests').isNumber() && newData.child('guests').val() > 0"
 *       }
 *     },
 *     "favorites": {
 *       ".read": false,
 *       ".write": false,
 *       "$sessionId": {
 *         ".read": "$sessionId.length >= 16",
 *         ".write": false,
 *         "$stayId": {
 *           ".write": "$sessionId.length >= 16 && (!newData.exists() || (newData.child('stayId').isString() && newData.child('city').isString() && newData.child('stayId').val() === $stayId))"
 *         }
 *       }
 *     }
 *   }
 * }
 */
export const DB_PATHS = {
  booking_clicks: "booking_clicks",
  favorites: "favorites",
  priceAlerts: "priceAlerts",
} as const;

const OWNER_STORAGE_KEY = "hayez.owner";
const FAVORITES_STORAGE_KEY = "hayez.favorites";
const REMOVED_FAVORITES_KEY = "hayez.favorites.removed";

export interface BookingClickLog {
  id: string;
  clickId: string;
  stayId: string;
  stayName: string;
  propertyName: string;
  city: string;
  stayType: StayType;
  platformId: string;
  platformName: string;
  /** Display name of the platform, kept beside platformId for the click report. */
  platform: string;
  totalPrice: number;
  nightlyPrice: number;
  priceShown: number;
  currency: DisplayCurrency;
  nights: number;
  guests: number;
  lang: Locale;
  affiliateApplied: boolean;
  timestamp: string;
}

export interface FavoriteRecord {
  stayId: string;
  stayName: string;
  stayType: StayType;
  city: string;
  locale: Locale;
  savedAt: string;
}

export interface PriceAlertRecord {
  id: string;
  stayId: string;
  stayType: StayType;
  city: string;
  targetPrice: number;
  currency: DisplayCurrency;
  locale: Locale;
  active: boolean;
  createdAt: string;
}

function pathKey(value: string): string | null {
  const clean = value.trim().replace(/[.#$[\]/]/g, "_");
  return clean.length > 0 ? clean : null;
}

function isStayType(value: string): value is StayType {
  return value === "hotel" || value === "apartment" || value === "chalet" || value === "resort";
}

function isCurrency(value: string): value is DisplayCurrency {
  return value === "SAR" || value === "USD" || value === "AED";
}

function isLocale(value: unknown): value is Locale {
  return value === "ar" || value === "en";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function isBookingClickLog(value: unknown): value is BookingClickLog {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    typeof record.stayId === "string" &&
    record.stayId.length > 0 &&
    typeof record.stayName === "string" &&
    typeof record.propertyName === "string" &&
    record.propertyName.length > 0 &&
    typeof record.clickId === "string" &&
    record.clickId.length > 0 &&
    typeof record.city === "string" &&
    record.city.length > 0 &&
    typeof record.stayType === "string" &&
    isStayType(record.stayType) &&
    typeof record.platformId === "string" &&
    record.platformId.length > 0 &&
    typeof record.platformName === "string" &&
    typeof record.platform === "string" &&
    record.platform.length > 0 &&
    isFiniteNumber(record.totalPrice) &&
    record.totalPrice >= 0 &&
    isFiniteNumber(record.nightlyPrice) &&
    record.nightlyPrice >= 0 &&
    isFiniteNumber(record.priceShown) &&
    record.priceShown >= 0 &&
    typeof record.affiliateApplied === "boolean" &&
    typeof record.currency === "string" &&
    isCurrency(record.currency) &&
    isFiniteNumber(record.nights) &&
    record.nights > 0 &&
    isFiniteNumber(record.guests) &&
    record.guests > 0 &&
    isLocale(record.lang) &&
    typeof record.timestamp === "string" &&
    record.timestamp.length >= 10
  );
}

function clickRecord(input: BookingClickLog): Omit<BookingClickLog, "id"> {
  return {
    clickId: input.clickId,
    stayId: input.stayId,
    stayName: input.stayName,
    propertyName: input.propertyName,
    city: input.city,
    stayType: input.stayType,
    platformId: input.platformId,
    platformName: input.platformName,
    platform: input.platform,
    totalPrice: input.totalPrice,
    nightlyPrice: input.nightlyPrice,
    priceShown: input.priceShown,
    currency: input.currency,
    nights: input.nights,
    guests: input.guests,
    lang: input.lang,
    affiliateApplied: input.affiliateApplied,
    timestamp: input.timestamp,
  };
}

/** Saves an outbound booking click. Failures stay silent so the booking tab still opens. */
export async function logBookingClick(input: BookingClickLog): Promise<void> {
  try {
    if (!isBookingClickLog(input)) return;
    const clickId = pathKey(input.clickId);
    const database = getHayezDatabase();
    if (!clickId || !database) return;
    await set(ref(database, `${DB_PATHS.booking_clicks}/${clickId}`), clickRecord(input));
  } catch {
    /* A database outage must not surface in the booking flow. */
  }
}

export function getLocalOwnerId(): string {
  if (typeof window === "undefined") return "anonymous";
  try {
    const existing = window.localStorage.getItem(OWNER_STORAGE_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `owner-${Date.now()}`;
    window.localStorage.setItem(OWNER_STORAGE_KEY, created);
    return created;
  } catch {
    return "anonymous";
  }
}

function isFavoriteRecord(value: unknown): value is FavoriteRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.stayId === "string" &&
    record.stayId.length > 0 &&
    typeof record.stayName === "string" &&
    typeof record.city === "string" &&
    typeof record.stayType === "string" &&
    isStayType(record.stayType) &&
    isLocale(record.locale) &&
    typeof record.savedAt === "string"
  );
}

function readLocalFavorites(): FavoriteRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) || "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isFavoriteRecord);
  } catch {
    return [];
  }
}

function writeLocalFavorites(favorites: FavoriteRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  } catch {
    /* Private mode or a full quota still leaves the in-memory toggle result usable. */
  }
}

function readRemovedFavoriteIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(REMOVED_FAVORITES_KEY) || "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    return [];
  }
}

function writeRemovedFavoriteIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REMOVED_FAVORITES_KEY, JSON.stringify(ids.slice(-200)));
  } catch {
    /* The local favorite list is still updated when this marker cannot be stored. */
  }
}

function mergeFavorites(local: FavoriteRecord[], remote: FavoriteRecord[]): FavoriteRecord[] {
  const byId = new Map<string, FavoriteRecord>();
  for (const favorite of [...local, ...remote]) {
    const current = byId.get(favorite.stayId);
    if (!current || favorite.savedAt >= current.savedAt) byId.set(favorite.stayId, favorite);
  }
  return [...byId.values()];
}

async function readRemoteFavorites(ownerId: string): Promise<FavoriteRecord[] | null> {
  const owner = pathKey(ownerId);
  const database = getHayezDatabase();
  if (!owner || !database) return null;
  const snapshot = await get(ref(database, `${DB_PATHS.favorites}/${owner}`));
  if (!snapshot.exists()) return [];
  const value = snapshot.val() as unknown;
  if (!value || typeof value !== "object") return [];
  return Object.values(value as Record<string, unknown>).filter(isFavoriteRecord);
}

async function syncFavorite(ownerId: string, favorite: FavoriteRecord | null, stayId: string): Promise<void> {
  try {
    const owner = pathKey(ownerId);
    const stayKey = pathKey(stayId);
    const database = getHayezDatabase();
    if (!owner || !stayKey || !database) return;
    const target = ref(database, `${DB_PATHS.favorites}/${owner}/${stayKey}`);
    if (!favorite) {
      await remove(target);
      return;
    }
    await set(target, favorite);
  } catch {
    /* Local favorites remain available when the remote sync is rejected. */
  }
}

export async function saveFavorite(ownerId: string, favorite: Omit<FavoriteRecord, "savedAt">): Promise<void> {
  const record: FavoriteRecord = { ...favorite, savedAt: new Date().toISOString() };
  const next = mergeFavorites(
    readLocalFavorites().filter((item) => item.stayId !== favorite.stayId),
    [record],
  );
  writeLocalFavorites(next);
  writeRemovedFavoriteIds(readRemovedFavoriteIds().filter((id) => id !== favorite.stayId));
  void syncFavorite(ownerId, record, favorite.stayId);
}

export async function removeFavorite(ownerId: string, stayId: string): Promise<void> {
  writeLocalFavorites(readLocalFavorites().filter((item) => item.stayId !== stayId));
  writeRemovedFavoriteIds([...readRemovedFavoriteIds().filter((id) => id !== stayId), stayId]);
  void syncFavorite(ownerId, null, stayId);
}

/** Adds the stay to favorites, or removes it when it is already saved. Returns true when it is saved. */
export async function toggleFavoriteStay(stay: Omit<FavoriteRecord, "savedAt">): Promise<boolean> {
  try {
    const ownerId = getLocalOwnerId();
    const saved = readLocalFavorites().some((item) => item.stayId === stay.stayId);
    if (saved) {
      await removeFavorite(ownerId, stay.stayId);
      return false;
    }
    await saveFavorite(ownerId, stay);
    return true;
  } catch {
    return false;
  }
}

/** Local favorites, merged with this session's Firebase copy when the database is reachable. */
export async function getFavorites(): Promise<FavoriteRecord[]> {
  const local = readLocalFavorites();
  try {
    const remote = await readRemoteFavorites(getLocalOwnerId());
    if (!remote) return local;
    const removed = new Set(readRemovedFavoriteIds());
    const merged = mergeFavorites(
      local,
      remote.filter((item) => !removed.has(item.stayId)),
    );
    writeLocalFavorites(merged);
    return merged;
  } catch {
    return local;
  }
}

export async function savePriceAlert(
  ownerId: string,
  alert: Omit<PriceAlertRecord, "id" | "active" | "createdAt">,
): Promise<string | null> {
  try {
    const owner = pathKey(ownerId);
    const database = getHayezDatabase();
    if (!owner || !database || !Number.isFinite(alert.targetPrice)) return null;
    const alertRef = push(ref(database, `${DB_PATHS.priceAlerts}/${owner}`));
    if (!alertRef.key) return null;
    const record: PriceAlertRecord = {
      ...alert,
      id: alertRef.key,
      active: true,
      createdAt: new Date().toISOString(),
    };
    await set(alertRef, record);
    return alertRef.key;
  } catch {
    return null;
  }
}

export async function setPriceAlertActive(ownerId: string, alertId: string, active: boolean): Promise<void> {
  try {
    const owner = pathKey(ownerId);
    const database = getHayezDatabase();
    if (!owner || !database || !alertId) return;
    await set(ref(database, `${DB_PATHS.priceAlerts}/${owner}/${alertId}/active`), active);
  } catch {
    /* Price-alert sync is optional and must not interrupt the page. */
  }
}
