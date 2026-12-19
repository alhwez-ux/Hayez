import type { UnifiedStay } from "../types";

/** Fold several provider payloads that share a stay id into one card with many offers. */
export function mergeStays(groups: UnifiedStay[][]): UnifiedStay[] {
  const merged = new Map<string, UnifiedStay>();

  for (const stay of groups.flat()) {
    const current = merged.get(stay.id);
    if (!current) {
      merged.set(stay.id, {
        ...stay,
        offers: [...stay.offers],
        amenities: [...stay.amenities],
        images: [...stay.images],
      });
      continue;
    }

    const platforms = new Set(current.offers.map((offer) => offer.platform));
    for (const offer of stay.offers) {
      if (!platforms.has(offer.platform)) {
        current.offers.push(offer);
        platforms.add(offer.platform);
      }
    }
  }

  return [...merged.values()];
}
