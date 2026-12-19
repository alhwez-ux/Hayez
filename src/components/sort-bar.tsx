"use client";

import { usePreferences } from "@/context/preferences";
import { resultsLabel } from "@/lib/i18n";
import type { SortMode } from "@/lib/types";
import { cn } from "@/lib/utils";

const MODES: SortMode[] = ["smart_value", "price_asc", "price_desc", "rating_desc"];

export function SortBar({
  sort,
  count,
  heading,
  budgetActive,
  onChange,
  onBudget,
}: {
  sort: SortMode;
  count: number;
  heading?: string;
  budgetActive: boolean;
  onChange: (sort: SortMode) => void;
  onBudget: () => void;
}) {
  const { dict, locale } = usePreferences();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm font-extrabold text-ink dark:text-white" aria-live="polite">
        {heading ?? `${resultsLabel(count, locale)} · ${dict.sort[sort]}`}
      </p>
      <div className="min-w-0" role="group" aria-label={dict.sort.label}>
        <div className="flex flex-wrap gap-2">
          {MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={sort === mode}
              onClick={() => onChange(mode)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-2 text-sm font-extrabold transition",
                sort === mode
                  ? "bg-tiffany-500 text-navy-950"
                  : "bg-white text-ink ring-1 ring-line hover:ring-tiffany-400 dark:bg-navy-900 dark:text-white dark:ring-white/10",
              )}
            >
              {dict.sort[mode]}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={budgetActive}
            onClick={onBudget}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-2 text-sm font-extrabold transition",
              budgetActive
                ? "bg-navy-900 text-white dark:bg-white dark:text-navy-950"
                : "bg-white text-ink ring-1 ring-line hover:ring-tiffany-400 dark:bg-navy-900 dark:text-white dark:ring-white/10",
            )}
          >
            {dict.filters.budget}
          </button>
        </div>
      </div>
    </div>
  );
}
