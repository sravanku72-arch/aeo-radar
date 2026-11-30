import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://aeoradar.app"),
  title: "AEO Radar — Precision AI Search & Citation Diagnostics",
  description:
    "Audit whether ChatGPT, Claude, Gemini, and Perplexity can crawl, parse, and cite your website. Instant AEO score with downloadable llms.txt, robots.txt, and JSON-LD fixes.",
  openGraph: {
    title: "AEO Radar — See what AI search sees before it cites your rival",
    description:
      "Instant Answer Engine Optimization audit: check AI crawler access, /llms.txt, no-JS readability, token budget, and download ready-to-deploy Fix Packs.",
    type: "website",
    siteName: "AEO Radar",
  },
  twitter: {
    card: "summary_large_image",
    title: "AEO Radar — Live AI Search & Citation Diagnostics",
    description:
      "Audit robots.txt AI crawlers, /llms.txt, no-JS HTML readability, and JSON-LD schema in 4 seconds.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#06080d] text-[#f4f6fa]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
