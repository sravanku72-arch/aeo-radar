import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { AEO_FAQ_ITEMS } from "@/lib/faq-data";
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
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://aeoradar.me"),
  title: "AEO Radar — Free AI Search Visibility & Citation Audit",
  description:
    "Check if ChatGPT, Claude, Gemini, and Perplexity can read and cite your site. Get a free AEO score plus ready-to-upload llms.txt and schema fixes.",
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
      url: "https://aeoradar.me",
      description:
        "Precision Answer Engine Optimization (AEO) and AI search citation diagnostics for ChatGPT, Perplexity, Claude, and Gemini.",
    },
    {
      "@type": "SoftwareApplication",
      name: "AEO Radar",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: "https://aeoradar.me",
      description:
        "Live Answer Engine Optimization (AEO) scanner, AI crawler checker, Fix Pack generator, and Competitor Citation Gap monitor.",
      featureList: [
        "Instant 0-100 AI Search Visibility Audit",
        "AI Crawler Access Matrix (OAI-SearchBot, GPTBot, PerplexityBot, ClaudeBot, Google-Extended, Applebot-Extended)",
        "Auto-generated downloadable llms.txt, robots.txt, and JSON-LD Fix Packs",
        "Live Competitor Citation Gap Analysis",
        "White-Label Client PDF Audit Reports",
        "Weekly Automated AI Visibility Monitoring",
      ],
      offers: [
        {
          "@type": "Offer",
          name: "Free Scanner",
          price: "0",
          priceCurrency: "USD",
          url: "https://aeoradar.me/#pricing",
        },
        {
          "@type": "Offer",
          name: "Starter Plan",
          price: "23",
          priceCurrency: "USD",
          url: "https://aeoradar.me/#pricing",
        },
        {
          "@type": "Offer",
          name: "Agency Plan",
          price: "63",
          priceCurrency: "USD",
          url: "https://aeoradar.me/#pricing",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: AEO_FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="alternate" type="text/markdown" href="/llms.txt" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(AEO_JSON_LD) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-white text-[#111827]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
