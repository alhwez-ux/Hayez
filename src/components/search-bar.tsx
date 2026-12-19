"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePreferences } from "@/context/preferences";
import { chosenChildAges, partyFromCounts, travellerCount, type GuestParty } from "@/lib/occupancy";
import type { LocalizedText, StaySearchQuery, StayType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DateRangePicker } from "./date-range-picker";
import { GuestPicker } from "./guest-picker";
import { IconPin, IconSearch } from "./icons";

const TYPES: Array<StayType | "all"> = ["all", "hotel", "apartment", "chalet", "resort"];

interface SearchBarProps {
  value: StaySearchQuery;
  destinations: Array<{ id: string; city: LocalizedText }>;
  onSearch: (patch: Pick<StaySearchQuery, "destination" | "guests" | "adults" | "childAges" | "rooms" | "type">) => void;
  onDates: (checkIn: string, checkOut: string) => void;
}

export function SearchBar({ value, destinations, onSearch, onDates }: SearchBarProps) {
  const { dict, locale } = usePreferences();
  const [destination, setDestination] = useState(value.destination ?? "");
  const [checkIn, setCheckIn] = useState(value.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(value.checkOut ?? "");
  const [party, setParty] = useState<GuestParty>(() => partyFromCounts(value));
  const [type, setType] = useState<StayType | "all">(value.type ?? "all");
  const [error, setError] = useState("");

  useEffect(() => setDestination(value.destination ?? ""), [value.destination]);
  useEffect(() => setCheckIn(value.checkIn ?? ""), [value.checkIn]);
  useEffect(() => setCheckOut(value.checkOut ?? ""), [value.checkOut]);
  useEffect(() => {
    setParty(partyFromCounts(value));
  }, [value.adults, value.guests, value.rooms, value.childAges]);
  useEffect(() => setType(value.type ?? "all"), [value.type]);

  function confirmDates(nextIn: string, nextOut: string) {
    if (!nextIn || !nextOut || nextOut <= nextIn) {
      setError(dict.search.dateError);
      return;
    }
    setCheckIn(nextIn);
    setCheckOut(nextOut);
    setError("");
    onDates(nextIn, nextOut);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (checkIn && checkOut && checkOut <= checkIn) {
      setError(dict.search.dateError);
      return;
    }
    const ages = chosenChildAges(party);
    if (!ages) {
      setError(dict.search.ageMissing);
      return;
    }
    setError("");
    const nextCity = destination.trim();
    if (!nextCity) setDestination(value.destination ?? "");
    onSearch({
      destination: nextCity,
      guests: travellerCount(party),
      adults: party.adults,
      childAges: ages,
      rooms: party.rooms,
      type,
    });
  }

  const field =
    "h-12 w-full rounded-2xl border border-line bg-sand/80 px-3 text-sm font-semibold text-ink outline-none transition focus:border-tiffany-500 focus:bg-white focus:ring-4 focus:ring-tiffany-500/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-navy-900";

  return (
    <form
      onSubmit={submit}
      className="overflow-visible rounded-[28px] border border-white/70 bg-white p-3 shadow-card sm:p-4 dark:border-white/10 dark:bg-navy-900"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="block min-w-0 sm:col-span-2 xl:col-span-1">
          <span className="mb-1.5 block text-xs font-bold text-muted">{dict.search.destination}</span>
          <span className="relative block">
            <IconPin className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tiffany-600" />
            <input
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              list="hayez-destinations"
              autoComplete="off"
              placeholder={dict.search.destinationPlaceholder}
              className={cn(field, "ps-10")}
            />
          </span>
          <datalist id="hayez-destinations">
            {destinations.map((destinationOption) => (
              <option key={destinationOption.id} value={destinationOption.city[locale]} />
            ))}
          </datalist>
        </label>
        <DateRangePicker
          className="sm:col-span-2 xl:col-span-2"
          checkIn={checkIn}
          checkOut={checkOut}
          locale={locale}
          checkInLabel={dict.search.checkIn}
          checkOutLabel={dict.search.checkOut}
          prevMonthLabel={dict.search.prevMonth}
          nextMonthLabel={dict.search.nextMonth}
          onConfirm={confirmDates}
        />
        <GuestPicker party={party} onChange={setParty} locale={locale} copy={dict.search} className={field} />
      </div>

      <div className="mt-3 flex flex-col gap-3 xl:flex-row xl:items-end">
        <div className="min-w-0 flex-1">
          <span className="mb-1.5 block text-xs font-bold text-muted">{dict.search.stayType}</span>
          <div className="flex flex-wrap gap-1 rounded-2xl bg-sand p-1 dark:bg-white/5">
            {TYPES.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={type === option}
                onClick={() => setType(option)}
                className={cn(
                  "rounded-xl px-3 py-2 text-sm font-bold transition",
                  type === option
                    ? "bg-white text-navy-900 shadow-sm dark:bg-navy-800 dark:text-white"
                    : "text-muted hover:text-ink dark:hover:text-white",
                )}
              >
                {dict.types[option]}
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-tiffany-500 px-5 text-sm font-extrabold text-navy-950 transition hover:bg-tiffany-400"
        >
          <IconSearch className="h-4 w-4" />
          {dict.search.submit}
        </button>
      </div>
      {error ? <p className="mt-3 text-sm font-semibold text-gold-700">{error}</p> : null}
    </form>
  );
}
