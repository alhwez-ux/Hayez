import { ESTIMATED_TAX_RATE, fromSar, toSar } from "./currency";
import type { DisplayCurrency, Offer } from "./types";

/**
 * One all-in amount is authoritative for each quote.
 * - Nightly source: totalStayAllIn = nightlyAllIn * nights
 * - Stay source: nightlyAllIn = totalStayAllIn / nights
 * Taxes are a slice of that same all-in amount. They are never added on top, and nights are applied once.
 */

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function normalizeNights(nights: number): number {
  if (!Number.isFinite(nights) || nights <= 0) return 1;
  return Math.round(nights);
}

/** Partition an all-in amount so base + taxes equals that amount to the cent. */
export function splitAllIn(allIn: number, taxRate = ESTIMATED_TAX_RATE): { base: number; taxes: number } {
  const total = roundMoney(Math.max(0, allIn));
  const rate = taxRate > 0 ? taxRate : 0;
  let taxes = roundMoney(total - total / (1 + rate));
  if (taxes < 0) taxes = 0;
  if (taxes > total) taxes = total;
  const base = roundMoney(total - taxes);
  taxes = roundMoney(total - base);
  return { base, taxes };
}

export interface StayQuote {
  totalStayAllIn: number;
  nightlyAllIn: number;
  baseStay: number;
  taxesStay: number;
  nights: number;
}

function pinQuote(totalStayAllIn: number, nights: number, taxesStay?: number): StayQuote {
  const n = normalizeNights(nights);
  const total = roundMoney(Math.max(0, totalStayAllIn));
  let taxes = taxesStay == null ? splitAllIn(total).taxes : roundMoney(taxesStay);
  if (taxes < 0) taxes = 0;
  if (taxes > total) taxes = total;
  const base = roundMoney(total - taxes);
  taxes = roundMoney(total - base);
  return {
    totalStayAllIn: total,
    nightlyAllIn: roundMoney(total / n),
    baseStay: base,
    taxesStay: taxes,
    nights: n,
  };
}

/** Nightly all-in is the source. The stay total is that rate times nights, once. */
export function quoteFromNightlyAllIn(nightlyAllIn: number, nights: number, taxRate = ESTIMATED_TAX_RATE): StayQuote {
  const n = normalizeNights(nights);
  const nightly = roundMoney(Math.max(0, nightlyAllIn));
  return pinQuote(nightly * n, n, splitAllIn(nightly * n, taxRate).taxes);
}

/** Stay all-in from the source is authoritative. Nightly is the quotient, not a second price. */
export function quoteFromStayAllIn(totalStayAllIn: number, nights: number, taxesStay?: number): StayQuote {
  return pinQuote(totalStayAllIn, nights, taxesStay);
}

export interface StayAmountInput {
  nights: number;
  /** All-in for the whole stay, as the provider returned it. */
  stayAllIn?: number;
  /** All-in for one night, as the provider returned it. */
  nightlyAllIn?: number;
  /** Pre-tax amount for the whole stay. */
  stayBeforeTax?: number;
  /** Pre-tax amount for one night. */
  nightlyBeforeTax?: number;
  /** Tax total for the whole stay, already included in the all-in figure. */
  taxesStay?: number;
}

/**
 * Read a provider all-in figure once.
 * A "total" that is really a nightly rate is multiplied by nights one time.
 * A real stay total is kept as-is and is never multiplied again.
 */
export function readStayAllIn(input: StayAmountInput): StayQuote | null {
  const nights = normalizeNights(input.nights);
  const stay = positive(input.stayAllIn);
  const nightly = positive(input.nightlyAllIn);
  let totalStayAllIn: number | undefined;

  if (stay != null && nightly != null) {
    if (nights <= 1) totalStayAllIn = roundMoney(Math.max(stay, nightly));
    else if (stay <= nightly * 1.25) totalStayAllIn = roundMoney(nightly * nights);
    else totalStayAllIn = roundMoney(stay);
  } else if (stay != null) {
    totalStayAllIn = roundMoney(stay);
  } else if (nightly != null) {
    totalStayAllIn = roundMoney(nightly * nights);
  }

  if (totalStayAllIn == null || totalStayAllIn <= 0) return null;

  const taxesStay = includedTaxes(totalStayAllIn, nights, input);
  return quoteFromStayAllIn(totalStayAllIn, nights, taxesStay);
}

function includedTaxes(totalStayAllIn: number, nights: number, input: StayAmountInput): number | undefined {
  const direct = positive(input.taxesStay);
  if (direct != null && direct <= totalStayAllIn + 0.01) return Math.min(direct, totalStayAllIn);

  const stayBefore = positive(input.stayBeforeTax);
  const nightlyBefore = positive(input.nightlyBeforeTax);
  if (stayBefore != null) {
    const beforeIsNightly = nights > 1 && nightlyBefore != null && stayBefore <= nightlyBefore * 1.25;
    const base = beforeIsNightly ? stayBefore * nights : stayBefore;
    if (base <= totalStayAllIn + 0.01) return roundMoney(totalStayAllIn - Math.min(base, totalStayAllIn));
  }
  if (nightlyBefore != null) {
    const base = nightlyBefore * nights;
    if (base <= totalStayAllIn + 0.01) return roundMoney(totalStayAllIn - base);
  }
  return undefined;
}

function positive(value: number | undefined): number | undefined {
  return value != null && Number.isFinite(value) && value > 0 ? value : undefined;
}

function taxRatio(offer: Offer): number {
  const nightly = positive(offer.totalNightlyPrice) ?? positive(offer.pricePerNight);
  if (nightly == null) return 0;
  const taxes = Number.isFinite(offer.taxesAndFees) ? Math.max(0, offer.taxesAndFees) : 0;
  return Math.min(1, taxes / nightly);
}

/** Offer amounts in the offer currency, with one nights multiplication or one division. */
export function sourceStayQuote(offer: Offer, nights: number): StayQuote {
  const n = normalizeNights(nights);
  const ratio = taxRatio(offer);
  if (offer.priceBasis === "stay" && positive(offer.quotedStayAllIn) && positive(offer.quotedNights)) {
    const quotedNights = normalizeNights(offer.quotedNights as number);
    const quotedTotal = offer.quotedStayAllIn as number;
    const total = quotedNights === n ? quotedTotal : roundMoney((quotedTotal / quotedNights) * n);
    return quoteFromStayAllIn(total, n, total * ratio);
  }
  const nightly = positive(offer.totalNightlyPrice) ?? positive(offer.pricePerNight) ?? 0;
  const total = roundMoney(nightly * n);
  return quoteFromStayAllIn(total, n, total * ratio);
}

export interface DisplayStayPrice {
  /** Integer all-in for the stay in the display currency. */
  totalStayAllIn: number;
  /** totalStayAllIn / nights. */
  nightlyAllIn: number;
  /** Integer base. baseStay + taxesStay === totalStayAllIn. */
  baseStay: number;
  taxesStay: number;
  nights: number;
}

/**
 * Convert the stay all-in once, round that total once, then derive the nightly average and the tax split from it.
 */
export function presentStayPrice(offer: Offer, nights: number, displayCurrency: DisplayCurrency): DisplayStayPrice {
  const source = sourceStayQuote(offer, nights);
  const converted = fromSar(toSar(source.totalStayAllIn, offer.currency), displayCurrency);
  const totalStayAllIn = Math.max(0, Math.round(converted));
  const ratio = source.totalStayAllIn > 0 ? source.taxesStay / source.totalStayAllIn : 0;
  let taxesStay = Math.round(totalStayAllIn * ratio);
  if (taxesStay < 0) taxesStay = 0;
  if (taxesStay > totalStayAllIn) taxesStay = totalStayAllIn;
  return {
    totalStayAllIn,
    nightlyAllIn: totalStayAllIn / source.nights,
    baseStay: totalStayAllIn - taxesStay,
    taxesStay,
    nights: source.nights,
  };
}

export function nightlyAllInAmount(offer: Pick<Offer, "priceBasis" | "quotedStayAllIn" | "quotedNights" | "totalNightlyPrice" | "pricePerNight">): number {
  if (offer.priceBasis === "stay" && positive(offer.quotedStayAllIn) && positive(offer.quotedNights)) {
    return (offer.quotedStayAllIn as number) / (offer.quotedNights as number);
  }
  return positive(offer.totalNightlyPrice) ?? positive(offer.pricePerNight) ?? 0;
}
