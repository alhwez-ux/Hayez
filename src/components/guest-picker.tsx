"use client";

import { useEffect, useId, useRef, useState } from "react";
import { childAgeLabel, occupancyLabel } from "@/lib/i18n";
import {
  ADULTS_MAX,
  ADULTS_MIN,
  CHILD_AGE_MAX,
  CHILDREN_MAX,
  ROOMS_MAX,
  ROOMS_MIN,
  setAdults,
  setChildAge,
  setChildCount,
  setRooms,
  type GuestParty,
} from "@/lib/occupancy";
import type { Locale } from "@/lib/types";
import { cn } from "@/lib/utils";

interface GuestCopy {
  guests: string;
  adults: string;
  adultsHint: string;
  children: string;
  childrenHint: string;
  rooms: string;
  occupancyDone: string;
  childAge: string;
  ageNeeded: string;
  ageMissing: string;
  decrease: string;
  increase: string;
}

export function GuestPicker({
  party,
  onChange,
  locale,
  copy,
  className,
}: {
  party: GuestParty;
  onChange: (party: GuestParty) => void;
  locale: Locale;
  copy: GuestCopy;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const [ageError, setAgeError] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const summary = occupancyLabel(party.adults, party.childAges.length, party.rooms, locale);
  const agesMissing = party.childAges.some((age) => age == null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function finish() {
    if (agesMissing) {
      setAgeError(true);
      return;
    }
    setAgeError(false);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative min-w-0">
      <span className="mb-1.5 block text-xs font-bold text-muted">{copy.guests}</span>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className={cn(className, "flex items-center text-start leading-5")}
      >
        <span className="line-clamp-2">{summary}</span>
      </button>
      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label={copy.guests}
          className="absolute end-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-4 shadow-card dark:border-white/10 dark:bg-navy-900"
        >
          <Stepper
            label={copy.adults}
            hint={copy.adultsHint}
            value={party.adults}
            min={ADULTS_MIN}
            max={ADULTS_MAX}
            decreaseLabel={`${copy.decrease} ${copy.adults}`}
            increaseLabel={`${copy.increase} ${copy.adults}`}
            onChange={(value) => onChange(setAdults(party, value))}
          />
          <Stepper
            label={copy.children}
            hint={copy.childrenHint}
            value={party.childAges.length}
            min={0}
            max={CHILDREN_MAX}
            decreaseLabel={`${copy.decrease} ${copy.children}`}
            increaseLabel={`${copy.increase} ${copy.children}`}
            onChange={(value) => {
              setAgeError(false);
              onChange(setChildCount(party, value));
            }}
          />
          {party.childAges.map((age, index) => (
            <label key={index} className="mt-3 block">
              <span className="mb-1.5 block text-xs font-bold text-muted">
                {copy.childAge} {index + 1}
              </span>
              <select
                value={age ?? ""}
                onChange={(event) => {
                  setAgeError(false);
                  onChange(setChildAge(party, index, Number(event.target.value)));
                }}
                className={cn(
                  "h-11 w-full rounded-xl border bg-sand/80 px-3 text-sm font-semibold text-ink outline-none dark:bg-white/5 dark:text-white",
                  ageError && age == null ? "border-gold-500" : "border-line dark:border-white/10",
                )}
              >
                <option value="">{copy.ageNeeded}</option>
                {Array.from({ length: CHILD_AGE_MAX + 1 }, (_, option) => (
                  <option key={option} value={option}>
                    {childAgeLabel(option, locale)}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <Stepper
            label={copy.rooms}
            value={party.rooms}
            min={ROOMS_MIN}
            max={ROOMS_MAX}
            decreaseLabel={`${copy.decrease} ${copy.rooms}`}
            increaseLabel={`${copy.increase} ${copy.rooms}`}
            onChange={(value) => onChange(setRooms(party, value))}
          />
          {ageError ? <p className="mt-3 text-sm font-semibold text-gold-700">{copy.ageMissing}</p> : null}
          <button
            type="button"
            onClick={finish}
            className="mt-4 h-11 w-full rounded-xl bg-tiffany-500 text-sm font-extrabold text-navy-950 transition hover:bg-tiffany-400"
          >
            {copy.occupancyDone}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  decreaseLabel,
  increaseLabel,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  decreaseLabel: string;
  increaseLabel: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-3 first:pt-0 dark:border-white/10">
      <span className="min-w-0">
        <span className="block text-sm font-extrabold text-ink dark:text-white">{label}</span>
        {hint ? <span className="mt-0.5 block text-xs font-semibold text-muted">{hint}</span> : null}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          aria-label={decreaseLabel}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-navy-900 text-lg font-bold text-navy-900 transition enabled:hover:bg-sand disabled:cursor-not-allowed disabled:border-line disabled:text-muted dark:border-white dark:text-white dark:enabled:hover:bg-white/10 dark:disabled:border-white/20"
        >
          −
        </button>
        <span className="w-7 text-center text-sm font-extrabold tabular-nums text-ink dark:text-white">{value}</span>
        <button
          type="button"
          aria-label={increaseLabel}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-navy-900 text-lg font-bold text-navy-900 transition enabled:hover:bg-sand disabled:cursor-not-allowed disabled:border-line disabled:text-muted dark:border-white dark:text-white dark:enabled:hover:bg-white/10 dark:disabled:border-white/20"
        >
          +
        </button>
      </span>
    </div>
  );
}
