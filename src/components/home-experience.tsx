"use client";

import { useEffect, useMemo, useState } from "react";
import { listDestinations } from "@/lib/adapters/mock-data";
import { usePreferences } from "@/context/preferences";
import { fillTemplate } from "@/lib/i18n";
import {
  BUDGET_NIGHTLY_SAR,
  DEFAULT_CHECK_IN,
  DEFAULT_CHECK_OUT,
  INITIAL_SEARCH,
  countStaysByPlatform,
  rankStays,
  readSavedCity,
  readSavedDates,
  readSavedOptions,
  saveSearchCity,
  saveSearchDates,
  saveSearchOptions,
} from "@/lib/search";
import type { LiveFetchStatus, StayDataMode } from "@/lib/live-stays";
import type { StaySearchQuery, UnifiedStay } from "@/lib/types";
import { nightsBetween, normalizeText } from "@/lib/utils";
import { Filters } from "./filters";
import { Logo, LogoMark } from "./logo";
import { STAY_PLATFORM_IDS } from "@/lib/platforms";
import { PlatformSearch } from "./platform-search";
import { SearchBar } from "./search-bar";
import { SortBar } from "./sort-bar";
import { StayCard } from "./stay-card";

export function HomeExperience() {
  const { dict, currency } = usePreferences();
  const destinations = listDestinations();
  const [query, setQuery] = useState<StaySearchQuery>(INITIAL_SEARCH);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [catalog, setCatalog] = useState<UnifiedStay[]>([]);
  const [mode, setMode] = useState<StayDataMode>("reference");
  const [liveStatus, setLiveStatus] = useState<LiveFetchStatus | null>(null);
  const [liveError, setLiveError] = useState("");
  const [loading, setLoading] = useState(true);
  const [fetchedDestination, setFetchedDestination] = useState<string | null>(null);
  const results = useMemo(() => rankStays(catalog, query), [catalog, query]);
  const platformCounts = useMemo(() => countStaysByPlatform(catalog, query), [catalog, query]);

  useEffect(() => {
    if (!preferencesReady) return;
    const controller = new AbortController();
    const requestedDestination = query.destination ?? "";
    setLoading(true);
    const adults = query.adults ?? query.guests ?? 2;
    const childAges = (query.childAges ?? []).filter((age): age is number => age != null).sort((left, right) => left - right);
    const params = new URLSearchParams({
      city: requestedDestination,
      checkIn: query.checkIn ?? DEFAULT_CHECK_IN,
      checkOut: query.checkOut ?? DEFAULT_CHECK_OUT,
      guests: String(adults),
      adults: String(adults),
      childAges: childAges.join(","),
      currency,
    });
    fetch(`/api/search?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("search failed");
        return response.json() as Promise<{ mode?: StayDataMode; results?: UnifiedStay[]; liveStatus?: LiveFetchStatus; liveError?: string; checkIn?: string; checkOut?: string }>;
      })
      .then((data) => {
        setCatalog(Array.isArray(data.results) ? data.results : []);
        setMode(data.mode === "live" ? "live" : "reference");
        setLiveStatus(data.liveStatus === "live" || data.liveStatus === "disabled" || data.liveStatus === "unavailable" ? data.liveStatus : "unavailable");
        setLiveError(typeof data.liveError === "string" ? data.liveError : "");
        if (data.checkIn && data.checkOut && (data.checkIn !== (query.checkIn ?? "") || data.checkOut !== (query.checkOut ?? ""))) {
          saveSearchDates(data.checkIn, data.checkOut);
          setQuery((current) => ({ ...current, checkIn: data.checkIn, checkOut: data.checkOut }));
        }
        setFetchedDestination(requestedDestination);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setCatalog([]);
        setMode("reference");
        setLiveStatus("unavailable");
        setLiveError("connection failed");
        setFetchedDestination(requestedDestination);
        setLoading(false);
      });
    return () => controller.abort();
  }, [preferencesReady, query.destination, query.checkIn, query.checkOut, query.adults, query.guests, query.childAges, currency]);

  useEffect(() => {
    const savedDates = readSavedDates();
    const savedCity = readSavedCity();
    const savedOptions = readSavedOptions();
    setQuery((current) => ({
      ...current,
      ...savedOptions,
      destination: savedCity ?? current.destination,
      checkIn: savedDates?.checkIn ?? current.checkIn,
      checkOut: savedDates?.checkOut ?? current.checkOut,
    }));
    if (!savedDates) saveSearchDates(DEFAULT_CHECK_IN, DEFAULT_CHECK_OUT);
    setPreferencesReady(true);
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;
    saveSearchCity(query.destination ?? "");
    saveSearchOptions(query);
  }, [preferencesReady, query]);

  function apply(patch: Partial<StaySearchQuery>, scroll = false) {
    setQuery((current) => ({
      ...current,
      ...patch,
      checkIn: current.checkIn,
      checkOut: current.checkOut,
    }));
    if (scroll) {
      document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const nights = nightsBetween(query.checkIn, query.checkOut);
  const destinationQuery = (query.destination ?? "").trim();
  const resultsReady = !loading && fetchedDestination === (query.destination ?? "");
  const showPlatformSearch =
    resultsReady && mode !== "live" && catalog.length === 0 && normalizeText(destinationQuery).length > 0;

  return (
    <div id="top">
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(46,196,182,0.32),transparent_42%),radial-gradient(ellipse_at_bottom_left,rgba(201,132,42,0.18),transparent_36%)]" />
        <LogoMark className="pointer-events-none absolute -bottom-10 end-[-20px] hidden h-72 w-72 text-white/5 sm:block" />
        <div className="shell relative pb-28 pt-12 sm:pt-16 lg:pb-32 lg:pt-20">
          <div className="flex max-w-5xl items-center gap-3">
            <Logo wordmark={false} tone="light" />
            <h1 className="min-w-0 text-balance text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl xl:text-6xl">
              حايز-الخيار الأذكى لاختيار محل الإقامه
            </h1>
          </div>
        </div>
      </section>

      <div className="shell relative z-10 -mt-16">
        <SearchBar
          value={query}
          destinations={destinations}
          onSearch={(patch) => {
            const nextCity = patch.destination?.trim() ?? "";
            apply(
              {
                guests: patch.guests,
                adults: patch.adults,
                childAges: patch.childAges,
                rooms: patch.rooms,
                type: patch.type,
                ...(nextCity ? { destination: nextCity } : {}),
              },
              true,
            );
          }}
          onDates={(checkIn, checkOut) => {
            saveSearchDates(checkIn, checkOut);
            setQuery((current) => ({ ...current, checkIn, checkOut }));
          }}
        />
      </div>

      <section id="results" className="shell grid gap-6 py-8 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[19rem_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pe-1">
          <Filters query={query} counts={platformCounts} onChange={(patch) => apply(patch)} />
        </aside>
        <div className="min-w-0 space-y-4">
        {resultsReady && (liveStatus === "disabled" || liveStatus === "unavailable") ? (
          <p className="rounded-2xl border border-gold-500/50 bg-gold-100 px-4 py-3 text-sm font-extrabold leading-6 text-navy-950">
            {liveStatus === "disabled" ? dict.results.liveDisabled : dict.results.liveUnavailable}
            {liveStatus === "unavailable" && liveError ? <span className="mt-1 block text-xs font-bold">{liveError}</span> : null}
          </p>
        ) : null}
        <SortBar
          sort={query.sort ?? "smart_value"}
          count={showPlatformSearch ? STAY_PLATFORM_IDS.length : results.length}
          heading={
            !resultsReady
              ? dict.results.loading
              : showPlatformSearch
                ? fillTemplate(dict.platformSearch.title, { city: destinationQuery })
                : undefined
          }
          budgetActive={query.maxPriceSar === BUDGET_NIGHTLY_SAR}
          onChange={(sort) => apply({ sort })}
          onBudget={() =>
            apply(query.maxPriceSar === BUDGET_NIGHTLY_SAR ? { maxPriceSar: undefined } : { maxPriceSar: BUDGET_NIGHTLY_SAR })
          }
        />
        {resultsReady && mode === "reference" && liveStatus !== "disabled" && liveStatus !== "unavailable" ? (
          <p className="rounded-2xl border border-gold-500/40 bg-gold-100 px-4 py-3 text-sm font-extrabold leading-6 text-navy-950">
            {dict.results.referenceBanner}
          </p>
        ) : null}
        <p className="text-xs font-semibold text-muted">
          {mode === "live" ? dict.results.liveNote : dict.results.sampleNote}
        </p>
        {!resultsReady ? (
          <p className="rounded-3xl bg-white px-6 py-10 text-center text-sm font-extrabold text-muted dark:bg-navy-900">
            {dict.results.loading}
          </p>
        ) : showPlatformSearch ? (
          <PlatformSearch
            city={destinationQuery}
            checkIn={query.checkIn ?? DEFAULT_CHECK_IN}
            checkOut={query.checkOut ?? DEFAULT_CHECK_OUT}
            guests={query.adults ?? query.guests ?? 2}
            childAges={query.childAges ?? []}
            rooms={query.rooms ?? 1}
          />
        ) : results.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center dark:border-white/10 dark:bg-navy-900">
            <h2 className="text-lg font-extrabold text-ink dark:text-white">{dict.results.emptyTitle}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">{dict.results.emptyBody}</p>
            <button
              type="button"
              onClick={() =>
                apply({
                  minPriceSar: undefined,
                  maxPriceSar: undefined,
                  minRating: 0,
                  platforms: [],
                  amenities: [],
                })
              }
              className="mt-5 rounded-full bg-navy-900 px-4 py-2 text-sm font-extrabold text-white dark:bg-tiffany-400 dark:text-navy-950"
            >
              {dict.results.reset}
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {results.map((stay) => (
              <StayCard
                key={stay.id}
                stay={stay}
                nights={nights}
                checkIn={query.checkIn ?? DEFAULT_CHECK_IN}
                checkOut={query.checkOut ?? DEFAULT_CHECK_OUT}
                guests={(query.adults ?? query.guests ?? 2) + (query.childAges?.length ?? 0)}
                adults={query.adults ?? query.guests ?? 2}
                childAges={query.childAges ?? []}
                rooms={query.rooms ?? 1}
                live={mode === "live" || liveStatus === "live"}
              />
            ))}
          </div>
        )}
        </div>
      </section>
    </div>
  );
}
