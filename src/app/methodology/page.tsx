import type { Metadata } from "next";
import Link from "next/link";
import { Radar, ArrowLeft, CheckCircle2, Info, ShieldCheck, Bot, FileCode2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Methodology & Scoring Transparency — AEO Radar",
  description:
    "How AEO Radar calculates its 0-100 Answer Engine Optimization score, which AI crawlers are checked, and what technical audits can and cannot measure.",
  alternates: {
    canonical: "/methodology",
  },
};

export default function MethodologyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#06080d] text-[#f4f6fa]">
      <header className="sticky top-0 z-30 border-b border-white/[0.09] bg-[#06080d]/90 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg text-white hover:opacity-90 transition-opacity duration-200">
            <div className="h-8 w-8 rounded-lg bg-teal-400/12 ring-1 ring-teal-400/35 flex items-center justify-center text-teal-300">
              <Radar className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-semibold tracking-tight">AEO Radar</span>
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:text-white hover:bg-white/12 transition-colors duration-200"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Scanner
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <div className="space-y-4">
          <p className="text-xs font-mono font-semibold uppercase tracking-wider text-teal-300">
            Methodology &amp; Transparency
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            How AEO Radar calculates your score — and what it cannot measure.
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-3xl">
            AEO Radar inspects publicly accessible files and raw HTML responses in real time. We
            never guess or fabricate internal ranking signals from OpenAI, Anthropic, Perplexity, or
            Google.
          </p>
        </div>

        {/* 100-Point Scoring Breakdown */}
        <section className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-white">100-Point Technical Readiness Formula</h2>
            <p className="mt-1 text-sm text-slate-300">
              Every check follows one strict rule: <strong className="text-teal-300">PASS</strong> =
              full points, <strong className="text-amber-300">PARTIAL</strong> = partial points
              (&gt; 0), <strong className="text-rose-300">MISSING</strong> = 0 points.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-white/10 bg-[#090c13] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold text-white">
                  <Bot className="h-4 w-4 text-teal-300" aria-hidden="true" />
                  Discovery
                </span>
                <span className="font-mono text-sm font-bold text-teal-300">45 pts</span>
              </div>
              <ul className="space-y-2 text-[13px] text-slate-300">
                <li>• AI crawler rules in <code className="font-mono text-slate-100">/robots.txt</code> (15 pts)</li>
                <li>• <code className="font-mono text-slate-100">/llms.txt</code> discovery index (15 pts)</li>
                <li>• XML sitemap via root or <code className="font-mono text-slate-100">robots.txt</code> (10 pts)</li>
                <li>• <code className="font-mono text-slate-100">/llms-full.txt</code> extended context (5 pts)</li>
              </ul>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#090c13] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold text-white">
                  <FileCode2 className="h-4 w-4 text-teal-300" aria-hidden="true" />
                  Parsability
                </span>
                <span className="font-mono text-sm font-bold text-teal-300">40 pts</span>
              </div>
              <ul className="space-y-2 text-[13px] text-slate-300">
                <li>• No-JS raw HTML word visibility (12 pts)</li>
                <li>• JSON-LD Entity &amp; FAQ schema (12 pts)</li>
                <li>• Context window token budget &lt;8k (8 pts)</li>
                <li>• Semantic H1/H2 hierarchy (8 pts)</li>
              </ul>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#090c13] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold text-white">
                  <ShieldCheck className="h-4 w-4 text-teal-300" aria-hidden="true" />
                  Capability
                </span>
                <span className="font-mono text-sm font-bold text-teal-300">15 pts</span>
              </div>
              <ul className="space-y-2 text-[13px] text-slate-300">
                <li>• Agent discovery (<code className="font-mono text-slate-100">/agent-permissions.json</code> or Markdown alternate) (8 pts)</li>
                <li>• Semantic <code className="font-mono text-slate-100">&lt;main&gt;</code> landmarks &amp; meta description (7 pts)</li>
              </ul>
            </div>
          </div>
        </section>

        {/* AI Crawlers Checked */}
        <section className="surface-card rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-white">AI Crawlers Checked in robots.txt</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            We parse explicit <code className="font-mono text-slate-100">User-agent</code> blocks
            and wildcard (<code className="font-mono text-slate-100">*</code>) fallback rules for
            six major AI search and grounding bots:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-sm">
            {[
              { bot: "OAI-SearchBot", owner: "OpenAI · ChatGPT Search" },
              { bot: "GPTBot", owner: "OpenAI · Browsing & Training" },
              { bot: "PerplexityBot", owner: "Perplexity · AI Citations" },
              { bot: "ClaudeBot", owner: "Anthropic · Claude" },
              { bot: "Google-Extended", owner: "Google · Gemini Grounding" },
              { bot: "Applebot-Extended", owner: "Apple Intelligence" },
            ].map((item) => (
              <div
                key={item.bot}
                className="rounded-xl border border-white/10 bg-[#090c13] px-4 py-3"
              >
                <div className="font-mono font-semibold text-white">{item.bot}</div>
                <div className="text-xs text-slate-300 mt-0.5">{item.owner}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Honest Caveats: What AEO Radar Cannot Measure */}
        <section className="surface-card rounded-2xl border-amber-400/25 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-amber-300">
            <Info className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 className="text-xl font-bold text-white">What This Audit Can — and Cannot — Guarantee</h2>
          </div>

          <ul className="space-y-3 text-sm text-slate-200 leading-relaxed">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-300 shrink-0 mt-1" aria-hidden="true" />
              <span>
                <strong>Crawler access does not guarantee citations:</strong> Allowing{" "}
                <code className="font-mono">PerplexityBot</code> or{" "}
                <code className="font-mono">OAI-SearchBot</code> removes technical blockers, but
                actual citations still depend on content authority, relevance, and brand demand.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-300 shrink-0 mt-1" aria-hidden="true" />
              <span>
                <strong>About <code className="font-mono">/llms.txt</code>:</strong>{" "}
                <code className="font-mono">/llms.txt</code> is an emerging community convention for
                helping AI agents discover key docs and pages. It is a helpful convenience file, not
                a required Google Search ranking factor.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-300 shrink-0 mt-1" aria-hidden="true" />
              <span>
                <strong>Citation Gap Analysis:</strong> Live prompt checks use web-grounded AI APIs
                to observe real outputs at the moment of the check. Because AI answers are
                probabilistic and change over time, single checks are snapshots — repeated weekly
                tracking provides directional trends, not access to proprietary model internals.
              </span>
            </li>
          </ul>
        </section>

        <div className="flex justify-center pt-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-teal-300 transition-colors duration-200"
          >
            Run a Free Live AEO Audit
          </Link>
        </div>
      </main>
    </div>
  );
}
