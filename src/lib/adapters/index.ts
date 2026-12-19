import { loadStayCatalog } from "../live-stays";
import { rankStays } from "../search";
import { REFERENCE_STAYS } from "../reference-stays";
import type { ScoredStay, StaySearchQuery, UnifiedStay } from "../types";
import { mergeStays } from "./merge";
import { MockStayProvider } from "./mock-provider";
import type { StayProvider } from "./types";

let provider: StayProvider = new MockStayProvider();

export function setStayProvider(next: StayProvider): void {
  provider = next;
}

export function getStayProvider(): StayProvider {
  return provider;
}

export function getCatalog(): UnifiedStay[] {
  return REFERENCE_STAYS;
}

export async function searchStays(query: StaySearchQuery): Promise<ScoredStay[]> {
  const catalog = await loadStayCatalog({
    destination: query.destination,
    checkIn: query.checkIn,
    checkOut: query.checkOut,
    guests: query.adults ?? query.guests,
    adults: query.adults ?? query.guests,
    childAges: (query.childAges ?? []).filter((age): age is number => age != null),
    currency: "SAR",
  });
  return rankStays(mergeStays([catalog.results]), query);
}

export type { StayProvider } from "./types";
