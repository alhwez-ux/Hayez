import { referenceStaysFor } from "../reference-stays";
import type { StaySearchQuery, UnifiedStay } from "../types";
import type { StayProvider } from "./types";

/** Official reference properties only. Live quotes go through loadStayCatalog. */
export class MockStayProvider implements StayProvider {
  readonly id = "reference-catalog";

  async search(query: StaySearchQuery): Promise<UnifiedStay[]> {
    return referenceStaysFor(query.destination);
  }
}
