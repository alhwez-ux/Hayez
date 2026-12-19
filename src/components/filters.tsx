"use client";

import { useState } from "react";
import { usePreferences } from "@/context/preferences";
import { formatMoney, fromSar, toSar } from "@/lib/currency";
import { PRICE_RANGE_MAX_SAR } from "@/lib/search";
import { PLATFORM_META, STAY_PLATFORMS, type PlatformCategory } from "@/lib/platforms";
import type { Amenity, Platform, StaySearchQuery } from "@/lib/types";
import { cn } from "@/lib/utils";

const QUICK_AMENITIES: Amenity[] = ["wifi", "pool", "view", "freeCancellation"];
const PRICE_CEILING_SAR = PRICE_RANGE_MAX_SAR;
type PlatformGroup = "all" | PlatformCategory;

interface FiltersProps {
  query: StaySearchQuery;
  onChange: (patch: Partial<StaySearchQuery>) => void;
  counts?: Partial<Record<Platform, number>>;
}

export function Filters({ query, onChange, counts = {} }: FiltersProps) {
  const { dict, locale, currency } = usePreferences();
  const [platformGroup, setPlatformGroup] = useState<PlatformGroup>("all");
  const [platformSearch, setPlatformSearch] = useState("");
  const platforms = query.platforms ?? [];
  const amenities = query.amenities ?? [];
  const minRating = query.minRating ?? 0;
  const sliderMax = Math.max(50, Math.round(fromSar(PRICE_CEILING_SAR, currency)));
  const maxDisplay = Math.round(fromSar(query.maxPriceSar ?? PRICE_CEILING_SAR, currency));
  const minDisplay = query.minPriceSar != null ? String(Math.round(fromSar(query.minPriceSar, currency))) : "";
  const step = currency === "USD" ? 10 : 25;
  const filtersActive =
    (query.minPriceSar ?? 0) > 0 ||
    query.maxPriceSar != null ||
    minRating > 0 ||
    platforms.length > 0 ||
    amenities.length > 0;
  const platformNeedle = platformSearch.trim().toLowerCase();
  const visiblePlatforms = STAY_PLATFORMS.filter((item) => platformGroup === "all" || item.category === platformGroup).filter((item) => {
    if (!platformNeedle) return true;
    return item.nameAr.includes(platformSearch.trim()) || item.nameEn.toLowerCase().includes(platformNeedle) || item.id.includes(platformNeedle);
  });

  function togglePlatform(platform: Platform) {
    const next = platforms.includes(platform)
      ? platforms.filter((item) => item !== platform)
      : [...platforms, platform];
    onChange({ platforms: next });
  }

  function toggleAmenity(amenity: Amenity) {
    const next = amenities.includes(amenity)
      ? amenities.filter((item) => item !== amenity)
      : [...amenities, amenity];
    onChange({ amenities: next });
  }

  function chip(active: boolean) {
    return cn(
      "shrink-0 rounded-full border px-3 py-1.5 text-sm font-bold transition",
      active
        ? "border-transparent bg-navy-900 text-white dark:bg-tiffany-400 dark:text-navy-950"
        : "border-line bg-white text-ink hover:border-tiffany-400 dark:border-white/10 dark:bg-white/5 dark:text-white",
    );
  }

  return (
    <section className="@container rounded-3xl border border-line bg-white p-4 dark:border-white/10 dark:bg-navy-900">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-extrabold text-ink dark:text-white">{dict.filters.title}</h2>
        {filtersActive ? (
          <button
            type="button"
            onClick={() =>
              onChange({
                minPriceSar: undefined,
                maxPriceSar: undefined,
                minRating: 0,
                platforms: [],
                amenities: [],
              })
            }
            className="text-xs font-extrabold text-tiffany-700 hover:underline dark:text-tiffany-300"
          >
            {dict.filters.clear}
          </button>
        ) : null}
      </div>

      <div className="grid gap-4 @min-[36rem]:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3 text-xs font-bold text-muted">
            <span>{dict.filters.price}</span>
            <span className="flex items-center gap-2 tabular-nums text-ink dark:text-white">
              {query.maxPriceSar == null
                ? dict.filters.anyPrice
                : `${dict.filters.upTo} ${formatMoney(query.maxPriceSar, currency, locale)}`}
              {query.maxPriceSar != null ? (
                <button
                  type="button"
                  onClick={() => onChange({ maxPriceSar: undefined })}
                  className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-extrabold text-navy-900 dark:bg-white/10 dark:text-white"
                >
                  {dict.filters.anyPrice}
                </button>
              ) : null}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <label className="sr-only" htmlFor="min-price">
              {dict.filters.min}
            </label>
            <input
              id="min-price"
              inputMode="numeric"
              placeholder={dict.filters.min}
              value={minDisplay}
              onChange={(event) => {
                const raw = event.target.value.replace(/[^\d]/g, "");
                if (!raw) {
                  onChange({ minPriceSar: undefined });
                  return;
                }
                onChange({ minPriceSar: Math.round(toSar(Number(raw), currency)) });
              }}
              className="h-10 w-24 rounded-xl border border-line bg-sand px-2 text-sm font-bold tabular-nums outline-none focus:border-tiffany-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
            <input
              type="range"
              min={0}
              max={sliderMax}
              step={step}
              value={Math.min(maxDisplay, sliderMax)}
              aria-label={dict.filters.max}
              onChange={(event) => {
                const display = Number(event.target.value);
                if (display >= sliderMax) {
                  onChange({ maxPriceSar: undefined });
                  return;
                }
                onChange({ maxPriceSar: Math.round(toSar(display, currency)) });
              }}
              className="w-full"
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold text-muted">{dict.filters.rating}</p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: 0, label: dict.filters.anyRating },
                { value: 50, label: dict.filters.acceptable },
                { value: 60, label: dict.filters.satisfactory },
                { value: 70, label: dict.filters.good },
                { value: 80, label: dict.filters.veryGood },
                { value: 90, label: dict.filters.excellent },
              ] as const
            ).map((rating) => (
              <button
                key={rating.value}
                type="button"
                aria-pressed={minRating === rating.value}
                onClick={() => onChange({ minRating: rating.value })}
                className={chip(minRating === rating.value)}
              >
                {rating.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-xs font-bold text-muted">{dict.filters.platforms}</p>
        <div className="mb-2 flex flex-wrap gap-2">
          {(
            [
              ["all", dict.filters.groups.all],
              ["local_chalets", dict.filters.groups.local],
              ["ota", dict.filters.groups.ota],
              ["metasearch", dict.filters.groups.meta],
              ["hotel_chain", dict.filters.groups.chain],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={platformGroup === id}
              onClick={() => setPlatformGroup(id)}
              className={chip(platformGroup === id)}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={platformSearch}
          onChange={(event) => setPlatformSearch(event.target.value)}
          placeholder={dict.filters.platformSearch}
          aria-label={dict.filters.platformSearch}
          className="mb-2 h-10 w-full rounded-xl border border-line bg-sand px-3 text-sm font-bold outline-none focus:border-tiffany-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
        />
        <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto pe-1">
          {visiblePlatforms.length === 0 ? (
            <p className="text-xs font-semibold text-muted">{dict.filters.noPlatforms}</p>
          ) : (
            visiblePlatforms.map((platform) => (
              <button
                key={platform.id}
                type="button"
                aria-pressed={platforms.includes(platform.id)}
                onClick={() => togglePlatform(platform.id)}
                className={chip(platforms.includes(platform.id))}
              >
                <span
                  className="me-1.5 inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: PLATFORM_META[platform.id].color }}
                />
                {PLATFORM_META[platform.id][locale]}
                <span className="ms-1.5 rounded-full bg-black/10 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums dark:bg-white/15">
                  {counts[platform.id] ?? 0}
                </span>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-xs font-bold text-muted">{dict.filters.amenities}</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_AMENITIES.map((amenity) => (
            <button
              key={amenity}
              type="button"
              aria-pressed={amenities.includes(amenity)}
              onClick={() => toggleAmenity(amenity)}
              className={chip(amenities.includes(amenity))}
            >
              {dict.amenities[amenity]}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
