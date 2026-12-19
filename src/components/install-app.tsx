"use client";

import { useEffect, useState } from "react";
import { usePreferences } from "@/context/preferences";
import { IconInstall } from "./icons";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function InstallAppButton() {
  const { dict } = usePreferences();
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState<string | null>(null);

  useEffect(() => {
    setInstalled(isStandalone());

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
      setHelp(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  async function install() {
    if (!promptEvent) {
      setHelp(isIos() ? dict.nav.installIos : dict.nav.installBrowser);
      return;
    }
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    if (choice.outcome === "accepted") setInstalled(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={install}
        aria-label={dict.nav.install}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-2.5 text-xs font-extrabold text-ink transition hover:border-tiffany-400 dark:border-white/10 dark:text-white"
      >
        <IconInstall className="h-4 w-4" />
        <span className="hidden md:inline">{dict.nav.install}</span>
      </button>
      {help ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/50 p-4" role="presentation" onClick={() => setHelp(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="hayez-install-title"
            className="w-full max-w-sm rounded-3xl bg-white p-5 text-start shadow-card dark:bg-navy-900"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="hayez-install-title" className="text-lg font-extrabold text-navy-900 dark:text-white">
              {dict.nav.installTitle}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">{help}</p>
            <button
              type="button"
              onClick={() => setHelp(null)}
              className="mt-4 h-10 rounded-full bg-navy-900 px-5 text-sm font-extrabold text-white dark:bg-tiffany-400 dark:text-navy-950"
            >
              {dict.nav.installClose}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
