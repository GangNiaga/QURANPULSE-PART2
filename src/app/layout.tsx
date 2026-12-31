import type { Metadata } from "next";
import {
  Plus_Jakarta_Sans,
  IBM_Plex_Mono,
  Amiri,
  Fraunces,
  Cormorant_Garamond,
  Lora,
  Scheherazade_New,
  Outfit,
  DM_Sans,
  Noto_Naskh_Arabic,
  JetBrains_Mono,
  Lexend,
  Noto_Sans_Arabic,
} from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

// Theme 1: Gelap (Nocturnal Sanctuary)
const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-dark",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-display-dark",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-mono-classic",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const amiri = Amiri({
  variable: "--font-arabic-dark",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

// Theme 2: Sepia (Mushaf Klasik — Heritage Manuscript)
const cormorant = Cormorant_Garamond({
  variable: "--font-display-sepia",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-sans-sepia",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const scheherazade = Scheherazade_New({
  variable: "--font-arabic-sepia",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
});

// Theme 3: Terang (Daylight Contemporary Nusantara)
const outfit = Outfit({
  variable: "--font-display-light",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-sans-light",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const notoNaskhArabic = Noto_Naskh_Arabic({
  variable: "--font-arabic-light",
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-modern",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Theme 4: Kontras Tinggi (OLED High-Legibility Accessibility)
const lexend = Lexend({
  variable: "--font-sans-contrast",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const notoSansArabic = Noto_Sans_Arabic({
  variable: "--font-arabic-contrast",
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
  cormorant.variable,
  lora.variable,
  scheherazade.variable,
  outfit.variable,
  dmSans.variable,
  notoNaskhArabic.variable,
  jetbrainsMono.variable,
  lexend.variable,
  notoSansArabic.variable,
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
