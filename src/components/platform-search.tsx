"use client";

import { useEffect, useState } from "react";
import { usePreferences } from "@/context/preferences";
import { buildOfferRedirectUrl } from "@/lib/deepLinkBuilder";
import { fillTemplate } from "@/lib/i18n";
import { PLATFORM_META, STAY_PLATFORM_IDS } from "@/lib/platforms";
import { trackBookingNavigation } from "@/lib/tracking";
import { nightsBetween } from "@/lib/utils";

export function PlatformSearch({
  city,
  checkIn,
  checkOut,
  guests,
  childAges = [],
  rooms = 1,
}: {
  city: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  childAges?: number[];
  rooms?: number;
}) {
  const { dict, locale, currency } = usePreferences();
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold leading-6 text-muted">{dict.platformSearch.body}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {STAY_PLATFORM_IDS.map((platform) => {
          const platformName = PLATFORM_META[platform][locale];
          const label = fillTemplate(dict.platformSearch.action, { platform: platformName, city });
          const href = buildOfferRedirectUrl({
            platformId: platform,
            stayName: "",
            city,
            checkIn,
            checkOut,
            guests,
            adults: guests,
            childAges,
            rooms,
            currency,
            lang: locale,
            unitType: "stay",
          });
          const nights = nightsBetween(checkIn, checkOut);
          return (
            <a
              key={platform}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => {
                setToast(label);
                trackBookingNavigation(
                  event,
                  {
                    platformId: platform,
                    stayName: "",
                    city,
                    checkIn,
                    checkOut,
                    guests,
                    adults: guests,
                    childAges,
                    rooms,
                    currency,
                    lang: locale,
                    unitType: "stay",
                  },
                  {
                    stayId: `platform-search-${platform}`,
                    stayName: label,
                    propertyName: city,
                    stayType: "hotel",
                    city,
                    platform,
                    pricePerNightSar: 0,
                    nightlyPrice: 0,
                    totalPrice: 0,
                    priceShown: 0,
                    nights,
                    guests: guests + childAges.length,
                    currency,
                    locale,
                  },
                );
              }}
              className="flex items-center justify-between gap-3 rounded-3xl border border-line bg-white px-4 py-4 text-start shadow-sm transition hover:border-tiffany-400 dark:border-white/10 dark:bg-navy-900"
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-extrabold text-ink dark:text-white">
                  <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PLATFORM_META[platform].color }} />
                  {platformName}
                </span>
                <span className="mt-1 block text-sm font-bold text-muted">{label}</span>
              </span>
              <span className="shrink-0 text-lg font-extrabold text-tiffany-700 dark:text-tiffany-300" aria-hidden>
                ↗
              </span>
            </a>
          );
        })}
      </div>
      {toast ? (
        <p className="fixed inset-x-4 bottom-4 z-[90] mx-auto max-w-md rounded-2xl bg-navy-900 px-4 py-3 text-center text-sm font-bold text-white shadow-card dark:bg-tiffany-400 dark:text-navy-950">
          {toast}
        </p>
      ) : null}
    </div>
  );
}
