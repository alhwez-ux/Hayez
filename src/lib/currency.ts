import type { DisplayCurrency, Locale, OfferCurrency } from "./types";

export function formatNumber(value: number, digits = 0): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

/** Approximate SAR value of one unit. Static preview rates, swapped for a live FX source later. */
export const SAR_RATES: Record<OfferCurrency, number> = {
  SAR: 1,
  USD: 3.75,
  AED: 1.0209,
  QAR: 1.0302,
  GBP: 4.9,
  EUR: 4.35,
  TRY: 0.11,
};

/** Included VAT share used when a reference quote has no separate tax figure. It partitions an all-in amount; it is never added on top. */
export const ESTIMATED_TAX_RATE = 0.15;

export const DISPLAY_CURRENCIES: DisplayCurrency[] = ["SAR", "USD", "AED"];

export function toSar(amount: number, currency: OfferCurrency): number {
  return amount * SAR_RATES[currency];
}

export function fromSar(amountSar: number, currency: DisplayCurrency): number {
  return amountSar / SAR_RATES[currency];
}

const CURRENCY_LABEL: Record<Locale, Record<DisplayCurrency, string>> = {
  ar: { SAR: "ر.س", USD: "دولار", AED: "د.إ" },
  en: { SAR: "SAR", USD: "USD", AED: "AED" },
};

export function formatMoney(amountSar: number, currency: DisplayCurrency, locale: Locale): string {
  const value = Math.round(fromSar(amountSar, currency));
  return `${formatNumber(value)} ${CURRENCY_LABEL[locale][currency]}`;
}

/** Formats an amount that is already in the display currency. */
export function formatDisplayMoney(amount: number, currency: DisplayCurrency, locale: Locale): string {
  return `${formatNumber(Math.round(amount))} ${CURRENCY_LABEL[locale][currency]}`;
}

/** Keeps a half or a hundredth so an average nightly rate still divides back into the stay total. */
export function formatExactMoney(amount: number, currency: DisplayCurrency, locale: Locale): string {
  const rounded = Math.round(amount * 100) / 100;
  const digits = decimalDigits(rounded);
  return `${formatNumber(rounded, digits)} ${CURRENCY_LABEL[locale][currency]}`;
}

function decimalDigits(amount: number): number {
  if (Math.abs(amount - Math.round(amount)) < 1e-9) return 0;
  if (Math.abs(amount * 10 - Math.round(amount * 10)) < 1e-9) return 1;
  return 2;
}
