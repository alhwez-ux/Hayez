"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { dictionary, TAGLINE } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n";
import type { DisplayCurrency, Locale, Theme } from "@/lib/types";

export const STORAGE_KEYS = {
  locale: "hayez.locale",
  currency: "hayez.currency",
  theme: "hayez.theme",
} as const;

interface PreferencesValue {
  locale: Locale;
  currency: DisplayCurrency;
  theme: Theme;
  dict: Dictionary;
  setLocale: (locale: Locale) => void;
  setCurrency: (currency: DisplayCurrency) => void;
  toggleTheme: () => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

function applyDocument(locale: Locale, theme: Theme) {
  const root = document.documentElement;
  root.lang = locale;
  root.dir = locale === "ar" ? "rtl" : "ltr";
  root.classList.toggle("dark", theme === "dark");
  document.title = TAGLINE[locale];
}

function readLocale(): Locale {
  const value = window.localStorage.getItem(STORAGE_KEYS.locale);
  return value === "en" ? "en" : "ar";
}

function readCurrency(): DisplayCurrency {
  const value = window.localStorage.getItem(STORAGE_KEYS.currency);
  return value === "USD" || value === "AED" ? value : "SAR";
}

function readTheme(): Theme {
  const value = window.localStorage.getItem(STORAGE_KEYS.theme);
  if (value === "dark" || value === "light") return value;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");
  const [currency, setCurrencyState] = useState<DisplayCurrency>("SAR");
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    const nextLocale = readLocale();
    const nextCurrency = readCurrency();
    const nextTheme = readTheme();
    setLocaleState(nextLocale);
    setCurrencyState(nextCurrency);
    setThemeState(nextTheme);
    applyDocument(nextLocale, nextTheme);
  }, []);

  const value = useMemo<PreferencesValue>(
    () => ({
      locale,
      currency,
      theme,
      dict: dictionary[locale],
      setLocale: (next) => {
        setLocaleState(next);
        window.localStorage.setItem(STORAGE_KEYS.locale, next);
        applyDocument(next, theme);
      },
      setCurrency: (next) => {
        setCurrencyState(next);
        window.localStorage.setItem(STORAGE_KEYS.currency, next);
      },
      toggleTheme: () => {
        const next = theme === "dark" ? "light" : "dark";
        setThemeState(next);
        window.localStorage.setItem(STORAGE_KEYS.theme, next);
        applyDocument(locale, next);
      },
    }),
    [currency, locale, theme],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesValue {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("usePreferences must be used within PreferencesProvider");
  return value;
}
