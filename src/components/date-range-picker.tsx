"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconCalendar } from "@/components/icons";
import { nightsLabel } from "@/lib/i18n";
import type { Locale } from "@/lib/types";
import { cn, nightsBetween } from "@/lib/utils";

const WEEKDAYS: Record<Locale, string[]> = {
  ar: ["س", "ح", "ن", "ث", "ر", "خ", "ج"],
  en: ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"],
};

const MONTHS_AHEAD = 16;

interface DateRangePickerProps {
  checkIn: string;
  checkOut: string;
  locale: Locale;
  checkInLabel: string;
  checkOutLabel: string;
  prevMonthLabel: string;
  nextMonthLabel: string;
  onConfirm: (checkIn: string, checkOut: string) => void;
  className?: string;
}

function parseIso(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function gregorianTag(locale: Locale): string {
  return locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-US";
}

function hijriTag(locale: Locale): string {
  return locale === "ar" ? "ar-SA-u-ca-islamic-umalqura-nu-latn" : "en-u-ca-islamic-umalqura-nu-latn";
}

function formatPart(date: Date, locale: Locale, options: Intl.DateTimeFormatOptions, tag = gregorianTag(locale)): string {
  return new Intl.DateTimeFormat(tag, options).format(date);
}

function monthCells(year: number, month: number): Array<Date | null> {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 1) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = [];
  for (let index = 0; index < lead; index += 1) cells.push(null);
  for (let day = 1; day <= days; day += 1) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function closedDates(checkIn: string, checkOut: string, locale: Locale): string {
  const start = parseIso(checkIn);
  const end = parseIso(checkOut);
  if (!start || !end) return "";
  if (locale === "ar") {
    const left = `${formatPart(start, locale, { day: "numeric" })} ${formatPart(start, locale, { month: "long" })}`;
    const right = `${formatPart(end, locale, { day: "numeric" })} ${formatPart(end, locale, { month: "long" })}`;
    return `${left} – ${right}`;
  }
  const left = `${formatPart(start, locale, { month: "short" })} ${formatPart(start, locale, { day: "numeric" })}`;
  const right = `${formatPart(end, locale, { month: "short" })} ${formatPart(end, locale, { day: "numeric" })}`;
  return `${left} – ${right}`;
}

function gregorianRange(startIso: string, endIso: string, locale: Locale): string {
  const start = parseIso(startIso);
  const end = parseIso(endIso);
  if (!start || !end) return "";
  const startDay = formatPart(start, locale, { day: "numeric" });
  const endDay = formatPart(end, locale, { day: "numeric" });
  const sameMonth = start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth();
  if (locale === "ar") {
    if (sameMonth) return `${startDay}–${endDay} ${formatPart(start, locale, { month: "long" })}`;
    return `${startDay} ${formatPart(start, locale, { month: "long" })} – ${endDay} ${formatPart(end, locale, { month: "long" })}`;
  }
  const startMonth = formatPart(start, locale, { month: "short" });
  const endMonth = formatPart(end, locale, { month: "short" });
  if (sameMonth) return `${startMonth} ${startDay}–${endDay}`;
  return `${startMonth} ${startDay}–${endMonth} ${endDay}`;
}

function hijriBits(date: Date, locale: Locale): { day: string; month: string; year: string } {
  const parts = new Intl.DateTimeFormat(hijriTag(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return { day: read("day"), month: read("month"), year: read("year") };
}

function hijriRange(startIso: string, endIso: string, locale: Locale): string {
  const start = parseIso(startIso);
  const end = parseIso(endIso);
  if (!start || !end) return "";
  const from = hijriBits(start, locale);
  const to = hijriBits(end, locale);
  const suffix = locale === "ar" ? "هـ" : "AH";
  if (from.month === to.month && from.year === to.year) {
    return `${from.day}–${to.day} ${from.month} ${from.year} ${suffix}`;
  }
  if (from.year === to.year) {
    return `${from.day} ${from.month} – ${to.day} ${to.month} ${to.year} ${suffix}`;
  }
  return `${from.day} ${from.month} ${from.year} – ${to.day} ${to.month} ${to.year} ${suffix}`;
}

function buildMonths(anchor: Date): Date[] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  return Array.from({ length: MONTHS_AHEAD }, (_, index) => new Date(first.getFullYear(), first.getMonth() + index, 1));
}

export function DateRangePicker({
  checkIn,
  checkOut,
  locale,
  checkInLabel,
  checkOutLabel,
  prevMonthLabel,
  nextMonthLabel,
  onConfirm,
  className,
}: DateRangePickerProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const monthRefs = useRef(new Map<string, HTMLElement>());
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [coords, setCoords] = useState({ top: 12, left: 12, width: 380 });
  const [draftIn, setDraftIn] = useState(checkIn);
  const [draftOut, setDraftOut] = useState(checkOut);
  const [headerKey, setHeaderKey] = useState(() => (checkIn ? checkIn.slice(0, 7) : monthKey(startOfToday())));
  const todayIso = formatIso(startOfToday());
  const months = buildMonths(startOfToday());
  const ready = Boolean(draftIn && draftOut && draftOut > draftIn);
  const nights = ready ? nightsBetween(draftIn, draftOut) : 0;
  const closeLabel = locale === "ar" ? "إغلاق" : "Close";

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const apply = () => setDesktop(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!open) return;
    setDraftIn(checkIn);
    setDraftOut(checkOut);
    setHeaderKey(checkIn ? checkIn.slice(0, 7) : monthKey(startOfToday()));
  }, [open, checkIn, checkOut]);

  useEffect(() => {
    if (!open || desktop) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open, desktop]);

  useLayoutEffect(() => {
    if (!open) {
      setPlaced(false);
      return;
    }
    const key = checkIn ? checkIn.slice(0, 7) : monthKey(startOfToday());
    const scroller = scrollerRef.current;
    const month = monthRefs.current.get(key);
    if (scroller && month) {
      const top = month.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      scroller.scrollTop = top;
    }
    if (!desktop) {
      setPlaced(true);
      return;
    }
    function place() {
      const anchor = buttonRef.current;
      const popover = popoverRef.current;
      if (!anchor || !popover) return;
      const margin = 12;
      const width = Math.min(392, window.innerWidth - margin * 2);
      popover.style.width = `${width}px`;
      const height = popover.offsetHeight;
      const anchorRect = anchor.getBoundingClientRect();
      let top = anchorRect.bottom + 8;
      if (top + height > window.innerHeight - margin) {
        const above = anchorRect.top - height - 8;
        top = above >= margin ? above : margin;
      }
      top = Math.min(top, Math.max(margin, window.innerHeight - height - margin));
      const rtl = document.documentElement.getAttribute("dir") === "rtl";
      let left = rtl ? anchorRect.right - width : anchorRect.left;
      left = Math.min(Math.max(margin, left), Math.max(margin, window.innerWidth - width - margin));
      setCoords({ top, left, width });
      setPlaced(true);
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, desktop, checkIn]);

  useEffect(() => {
    if (!open) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const topmost = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        const key = topmost?.target instanceof HTMLElement ? topmost.target.dataset.month : "";
        if (key) setHeaderKey(key);
      },
      { root: scroller, threshold: [0.35, 0.6] },
    );
    scroller.querySelectorAll<HTMLElement>("[data-month]").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [open, desktop]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    function onPointer(event: PointerEvent) {
      if (!desktop) return;
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (buttonRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, desktop]);

  function pick(iso: string) {
    if (iso < todayIso) return;
    if (!draftIn || draftOut) {
      setDraftIn(iso);
      setDraftOut("");
      return;
    }
    if (iso <= draftIn) {
      setDraftIn(iso);
      setDraftOut("");
      return;
    }
    setDraftOut(iso);
  }

  function scrollToKey(key: string) {
    const scroller = scrollerRef.current;
    const month = monthRefs.current.get(key);
    if (!scroller || !month) return;
    const top = month.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    scroller.scrollTo({ top, behavior: "smooth" });
    setHeaderKey(key);
  }

  function shiftMonth(delta: number) {
    const currentIndex = months.findIndex((month) => monthKey(month) === headerKey);
    const next = months[currentIndex + delta];
    if (!next) return;
    scrollToKey(monthKey(next));
  }

  function confirm() {
    if (!draftIn || !draftOut || draftOut <= draftIn) return;
    onConfirm(draftIn, draftOut);
    setOpen(false);
    buttonRef.current?.focus();
  }

  const headerDate = parseIso(`${headerKey}-01`) ?? startOfToday();
  const headerLabel = formatPart(headerDate, locale, { month: "long", year: "numeric" });
  const firstKey = monthKey(months[0] ?? startOfToday());
  const lastKey = monthKey(months[months.length - 1] ?? startOfToday());
  const prompt = !draftIn
    ? locale === "ar"
      ? "اختر تاريخ الوصول والمغادرة"
      : "Select check-in and check-out"
    : !draftOut
      ? locale === "ar"
        ? "اختر تاريخ المغادرة"
        : "Select check-out"
      : locale === "ar"
        ? `اختيار ${gregorianRange(draftIn, draftOut, locale)} · ${nightsLabel(nights, locale)}`
        : `Select ${gregorianRange(draftIn, draftOut, locale)} · ${nightsLabel(nights, locale)}`;
  const hijri = ready ? hijriRange(draftIn, draftOut, locale) : "";
  const shownNights = checkIn && checkOut && checkOut > checkIn ? nightsLabel(nightsBetween(checkIn, checkOut), locale) : "";

  const panel = (
    <div
      ref={popoverRef}
      role="dialog"
      aria-modal={desktop ? "false" : "true"}
      aria-labelledby={titleId}
      data-hayez-calendar="range"
      dir={locale === "ar" ? "rtl" : "ltr"}
      style={
        desktop
          ? { position: "fixed", top: coords.top, left: coords.left, width: coords.width, zIndex: 80, visibility: placed ? "visible" : "hidden" }
          : undefined
      }
      className={cn(
        "flex flex-col bg-white text-ink dark:bg-navy-900 dark:text-white",
        desktop
          ? "max-h-[min(40rem,calc(100vh-1.5rem))] overflow-hidden rounded-3xl border border-line shadow-card dark:border-white/10"
          : "fixed inset-0 z-[80] h-[100dvh] w-screen",
      )}
    >
      <div className="flex shrink-0 items-center gap-1 border-b border-line px-3 py-2 dark:border-white/10">
        {desktop ? null : (
          <button
            type="button"
            aria-label={closeLabel}
            onClick={() => setOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-2xl leading-none hover:bg-sand dark:hover:bg-white/10"
          >
            ×
          </button>
        )}
        <button
          type="button"
          aria-label={prevMonthLabel}
          disabled={headerKey === firstKey}
          onClick={() => shiftMonth(-1)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold enabled:hover:bg-sand disabled:opacity-30 dark:enabled:hover:bg-white/10"
        >
          <span className="inline-block rtl:rotate-180">‹</span>
        </button>
        <p id={titleId} className="min-w-0 flex-1 truncate text-center text-sm font-extrabold">
          {headerLabel}
        </p>
        <button
          type="button"
          aria-label={nextMonthLabel}
          disabled={headerKey === lastKey}
          onClick={() => shiftMonth(1)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold enabled:hover:bg-sand disabled:opacity-30 dark:enabled:hover:bg-white/10"
        >
          <span className="inline-block rtl:rotate-180">›</span>
        </button>
      </div>
      <div className="grid shrink-0 grid-cols-7 gap-1 px-3 py-2 text-center text-[11px] font-bold text-muted">
        {WEEKDAYS[locale].map((day) => (
          <span key={day} className="flex h-7 items-center justify-center">
            {day}
          </span>
        ))}
      </div>
      <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3">
        {months.map((month) => {
          const key = monthKey(month);
          return (
            <section
              key={key}
              data-month={key}
              ref={(node) => {
                if (node) monthRefs.current.set(key, node);
                else monthRefs.current.delete(key);
              }}
              className="pb-4"
            >
              <h3 className="mb-1 text-sm font-extrabold">{formatPart(month, locale, { month: "long", year: "numeric" })}</h3>
              <div className="grid grid-cols-7 gap-y-1">
                {monthCells(month.getFullYear(), month.getMonth()).map((date, index) => {
                  if (!date) return <span key={`${key}-empty-${index}`} className="h-10" />;
                  const iso = formatIso(date);
                  const disabled = iso < todayIso;
                  const isStart = iso === draftIn;
                  const isEnd = iso === draftOut;
                  const inBand = Boolean(draftIn && draftOut && iso >= draftIn && iso <= draftOut);
                  const column = (date.getDay() + 1) % 7;
                  return (
                    <div
                      key={iso}
                      className={cn(
                        "flex h-10 items-center justify-center",
                        inBand && "bg-tiffany-100 dark:bg-tiffany-400/20",
                        inBand && (isStart || column === 0) && "rounded-s-xl",
                        inBand && (isEnd || column === 6) && "rounded-e-xl",
                      )}
                    >
                      <button
                        type="button"
                        data-day={iso}
                        disabled={disabled}
                        aria-pressed={isStart || isEnd}
                        onClick={() => pick(iso)}
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-lg text-sm font-extrabold tabular-nums",
                          disabled && "cursor-not-allowed text-muted/35",
                          !disabled && !isStart && !isEnd && "hover:bg-sand dark:hover:bg-white/10",
                          (isStart || isEnd) && "bg-navy-900 text-white dark:bg-tiffany-400 dark:text-navy-950",
                          iso === todayIso && !isStart && !isEnd && "ring-1 ring-tiffany-500",
                        )}
                      >
                        {formatPart(date, locale, { day: "numeric" })}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <div className="shrink-0 border-t border-line p-3 dark:border-white/10">
        <button
          type="button"
          disabled={!ready}
          onClick={confirm}
          className="w-full rounded-2xl bg-navy-900 px-4 py-3 text-white transition enabled:hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-tiffany-400 dark:text-navy-950 dark:enabled:hover:bg-tiffany-300"
        >
          <span className="block text-sm font-extrabold">{prompt}</span>
          {hijri ? <span className="mt-0.5 block text-xs font-semibold opacity-75">{hijri}</span> : null}
        </button>
      </div>
    </div>
  );

  return (
    <div className={cn("min-w-[16rem]", className)}>
      <span className="mb-1.5 block text-xs font-bold text-muted">
        {checkInLabel} / {checkOutLabel}
      </span>
      <button
        ref={buttonRef}
        type="button"
        data-hayez-dates
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-line bg-sand/80 px-3 text-sm font-semibold text-ink outline-none transition focus:border-tiffany-500 focus:bg-white focus:ring-4 focus:ring-tiffany-500/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-navy-900"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="whitespace-nowrap">{closedDates(checkIn, checkOut, locale)}</span>
          {shownNights ? <span className="whitespace-nowrap text-xs font-bold text-muted">{shownNights}</span> : null}
        </span>
        <IconCalendar className="h-4 w-4 shrink-0 text-tiffany-600" />
      </button>
      {open && typeof document !== "undefined" ? createPortal(panel, document.body) : null}
    </div>
  );
}
