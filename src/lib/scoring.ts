import { toSar } from "./currency";
import { nightlyAllInAmount } from "./pricing";
import type { Offer, UnifiedStay } from "./types";
import { clamp, roundScore } from "./utils";

/**
 * Smart Value Score (0–100)
 *
 * 1. Weighted rating — Bayesian average of the normalized 0–100 score.
 *    A prior of 78 with strength 50 keeps a handful of reviews from outranking
 *    a well-reviewed stay.
 * 2. Price score — all-in nightly price versus other stays of the same type
 *    in the same city (leave-one-out average). 50 means "at the market",
 *    each 10% cheaper adds 10 points, each 10% pricier removes 10.
 * 3. Smart score = 60% weighted rating + 40% price score.
 */
export const RATING_WEIGHT = 0.6;
export const PRICE_WEIGHT = 0.4;
export const RATING_PRIOR = 78;
export const PRIOR_STRENGTH = 50;

/** All-in for one night. Taxes already inside the quote are not added again. */
export function allInNightly(offer: Offer): number {
  return nightlyAllInAmount(offer);
}

export function weightedRating(normalizedRating: number, reviewCount: number): number {
  const reviews = Math.max(0, reviewCount);
  const total = reviews + PRIOR_STRENGTH;
  return (reviews / total) * normalizedRating + (PRIOR_STRENGTH / total) * RATING_PRIOR;
}

export function relativePriceScore(price: number, peerAverage: number): number {
  if (peerAverage <= 0 || price <= 0) return 50;
  const ratio = price / peerAverage;
  return clamp(50 + (1 - ratio) * 100, 0, 100);
}

export function smartValueScore(ratingScore: number, priceScore: number): number {
  return roundScore(RATING_WEIGHT * ratingScore + PRICE_WEIGHT * priceScore);
}

export function aggregateRating(offers: Offer[]): { rating: number; reviews: number } {
  if (offers.length === 0) return { rating: RATING_PRIOR, reviews: 0 };
  const reviews = offers.reduce((sum, offer) => sum + offer.reviewCount, 0);
  const confidence = Math.max(...offers.map((offer) => offer.reviewCount));
  if (reviews === 0) return { rating: RATING_PRIOR, reviews: 0 };
  const rating =
    offers.reduce((sum, offer) => sum + offer.normalizedRating * offer.reviewCount, 0) / reviews;
  return { rating, reviews: confidence };
}

export function stayAllInPrice(stay: Pick<UnifiedStay, "offers">): number {
  const prices = stay.offers.map((offer) => toSar(allInNightly(offer), offer.currency));
  return Math.min(...prices);
}
