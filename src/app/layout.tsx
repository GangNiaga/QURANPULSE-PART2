import type { Metadata, Viewport } from "next";
import {
  Plus_Jakarta_Sans,
  IBM_Plex_Mono,
  Amiri,
  Fraunces,
  Lora,
  Noto_Naskh_Arabic,
  Lexend,
} from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

// Consolidated high-craft font set (7 lean families instead of 13 eager families)
const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-dark",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-display-dark",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-mono-classic",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

const amiri = Amiri({
  variable: "--font-arabic-dark",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-sans-sepia",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const notoNaskhArabic = Noto_Naskh_Arabic({
  variable: "--font-arabic-light",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
});

const lexend = Lexend({
  variable: "--font-sans-contrast",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a1f1d" },
    { media: "(prefers-color-scheme: light)", color: "#f6f8f7" },
  ],
};

export const metadata: Metadata = {
  title: "QuranPulse - App Mengaji AI Pertama Malaysia",
  description:
    "Belajar baca Al-Quran dengan AI Ustaz. Iqra 1-6 lengkap, waktu solat JAKIM, dan 15+ tool ibadah. Percuma untuk mula.",
  keywords: [
    "app mengaji",
    "belajar quran",
    "iqra online",
    "waktu solat JAKIM",
    "AI ustaz",
    "quran malaysia",
    "quran pulse",
  ],
  authors: [{ name: "QuranPulse" }],
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "QuranPulse",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/icons/icon-192x192.png",
  },
  openGraph: {
    title: "QuranPulse - App Mengaji AI Pertama Malaysia",
    description:
      "Belajar baca Al-Quran dengan AI Ustaz. Iqra 1-6 lengkap, waktu solat JAKIM.",
    siteName: "QuranPulse",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "QuranPulse - App Mengaji AI Pertama Malaysia",
    description: "Belajar baca Al-Quran dengan AI Ustaz. Iqra 1-6 lengkap.",
  },
};

const ALL_FONT_VARS = [
  plusJakarta.variable,
  fraunces.variable,
  plexMono.variable,
  amiri.variable,
  lora.variable,
  notoNaskhArabic.variable,
  lexend.variable,
].join(" ");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ms" suppressHydrationWarning className={ALL_FONT_VARS}>
      <body className="antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
