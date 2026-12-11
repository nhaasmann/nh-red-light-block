import type { Metadata } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Inter } from "next/font/google";
import "./globals.css";

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://lichtschutz.nickhaasmann.com"),
  title: "NH Lichtschutz — Dein Mac-Bildschirm am Abend ohne Blau und Grün",
  description:
    "Kostenlose Mac-App von Nick Haasmann: entfernt abends Blau und Grün aus deinem Bildschirm, sodass nur noch Rot bleibt. Automatisch nach deinem Sonnenuntergang.",
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "NH Lichtschutz — Nick Haasmann",
    description: "Dein Mac-Bildschirm am Abend ohne Blau und Grün. Kostenlos für macOS.",
    images: ["/icon-512.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
