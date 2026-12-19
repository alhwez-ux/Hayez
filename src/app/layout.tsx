import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cairo, Plus_Jakarta_Sans } from "next/font/google";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { ThemeBootScript } from "@/components/theme-boot";
import { PreferencesProvider } from "@/context/preferences";
import { TAGLINE } from "@/lib/i18n";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${TAGLINE.ar} | ${TAGLINE.en}`,
    template: "%s · Hayez",
  },
  description: `${TAGLINE.ar}. ${TAGLINE.en}.`,
  applicationName: "حايز",
  appleWebApp: {
    capable: true,
    title: "حايز",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "حايز Hayez",
    description: `${TAGLINE.ar}. ${TAGLINE.en}.`,
    siteName: "Hayez",
    locale: "ar_SA",
    alternateLocale: ["en_US"],
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f7f7" },
    { media: "(prefers-color-scheme: dark)", color: "#07111d" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <script
          async
          src="https://emrldco.com/NjIwNDUz.js?t=620453"
          data-noptimize="1"
          data-cfasync="false"
          data-no-defer="1"
          seraph-accel-crit="1"
          {...({ nowprocket: "" } as Record<string, string>)}
        />
      </head>
      <body className="min-h-screen bg-sand text-ink antialiased dark:bg-navy-950 dark:text-slate-100" suppressHydrationWarning>
        <ThemeBootScript />
        <PreferencesProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
        </PreferencesProvider>
      </body>
    </html>
  );
}
