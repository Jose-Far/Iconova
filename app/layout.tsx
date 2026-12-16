import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { BatchTray } from "@/components/BatchTray";
import { Footer } from "@/components/Footer";
import { IconInspectorModal } from "@/components/IconInspectorModal";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { Navbar } from "@/components/Navbar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/components/Toast";
import { TrayProvider } from "@/components/TrayProvider";
import { AmbientBackground } from "@/components/motion/AmbientBackground";
import { CommandPalette } from "@/components/motion/CommandPalette";
import { Toaster } from "@/components/ui/Toaster";
import { getFeaturedIcons, resolveAssetUrl } from "@/lib/icons";
import {
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const ogImageUrl = resolveAssetUrl("/brand/iconova-og.png");
const logoImageUrl = resolveAssetUrl("/brand/iconova-logo.png");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} logo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [ogImageUrl],
  },
};

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}${logoImageUrl.startsWith("/") ? logoImageUrl : ""}`,
      description: SITE_DESCRIPTION,
    },
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/icons?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const initialIcons = getFeaturedIcons();

  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-[var(--color-bg)] pb-20 text-[var(--color-ink)] transition-colors duration-200 md:pb-0">
        <ThemeProvider>
          <ToastProvider>
            <TrayProvider allIcons={initialIcons}>
              <AmbientBackground />
              <div
                aria-hidden="true"
                className="bg-noise-grain pointer-events-none fixed inset-0 z-0 opacity-[0.035] dark:opacity-[0.05]"
              />
              <CommandPalette icons={initialIcons} />
              <Navbar />
              <main className="relative z-10 flex-1">{children}</main>
              <Footer />
              <BatchTray />
              <IconInspectorModal />
              <MobileBottomNav />
              <Toaster />
            </TrayProvider>
          </ToastProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
