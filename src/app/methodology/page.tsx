import type { Metadata } from "next";
import Link from "next/link";
import {
  Radar,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  ShieldCheck,
  Bot,
  FileCode2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Methodology & Scoring Transparency — AEO Radar",
  description:
    "How AEO Radar calculates its 0-100 Answer Engine Optimization score, which AI crawlers are checked, and what technical audits can and cannot measure.",
  alternates: {
    canonical: "/methodology",
  },
};

const AI_CRAWLERS = [
  {
    name: "ChatGPT Search",
    bot: "OAI-SearchBot",
    owner: "OpenAI · Powers live web answers in ChatGPT",
  },
  {
    name: "ChatGPT Training",
    bot: "GPTBot",
    owner: "OpenAI · Helps OpenAI understand your brand",
  },
  {
    name: "Perplexity",
    bot: "PerplexityBot",
    owner: "Perplexity · Powers citations and sources",
  },
  {
    name: "Claude",
    bot: "ClaudeBot",
    owner: "Anthropic · Powers web answers in Claude",
  },
  {
    name: "Google Gemini",
    bot: "Google-Extended",
    owner: "Google · Powers AI Overviews and Gemini answers",
  },
  {
    name: "Apple Intelligence",
    bot: "Applebot-Extended",
    owner: "Apple · Powers Siri and Apple AI summaries",
  },
];

export default function MethodologyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111827]">
      <header className="sticky top-0 z-30 border-b border-[#e5e7eb] bg-white/85 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 min-h-[72px] flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl text-[#111827] hover:opacity-85 transition-opacity duration-200"
          >
            <span className="h-8 w-8 rounded-[9px] bg-[#111827] flex items-center justify-center text-white shrink-0">
              <Radar className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight">AEO Radar</span>
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#d1d5db] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#f8fafc] hover:border-[#9ca3af] transition-colors duration-200"
          >
            <ArrowLeft className="h-4 w-4 text-[#4b5563]" aria-hidden="true" />
            Back to Scanner
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 py-16 sm:py-24 space-y-12 sm:space-y-16">
        {/* Hero */}
        <div className="max-w-3xl space-y-5">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#99f6e4] bg-[#f0fdfa] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#0f766e]">
            Methodology &amp; Transparency
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111827] leading-[1.1]">
            How AEO Radar calculates your score — and what it cannot measure.
          </h1>
          <p className="text-base sm:text-lg text-[#4b5563] leading-relaxed">
            AEO Radar inspects publicly accessible files and raw HTML responses in real time. We
            never guess or fabricate internal ranking signals from OpenAI, Anthropic, Perplexity, or
            Google.
          </p>
        </div>

        {/* 100-Point Scoring Breakdown */}
        <section className="surface-card rounded-3xl p-6 sm:p-10 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
              100-Point AI Readiness Formula
            </h2>
            <p className="text-sm sm:text-base text-[#4b5563] leading-relaxed">
              Every check follows one transparent rule:{" "}
              <span className="inline-flex items-center rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-xs font-semibold text-[#047857]">
                Good (PASS)
              </span>{" "}
              = full points,{" "}
              <span className="inline-flex items-center rounded-full bg-[#fffbeb] px-2.5 py-0.5 text-xs font-semibold text-[#b45309]">
                Needs work (PARTIAL)
              </span>{" "}
              = partial points (&gt; 0),{" "}
              <span className="inline-flex items-center rounded-full bg-[#fef2f2] px-2.5 py-0.5 text-xs font-semibold text-[#b91c1c]">
                Missing
              </span>{" "}
              = 0 points.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <article className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[#111827]">
                  <Bot className="h-4 w-4 text-[#0f766e] shrink-0" aria-hidden="true" />
                  AI Access
                </h3>
                <span className="font-mono tabular-nums text-sm font-semibold text-[#0f766e] bg-[#f0fdfa] border border-[#99f6e4] rounded-full px-2.5 py-0.5">
                  45 pts
                </span>
              </div>
              <p className="text-xs text-[#4b5563]">
                Discovery — Can AI assistants visit and find your key pages?
              </p>
              <ul className="space-y-2.5 text-sm text-[#4b5563] leading-snug">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    AI crawler rules in{" "}
                    <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                      /robots.txt
                    </code>{" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(15 pts)</span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                      /llms.txt
                    </code>{" "}
                    AI guide file{" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(15 pts)</span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    XML sitemap via root or{" "}
                    <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                      robots.txt
                    </code>{" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(10 pts)</span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                      /llms-full.txt
                    </code>{" "}
                    extended context{" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(5 pts)</span>
                  </span>
                </li>
              </ul>
            </article>

            <article className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[#111827]">
                  <FileCode2 className="h-4 w-4 text-[#0f766e] shrink-0" aria-hidden="true" />
                  Page Readability
                </h3>
                <span className="font-mono tabular-nums text-sm font-semibold text-[#0f766e] bg-[#f0fdfa] border border-[#99f6e4] rounded-full px-2.5 py-0.5">
                  40 pts
                </span>
              </div>
              <p className="text-xs text-[#4b5563]">
                Parsability — Can AI read your copy cleanly without missing text?
              </p>
              <ul className="space-y-2.5 text-sm text-[#4b5563] leading-snug">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    No-JS raw HTML word visibility{" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(12 pts)</span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    JSON-LD Business &amp; FAQ schema{" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(12 pts)</span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Context window token budget &lt;8k{" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(8 pts)</span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Semantic H1/H2 heading hierarchy{" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(8 pts)</span>
                  </span>
                </li>
              </ul>
            </article>

            <article className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[#111827]">
                  <ShieldCheck className="h-4 w-4 text-[#0f766e] shrink-0" aria-hidden="true" />
                  Business Info
                </h3>
                <span className="font-mono tabular-nums text-sm font-semibold text-[#0f766e] bg-[#f0fdfa] border border-[#99f6e4] rounded-full px-2.5 py-0.5">
                  15 pts
                </span>
              </div>
              <p className="text-xs text-[#4b5563]">
                Capability — Does your site clearly state what you do and who you serve?
              </p>
              <ul className="space-y-2.5 text-sm text-[#4b5563] leading-snug">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Agent discovery (
                    <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                      /agent-permissions.json
                    </code>{" "}
                    or Markdown alternate){" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(8 pts)</span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0d9488] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Semantic{" "}
                    <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                      &lt;main&gt;
                    </code>{" "}
                    landmarks &amp; meta description{" "}
                    <span className="font-mono tabular-nums text-xs text-[#4b5563]">(7 pts)</span>
                  </span>
                </li>
              </ul>
            </article>
          </div>
        </section>

        {/* AI Crawlers Checked */}
        <section className="surface-card rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
              AI Assistants Checked in robots.txt
            </h2>
            <p className="text-sm sm:text-base text-[#4b5563] leading-relaxed">
              We parse explicit{" "}
              <code className="font-mono text-xs text-[#111827] bg-[#f8fafc] border border-[#e5e7eb] rounded px-1.5 py-0.5">
                User-agent
              </code>{" "}
              blocks and wildcard (
              <code className="font-mono text-xs text-[#111827] bg-[#f8fafc] border border-[#e5e7eb] rounded px-1.5 py-0.5">
                *
              </code>
              ) fallback rules for six major AI search and grounding bots:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {AI_CRAWLERS.map((item) => (
              <div
                key={item.bot}
                className="rounded-2xl border border-[#e5e7eb] bg-[#f9fafb] p-5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#111827]">{item.name}</h3>
                  <code className="font-mono text-xs font-medium text-[#0f766e] bg-[#f0fdfa] border border-[#99f6e4] rounded-md px-2 py-0.5">
                    {item.bot}
                  </code>
                </div>
                <p className="text-xs text-[#4b5563] leading-relaxed">{item.owner}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Honest Caveats: What AEO Radar Cannot Measure */}
        <section className="rounded-3xl border border-[#fde68a] bg-[#fffbeb]/60 p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <span className="h-9 w-9 rounded-xl bg-[#fef3c7] border border-[#fde68a] flex items-center justify-center text-[#b45309] shrink-0">
              <Info className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
              What This Check Can — and Cannot — Guarantee
            </h2>
          </div>

          <ul className="space-y-4 text-sm sm:text-base text-[#374151] leading-relaxed">
            <li className="flex items-start gap-3">
              <CheckCircle2
                className="h-5 w-5 text-[#0f766e] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-[#111827]">
                  Crawler access does not guarantee recommendations:
                </strong>{" "}
                Allowing{" "}
                <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                  PerplexityBot
                </code>{" "}
                or{" "}
                <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                  OAI-SearchBot
                </code>{" "}
                removes technical blockers, but actual citations still depend on content authority,
                relevance, and brand demand.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2
                className="h-5 w-5 text-[#0f766e] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-[#111827]">
                  About{" "}
                  <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                    /llms.txt
                  </code>
                  :
                </strong>{" "}
                <code className="font-mono text-xs text-[#111827] bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5">
                  /llms.txt
                </code>{" "}
                is an emerging community convention for helping AI agents discover key docs and
                pages. It is a helpful convenience file, not a required Google Search ranking
                factor.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2
                className="h-5 w-5 text-[#0f766e] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-[#111827]">
                  Competitor Visibility Checks:
                </strong>{" "}
                Live customer question checks use web-grounded AI APIs to observe real outputs at
                the moment of the check. Because AI answers are probabilistic and change over time,
                single checks are snapshots — repeated weekly tracking provides directional trends,
                not access to proprietary model internals.
              </span>
            </li>
          </ul>
        </section>

        {/* Bottom CTA */}
        <div className="flex justify-center pt-2">
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#0f766e] px-7 py-3 text-sm sm:text-base font-semibold text-white shadow-sm hover:bg-[#115e59] transition-colors duration-200"
          >
            Check Your Website Free
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </main>

      <footer className="border-t border-[#e5e7eb] bg-[#f8fafc]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#4b5563]">
          <span>AEO Radar · See and grow how AI recommends your business.</span>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center px-3 rounded-lg font-medium text-[#111827] hover:text-[#0f766e] transition-colors duration-200"
          >
            Run a free check
          </Link>
        </div>
      </footer>
    </div>
  );
}
