export interface FaqItem {
  question: string;
  answer: string;
}

export const AEO_FAQ_ITEMS: FaqItem[] = [
  {
    question: "What does AEO Radar do?",
    answer:
      "AEO Radar audits whether ChatGPT, Claude, Gemini, and Perplexity can crawl, parse, and cite your website, and generates copy-pasteable llms.txt, robots.txt, and JSON-LD fixes.",
  },
  {
    question: "How is Answer Engine Optimization (AEO) different from traditional SEO?",
    answer:
      "Traditional SEO optimizes for blue-link rankings in Google and Bing, while AEO ensures AI crawlers can ingest your content cleanly without JavaScript blockers and cite your brand accurately inside synthesized answers.",
  },
  {
    question: "What is an llms.txt file and why does my site need one?",
    answer:
      "An llms.txt file is a standardized Markdown index at your root domain that gives large language models a clean, token-efficient map of your key pages, documentation, and pricing.",
  },
  {
    question: "Does passing the technical audit guarantee ChatGPT or Claude will cite my site?",
    answer:
      "No—technical readiness removes crawl and parsing barriers, while ongoing citations also depend on domain authority, third-party mentions, and clear answers to buyer-intent prompts.",
  },
  {
    question: "How does the Competitor Citation Gap Analysis work?",
    answer:
      "It runs live buyer-intent comparison prompts across AI models to show where competitors are being recommended instead of your domain, along with the exact prompt excerpts and verdicts.",
  },
];
