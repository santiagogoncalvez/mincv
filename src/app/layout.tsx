import { Analytics } from "@vercel/analytics/react";
import type { Metadata, Viewport } from "next";

import "@/app/globals.css";

import localFont from "next/font/local";
import type React from "react";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/sonner";
import { RESUME_DATA } from "@/data/resume-data";
import { SITE_URL } from "@/lib/site";

const satoshi = localFont({
  src: "../fonts/Satoshi-Variable.woff2",
  variable: "--font-satoshi",
  weight: "300 900",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${RESUME_DATA.name} — ${RESUME_DATA.about}`,
    template: `%s | ${RESUME_DATA.name}`,
  },
  description: RESUME_DATA.about,
  keywords: [
    "currículum",
    "cv",
    "portfolio",
    RESUME_DATA.name,
    "desarrollador full stack",
    "desarrollador frontend",
    "react",
    "next.js",
    "typescript",
  ],
  authors: [
    { name: RESUME_DATA.name, url: RESUME_DATA.personalWebsiteUrl?.url },
  ],
  creator: RESUME_DATA.name,
  publisher: RESUME_DATA.name,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "profile",
    locale: "es_AR",
    url: "/",
    siteName: `${RESUME_DATA.name} — CV`,
    title: `${RESUME_DATA.name} — ${RESUME_DATA.about}`,
    description: RESUME_DATA.about,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: `${RESUME_DATA.name} — ${RESUME_DATA.about}`,
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  twitter: {
    card: "summary_large_image",
    title: `${RESUME_DATA.name} — ${RESUME_DATA.about}`,
    description: RESUME_DATA.about,
    images: ["/opengraph-image"],
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${satoshi.className}`}>
      <body>
        <ErrorBoundary>{children}</ErrorBoundary>
        <Toaster />
      </body>
      <Analytics />
    </html>
  );
}
