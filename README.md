# AEO Radar — AI Search Visibility & Answer Engine Optimization Scanner

**Live App:** [https://aeoradar.me](https://aeoradar.me)  
**Scoring Methodology:** [https://aeoradar.me/methodology](https://aeoradar.me/methodology)

AEO Radar is an Answer Engine Optimization (AEO) and AI Search Visibility scanner that audits how well any website can be discovered, crawled, understood, and cited by modern AI assistants — including **ChatGPT**, **Perplexity**, **Claude**, **Gemini**, and **Apple Intelligence**.

Enter any domain at [aeoradar.me](https://aeoradar.me) to get an instant 0–100 visibility score, see which AI crawlers are blocked or allowed, and download copy-paste fix files in seconds.

---

## Key Features

- **Instant 0–100 AI Search Visibility Audit** — Scans live site metadata, crawl directives, structured data, and machine-readable signals to produce a transparent 0–100 AEO score with prioritized fixes. See the full breakdown in the [Scoring Methodology](https://aeoradar.me/methodology).
- **AI Assistant Access Check** — Verifies `robots.txt` and crawler permissions across major AI assistants and answer engines: **ChatGPT** (`GPTBot` / `OAI-SearchBot`), **Perplexity** (`PerplexityBot`), **Claude** (`ClaudeBot`), **Gemini** (`Google-Extended` / `Googlebot`), and **Apple Intelligence** (`Applebot-Extended`).
- **Ready-to-Upload Fix Pack** — Generates tailored, production-ready `llms.txt`, `robots.txt`, and Schema.org **JSON-LD** snippets so teams can remediate visibility gaps without writing boilerplate from scratch.
- **Competitor Visibility Check** — Benchmarks your domain's AI search readiness side by side against competitors to surface citation and crawlability advantages.
- **White-Label Client PDF Export** — Generates clean, client-ready PDF audit reports for agencies and consultants to share in pitches, QBRs, and onboarding decks.

---

## Pricing

Transparent public pricing for solo builders, in-house teams, and agencies:

| Plan | Annual Billing | Monthly Billing | Included Highlights |
| :--- | :--- | :--- | :--- |
| **Free Scanner** | **$0** | **$0** | Instant 0–100 AI Search Visibility Audit, AI Assistant Access check, top priority recommendations |
| **Starter** | **$23/mo** *(billed annually)* | **$29/mo** | Full Ready-to-Upload Fix Pack (`llms.txt`, `robots.txt`, JSON-LD), Competitor Visibility Check, ongoing site audits |
| **Agency** | **$63/mo** *(billed annually)* | **$79/mo** | Everything in Starter plus White-Label Client PDF Export and multi-client agency workflows |

Compare plans and run a free scan at [https://aeoradar.me](https://aeoradar.me).

---

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS v4
- **HTML & Schema Parsing:** Cheerio
- **Icons:** Lucide React

---

## Local Development Setup

### Prerequisites

- Node.js 20+
- npm 10+

### Run Locally

1. **Clone the repository:**

   ```bash
   git clone https://github.com/sravanku72-arch/aeo-radar.git
   cd aeo-radar
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure environment variables (optional for local UI/scanner development):**

   Create a `.env.local` file in the project root for any optional integrations you want to test locally. Never commit `.env.local` or secret keys to version control.

4. **Start the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

```bash
npm run dev    # Start local Next.js 16 dev server
npm run build  # Build production bundle
npm run start  # Start production server
npm run lint   # Run ESLint
```

---

## Resources

- **Website & Free Scanner:** [https://aeoradar.me](https://aeoradar.me)
- **Scoring Methodology:** [https://aeoradar.me/methodology](https://aeoradar.me/methodology)
