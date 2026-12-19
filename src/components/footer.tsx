"use client";

import { usePreferences } from "@/context/preferences";
import { listDestinations } from "@/lib/adapters/mock-data";
import { Logo } from "./logo";

export function Footer() {
  const { dict, locale } = usePreferences();
  const destinations = listDestinations();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-white dark:border-white/10 dark:bg-navy-950">
      <div className="shell grid gap-8 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-md text-sm font-semibold text-navy-900 dark:text-white">{dict.tagline}</p>
          <p className="max-w-md text-sm leading-6 text-muted">{dict.footer.disclaimer}</p>
        </div>
        <div>
          <p className="text-sm font-extrabold text-ink dark:text-white">{dict.footer.product}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {destinations.map((destination) => (
              <li
                key={destination.id}
                className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-navy-800 dark:bg-white/5 dark:text-slate-200"
              >
                {destination.city[locale]}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-line px-4 py-4 text-center text-xs text-muted dark:border-white/10">
        © {year} Hayez. {dict.footer.rights}
      </div>
    </footer>
  );
}
