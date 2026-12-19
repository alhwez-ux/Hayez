"use client";

import { usePreferences } from "@/context/preferences";
import { DISPLAY_CURRENCIES } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { IconMoon, IconSun } from "./icons";
import { InstallAppButton } from "./install-app";
import { Logo } from "./logo";

export function Navbar() {
  const { dict, locale, currency, theme, setLocale, setCurrency, toggleTheme } = usePreferences();

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-navy-950/90">
      <div className="shell flex h-16 items-center gap-2 sm:gap-3">
        <a href="#top" aria-label={dict.nav.home} className="min-w-0">
          <Logo />
        </a>
        <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
          <div
            className="flex rounded-full border border-line bg-sand p-0.5 dark:border-white/10 dark:bg-white/5"
            role="group"
            aria-label={dict.nav.language}
          >
            {(
              [
                ["ar", "ع"],
                ["en", "EN"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-pressed={locale === code}
                onClick={() => setLocale(code)}
                className={cn(
                  "h-8 min-w-9 rounded-full px-2 text-xs font-extrabold transition",
                  locale === code
                    ? "bg-navy-900 text-white dark:bg-tiffany-400 dark:text-navy-950"
                    : "text-muted hover:text-ink dark:hover:text-white",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="hayez-currency">
            {dict.nav.currency}
          </label>
          <select
            id="hayez-currency"
            value={currency}
            onChange={(event) => setCurrency(event.target.value as typeof currency)}
            className="h-9 rounded-full border border-line bg-white px-2.5 text-xs font-extrabold text-ink outline-none dark:border-white/10 dark:bg-navy-900 dark:text-white"
          >
            {DISPLAY_CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <InstallAppButton />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? dict.nav.themeToLight : dict.nav.themeToDark}
            className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition hover:border-tiffany-400 dark:border-white/10 dark:text-white"
          >
            {theme === "dark" ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
