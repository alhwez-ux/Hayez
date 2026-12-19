"use client";

import { usePreferences } from "@/context/preferences";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M32 5.5 11 24.2h7.2V52h11.4V35.2h4.8V52H45.8V24.2H53L32 5.5Z"
      />
      <rect x="24.2" y="37.2" width="8.2" height="8.2" rx="1.4" fill="#EFFFFC" />
      <path
        fill="#2EC4B6"
        d="M36.6 30.8h13.1c.86 0 1.66.46 2.08 1.2l4.02 7.1-4.02 7.1c-.42.74-1.22 1.2-2.08 1.2H36.6c-.86 0-1.66-.46-2.08-1.2l-4.02-7.1 4.02-7.1c.42-.74 1.22-1.2 2.08-1.2Z"
      />
      <circle cx="42.4" cy="39.1" r="2.05" fill="#fff" />
    </svg>
  );
}

export function Logo({
  className,
  wordmark = true,
  tone = "default",
}: {
  className?: string;
  wordmark?: boolean;
  tone?: "default" | "light";
}) {
  const { dict } = usePreferences();
  const light = tone === "light";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-2xl shadow-sm",
          light ? "bg-white/10 text-white ring-1 ring-white/15" : "bg-navy-900 text-white",
        )}
      >
        <LogoMark className="h-7 w-7" />
      </span>
      {wordmark ? (
        <span className="flex min-w-0 flex-col leading-none">
          <span
            className={cn(
              "text-[1.35rem] font-extrabold tracking-tight",
              light ? "text-white" : "text-navy-900 dark:text-white",
            )}
          >
            {dict.brand}
          </span>
        </span>
      ) : null}
    </span>
  );
}
