export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\u0640/g, "")
    .toLowerCase()
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Arabic- and case-insensitive place match. Short fragments do not match unrelated names. */
export function textsMatch(query: string, candidate: string): boolean {
  const left = normalizeText(query);
  const right = normalizeText(candidate);
  if (!left || !right) return false;
  if (left === right) return true;
  const shorter = left.length <= right.length ? left : right;
  const longer = left.length <= right.length ? right : left;
  return shorter.length >= 3 && longer.includes(shorter);
}

/** Google Maps search for this property's official name and city. */
export function mapsReviewsUrl(name: string, city: string): string {
  const query = [name.trim(), city.trim()].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function nightsBetween(checkIn?: string, checkOut?: string): number {
  if (!checkIn || !checkOut) return 2;
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  const diff = (end.getTime() - start.getTime()) / 86_400_000;
  if (!Number.isFinite(diff) || diff <= 0) return 2;
  return Math.round(diff);
}

export function roundScore(value: number): number {
  return Math.round(value * 10) / 10;
}
