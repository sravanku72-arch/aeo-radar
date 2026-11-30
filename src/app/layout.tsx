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
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://tryaeoradar.vercel.app"),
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

const AEO_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "AEO Radar",
      url: "https://tryaeoradar.vercel.app",
      description:
        "Precision Answer Engine Optimization (AEO) and AI search citation diagnostics for ChatGPT, Perplexity, Claude, and Gemini.",
    },
    {
      "@type": "SoftwareApplication",
      name: "AEO Radar",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      url: "https://tryaeoradar.vercel.app",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What does AEO Radar do?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "AEO Radar audits whether ChatGPT, Perplexity, Claude, and Gemini can crawl, parse, and cite your website, and generates downloadable llms.txt, robots.txt, and JSON-LD fixes.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased dark`}
    >
      <head>
        <link rel="alternate" type="text/markdown" href="/llms.txt" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(AEO_JSON_LD) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#06080d] text-[#f4f6fa]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
