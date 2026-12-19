import type { StaySearchQuery, UnifiedStay } from "../types";

/**
 * One travel source, normalized to UnifiedStay.
 * Replace MockStayProvider with HTTP adapters; keep platform payloads inside the adapter.
 */
export interface StayProvider {
  readonly id: string;
  search(query: StaySearchQuery): Promise<UnifiedStay[]>;
}
