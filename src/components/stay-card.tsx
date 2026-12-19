"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { usePreferences } from "@/context/preferences";
import { buildGoHref } from "@/lib/go-link";
import { BUDGET_NIGHTLY_SAR, isDatedOffer } from "@/lib/search";
import { formatExactMoney, formatNumber } from "@/lib/currency";
import { presentStayPrice } from "@/lib/pricing";
import { bookOnLabel, fillTemplate, guestsLabel, lowestViaLabel, nightsLabel, priceBreakdown, redirectToast, reviewsLabel } from "@/lib/i18n";
import { PLATFORM_META, STAY_PLATFORM_IDS, platformById } from "@/lib/platforms";
import { createClickId } from "@/lib/tracking";
import type { Amenity, DisplayCurrency, RankedOffer, ScoredStay } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  IconBeach,
  IconBreakfast,
  IconCancel,
  IconExternal,
  IconFamily,
  IconGym,
  IconKitchen,
  IconParking,
  IconPool,
  IconSpark,
  IconView,
  IconWifi,
} from "./icons";

const AMENITY_ICON: Record<Amenity, typeof IconWifi> = {
  wifi: IconWifi,
  pool: IconPool,
  view: IconView,
  freeCancellation: IconCancel,
  parking: IconParking,
  breakfast: IconBreakfast,
  kitchen: IconKitchen,
  beach: IconBeach,
  gym: IconGym,
  family: IconFamily,
};

function offerDisplay(offer: RankedOffer, nights: number, currency: DisplayCurrency) {
  const price = presentStayPrice(offer, nights, currency);
  return {
    base: price.baseStay,
    taxes: price.taxesStay,
    nightly: price.nightlyAllIn,
    stay: price.totalStayAllIn,
  };
}

const HAYEZ_MARK = "/hayez-logo.jpg";

function PropertyMark({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 bg-white">
      <img src={HAYEZ_MARK} alt={label} className="h-full w-full object-contain" />
    </div>
  );
}

const AMENITY_PRIORITY: Amenity[] = [
  "wifi",
  "pool",
  "view",
  "freeCancellation",
  "beach",
  "kitchen",
  "breakfast",
  "family",
];

function ratingTierLabel(score: number, labels: { acceptable: string; satisfactory: string; good: string; veryGood: string; excellent: string }): string | null {
  if (score >= 90) return labels.excellent;
  if (score >= 80) return labels.veryGood;
  if (score >= 70) return labels.good;
  if (score >= 60) return labels.satisfactory;
  if (score >= 50) return labels.acceptable;
  return null;
}

export function StayCard({
  stay,
  nights,
  checkIn,
  checkOut,
  guests,
  adults,
  childAges = [],
  rooms = 1,
  live = false,
}: {
  stay: ScoredStay;
  nights: number;
  checkIn: string;
  checkOut: string;
  guests: number;
  adults?: number;
  childAges?: number[];
  rooms?: number;
  /** True when the prices on this card came from the live provider. */
  live?: boolean;
}) {
  const { dict, locale, currency } = usePreferences();
  const [toast, setToast] = useState("");
  const [photoCursor, setPhotoCursor] = useState(0);
  const [deadPhotos, setDeadPhotos] = useState<Record<string, true>>({});
  const photos = stay.images.filter((src) => src.startsWith("https://") && !deadPhotos[src]);
  const location =
    locale === "ar"
      ? `${stay.neighborhood.ar} · ${stay.city.ar}`
      : `${stay.neighborhood.en} · ${stay.city.en}`;
  const ratingTier = ratingTierLabel(stay.aggregateRating, dict.filters);
  const cheapest = stay.lowestOffer;
  const confirmed = isDatedOffer(cheapest);
  const datedOffers = stay.visibleOffers.filter((offer) => isDatedOffer(offer));
  const pricedPlatforms = new Set(datedOffers.map((offer) => offer.platform));
  const searchPlatforms = STAY_PLATFORM_IDS.filter((platform) => platform !== "googlehotels" && !pricedPlatforms.has(platform));
  const platformName = PLATFORM_META[cheapest.platform][locale];
  const source = platformById(cheapest.platform);
  const priced = offerDisplay(cheapest, nights, currency);
  const shownAmenities = AMENITY_PRIORITY.filter((amenity) => stay.amenities.includes(amenity)).slice(0, 4);

  useEffect(() => {
    setPhotoCursor(0);
    setDeadPhotos({});
  }, [stay.id]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const cardName = stay.name[locale].trim();
  const cardCity = stay.city[locale].trim();

  function goFor(platform: RankedOffer["platform"], offer?: RankedOffer): string {
    const row = offer ? offerDisplay(offer, nights, currency) : null;
    return buildGoHref({
      propertyToken: stay.propertyToken,
      platform,
      propertyName: cardName,
      city: cardCity,
      checkIn,
      checkOut,
      adults: adults ?? guests,
      children: childAges.length,
      childAges,
      currency,
      directOfferUrl: offer?.directOfferUrl,
      stayId: stay.id,
      stayName: cardName,
      stayType: stay.type,
      nights,
      nightlyPrice: row?.nightly ?? 0,
      totalPrice: row?.stay ?? 0,
      lang: locale,
      rooms,
    });
  }

  function actionLabel(offer: RankedOffer): string {
    if (offer.platform === "googlehotels") return dict.card.viewOffers;
    return bookOnLabel(PLATFORM_META[offer.platform][locale], locale);
  }

  const sourceBadge =
    !confirmed || cheapest.platform === "googlehotels"
      ? null
      : source.category === "hotel_chain"
        ? dict.card.badgeChain
        : source.category === "local_chalets" && stay.type === "chalet"
          ? dict.card.badgeChalet
          : source.category === "local_chalets"
            ? dict.card.badgeLocal
            : lowestViaLabel(platformName, locale);

  function rememberClick(event: MouseEvent<HTMLAnchorElement>, platform: RankedOffer["platform"]) {
    const url = new URL(event.currentTarget.href, window.location.origin);
    if (!url.searchParams.get("clickId")) {
      url.searchParams.set("clickId", createClickId());
      event.currentTarget.href = `${url.pathname}${url.search}`;
    }
    const destination =
      platform === "googlehotels" ? (locale === "ar" ? "منصة الحجز" : "the booking site") : PLATFORM_META[platform][locale];
    setToast(redirectToast(destination, locale));
  }

  return (
    <article
      className={cn(
        "overflow-hidden rounded-3xl border bg-white shadow-sm dark:bg-navy-900",
        stay.isBestValue
          ? "border-gold-500 ring-2 ring-gold-500/70"
          : "border-line dark:border-white/10",
      )}
    >
      <div className="flex flex-col lg:flex-row">
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden lg:aspect-auto lg:w-72 lg:self-stretch xl:w-80">
          {photos.length === 0 ? (
            <PropertyMark label="حايز | Hayez" />
          ) : (
            <img
              src={photos[photoCursor % photos.length]}
              alt={stay.name[locale]}
              className="absolute inset-0 h-full w-full object-cover"
              onError={() => {
                const src = photos[photoCursor % photos.length];
                if (src) setDeadPhotos((current) => ({ ...current, [src]: true }));
              }}
            />
          )}
          {photos.length > 1 ? (
            <div className="absolute inset-x-3 bottom-3 flex justify-between">
              <button
                type="button"
                aria-label={dict.card.previousPhoto}
                onClick={() => setPhotoCursor((current) => (current - 1 + photos.length) % photos.length)}
                className="rounded-full bg-white/95 px-3 py-1 text-sm font-extrabold text-navy-900"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label={dict.card.nextPhoto}
                onClick={() => setPhotoCursor((current) => (current + 1) % photos.length)}
                className="rounded-full bg-white/95 px-3 py-1 text-sm font-extrabold text-navy-900"
              >
                ›
              </button>
            </div>
          ) : null}
          <div className="absolute start-3 top-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-navy-900">
              {dict.types[stay.type]}
            </span>
            {stay.lowestNightlySar <= BUDGET_NIGHTLY_SAR ? (
              <span className="rounded-full bg-tiffany-500 px-2.5 py-1 text-xs font-extrabold text-navy-950">
                {dict.card.budget}
              </span>
            ) : null}
            {stay.isBestValue ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2.5 py-1 text-xs font-extrabold text-gold-700">
                <IconSpark className="h-3.5 w-3.5" />
                {dict.card.bestValue}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-5 lg:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg font-extrabold text-ink dark:text-white">{stay.name[locale]}</h3>
              <p className="mt-1 text-sm font-semibold text-muted">{location}</p>
              <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink/80 dark:text-slate-300">
                {stay.description[locale]}
              </p>
            </div>
            <div
              className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full bg-tiffany-50 text-center dark:bg-tiffany-400/10"
              title={dict.card.scoreHint}
            >
              <span className="text-lg font-extrabold leading-none tabular-nums text-tiffany-700 dark:text-tiffany-200">
                {formatNumber(stay.smartScore, 1)}
              </span>
              <span className="mt-0.5 text-[10px] font-extrabold text-tiffany-700 dark:text-tiffany-200">
                {dict.card.valueScore}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-navy-900 px-2.5 py-1 text-xs font-extrabold text-white dark:bg-white dark:text-navy-950">
              {formatNumber(stay.aggregateRating, 1)}
              <span className="ms-1 font-semibold opacity-75">{dict.card.outOf}</span>
              {ratingTier ? <span className="ms-1 font-semibold opacity-90">· {ratingTier}</span> : null}
            </span>
            <span className="text-xs font-semibold text-muted">{reviewsLabel(stay.totalReviews, locale)}</span>
            {shownAmenities.map((amenity) => {
              const Icon = AMENITY_ICON[amenity];
              return (
                <span
                  key={amenity}
                  className="inline-flex items-center gap-1 rounded-full bg-sand px-2 py-1 text-[11px] font-bold text-navy-800 dark:bg-white/5 dark:text-slate-200"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {dict.amenities[amenity]}
                </span>
              );
            })}
          </div>

          <div className="flex flex-col gap-4 border-t border-line pt-4 xl:flex-row xl:items-end dark:border-white/10">
            <div className="min-w-0 xl:max-w-xl xl:shrink-0">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">
                {cheapest.priceReference ? dict.card.referencePrice : confirmed ? dict.card.lowest : dict.card.unconfirmedPrice}
              </p>
              <p className="text-2xl font-extrabold tabular-nums text-navy-900 dark:text-white xl:text-3xl">
                {formatExactMoney(priced.stay, currency, locale)}
              </p>
              <p className="text-sm font-extrabold tabular-nums text-navy-800 dark:text-white">
                {formatExactMoney(priced.nightly, currency, locale)} {dict.card.perNight}
              </p>
              <p className="mt-1 text-xs font-semibold leading-5 text-muted">
                {priceBreakdown(
                  locale,
                  formatExactMoney(priced.stay, currency, locale),
                  nightsLabel(nights, locale),
                  formatExactMoney(priced.nightly, currency, locale),
                  formatExactMoney(priced.base, currency, locale),
                  formatExactMoney(priced.taxes, currency, locale),
                )}
              </p>
              <p className="mt-1 text-xs font-semibold text-muted">
                {nightsLabel(nights, locale)} · {guestsLabel(guests, locale)}
              </p>
              {!confirmed ? (
                <p className="mt-2 text-xs font-bold leading-5 text-navy-900 dark:text-gold-100">{dict.card.unconfirmedNotice}</p>
              ) : null}
              {sourceBadge ? (
                <p
                  className="mt-3 inline-flex max-w-full rounded-full px-2.5 py-1 text-[11px] font-extrabold leading-snug text-navy-950"
                  style={{ backgroundColor: source.brandColor }}
                >
                  {sourceBadge}
                </p>
              ) : null}
              <a
                href={goFor(cheapest.platform, cheapest)}
                data-hayez-book
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => rememberClick(event, cheapest.platform)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-tiffany-500 px-4 py-3 text-center text-sm font-extrabold text-navy-950 transition hover:bg-tiffany-400"
              >
                {actionLabel(cheapest)}
                <IconExternal className="h-4 w-4 shrink-0" />
              </a>
              {searchPlatforms.length > 0 ? (
                <details className="mt-3 rounded-2xl border border-line bg-sand/60 px-3 py-2 dark:border-white/10 dark:bg-white/5">
                  <summary className="cursor-pointer text-xs font-extrabold text-navy-900 dark:text-white">
                    {confirmed ? dict.card.searchOnNoteLive : dict.card.searchMore}
                  </summary>
                  <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">
                    {searchPlatforms.map((platform) => {
                      const name = PLATFORM_META[platform][locale];
                      const href = goFor(platform);
                      return (
                        <li key={platform}>
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(event) => rememberClick(event, platform)}
                            className="flex items-center gap-2 py-1 text-xs font-extrabold text-tiffany-700 hover:underline dark:text-tiffany-300"
                          >
                            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: PLATFORM_META[platform].color }} />
                            {fillTemplate(dict.card.searchOn, { platform: name })}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              ) : null}
            </div>

          {datedOffers.length > 1 ? (
            <div className="min-w-0 xl:flex-1">
              <p className="mb-2 text-xs font-extrabold text-muted">{dict.card.sameStay}</p>
              <ul className="space-y-1.5">
                {datedOffers.map((offer) => {
                  const row = offerDisplay(offer, nights, currency);
                  const isLowest = offer.platform === cheapest.platform && offer.totalNightlyPrice === cheapest.totalNightlyPrice;
                  return (
                    <li
                      key={`${stay.id}-${offer.platform}`}
                      className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-sand/80 px-2.5 py-2 dark:bg-white/5"
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-1.5 font-bold text-ink dark:text-white">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: PLATFORM_META[offer.platform].color }}
                        />
                        <span className="truncate">{PLATFORM_META[offer.platform][locale]}</span>
                      </span>
                      <span className="font-extrabold tabular-nums text-ink dark:text-white">
                        {formatExactMoney(row.stay, currency, locale)}
                      </span>
                      {isLowest ? (
                        <span className="rounded-full bg-tiffany-50 px-1.5 py-0.5 text-[10px] font-extrabold text-tiffany-700 dark:bg-tiffany-400/10 dark:text-tiffany-200">
                          {dict.card.lowest}
                        </span>
                      ) : null}
                      <a
                        href={goFor(offer.platform, offer)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => rememberClick(event, offer.platform)}
                        className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-tiffany-700 hover:underline dark:bg-navy-900 dark:text-tiffany-300"
                      >
                        {actionLabel(offer)}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
        </div>
      </div>
      {toast
        ? createPortal(
            <div
              role="status"
              aria-live="polite"
              className="fixed inset-x-4 bottom-4 z-[90] mx-auto max-w-md rounded-2xl bg-navy-900 px-4 py-3 text-center text-sm font-bold text-white shadow-card dark:bg-tiffany-400 dark:text-navy-950"
            >
              {toast}
            </div>,
            document.body,
          )
        : null}
    </article>
  );
}
