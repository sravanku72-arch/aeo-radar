"use client";

import { useState, useRef, useId, useEffect, FormEvent } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import {
  Radar,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  Download,
  Bot,
  FileCode2,
  ShieldCheck,
  ArrowUpRight,
  Loader2,
  Sparkles,
  ExternalLink,
  Wrench,
  Clock,
  Globe,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  WrapText,
  X,
  Share2,
  Mail,
  RefreshCw,
  TrendingUp,
  Swords,
  FileDown,
  FileText,
} from "lucide-react";
import type { AeoScanResult, AuditCheck, CheckStatus, CrawlerRule } from "@/lib/aeo-scanner";
import type { CitationGapResponse } from "@/app/api/citation-gap/route";
import { AEO_FAQ_ITEMS } from "@/lib/faq-data";

const SAMPLE_DOMAINS = ["stripe.com", "vercel.com", "anthropic.com", "linear.app"];

const SUPPORTED_ENGINES = [
  "ChatGPT",
  "Perplexity",
  "Claude",
  "Gemini",
  "Apple Intelligence",
];

const SCAN_STEPS = [
  "Checking if AI assistants are allowed on your site",
  "Looking for your AI guide file & sitemap",
  "Testing if AI can read your page text clearly",
  "Checking your business details & key facts",
];

const CRAWLER_DISPLAY: Record<string, { label: string; description: string }> = {
  "OAI-SearchBot": {
    label: "ChatGPT Search",
    description: "Powers live web answers in ChatGPT",
  },
  PerplexityBot: {
    label: "Perplexity",
    description: "Powers citations and sources in Perplexity",
  },
  ClaudeBot: {
    label: "Claude",
    description: "Powers web answers in Anthropic Claude",
  },
  "Google-Extended": {
    label: "Google Gemini",
    description: "Powers AI Overviews and Gemini answers",
  },
  GPTBot: {
    label: "ChatGPT Training",
    description: "Helps OpenAI understand your brand",
  },
  "Applebot-Extended": {
    label: "Apple Intelligence",
    description: "Powers Siri and Apple AI summaries",
  },
};

type FixTab = "llmsTxt" | "robotsTxt" | "jsonLd";
type ScorecardFilter = "all" | "issues" | "passed";
type LayerFilter = "all" | AuditCheck["layer"];

const FIX_TABS: Array<{
  id: FixTab;
  label: string;
  downloadName: string;
  downloadLabel: string;
  mime: string;
}> = [
  {
    id: "llmsTxt",
    label: "llms.txt",
    downloadName: "llms.txt",
    downloadLabel: "Download .txt",
    mime: "text/plain",
  },
  {
    id: "robotsTxt",
    label: "robots.txt",
    downloadName: "robots.txt",
    downloadLabel: "Download .txt",
    mime: "text/plain",
  },
  {
    id: "jsonLd",
    label: "Business Info Snippet",
    downloadName: "aeo-schema.json",
    downloadLabel: "Download .json",
    mime: "application/ld+json",
  },
];

function formatLayerName(layer: AuditCheck["layer"]): string {
  switch (layer) {
    case "discovery":
      return "AI Access";
    case "parsability":
      return "Page Readability";
    case "capability":
      return "Business Info";
  }
}

function scoreToGrade(score: number): AeoScanResult["grade"] {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "F";
}

function getScoreVerdict(score: number): { label: string; tone: string } {
  if (score >= 85) return { label: "Ready for AI Search", tone: "text-[#047857]" };
  if (score >= 70) return { label: "Good Foundation", tone: "text-[#0f766e]" };
  if (score >= 50) return { label: "Room to Improve", tone: "text-[#b45309]" };
  return { label: "Action Needed", tone: "text-[#b91c1c]" };
}

function getLayerVerdict(pct: number): { label: string; tone: string; pillBg: string } {
  if (pct === 100) {
    return {
      label: "Excellent",
      tone: "text-[#047857]",
      pillBg: "bg-[#ecfdf5] border border-[#a7f3d0]",
    };
  }
  if (pct >= 75) {
    return {
      label: "Strong",
      tone: "text-[#0f766e]",
      pillBg: "bg-[#f0fdfa] border border-[#99f6e4]",
    };
  }
  if (pct >= 50) {
    return {
      label: "Fair",
      tone: "text-[#b45309]",
      pillBg: "bg-[#fffbeb] border border-[#fde68a]",
    };
  }
  return {
    label: "Needs work",
    tone: "text-[#b91c1c]",
    pillBg: "bg-[#fef2f2] border border-[#fecaca]",
  };
}

function AnimatedPrice({ value }: { value: number }) {
  const [displayed, setDisplayed] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    prevRef.current = value;
    if (start === value) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const duration = reduceMotion ? 0 : 220;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = duration === 0 ? 1 : Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(start + (value - start) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <span className="tabular-nums">${displayed}</span>;
}

function DomainFavicon({ hostname }: { hostname: string }) {
  const [failedHostname, setFailedHostname] = useState<string | null>(null);
  const failed = failedHostname === hostname;

  if (failed) {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#f0fdfa] text-[#0f766e] border border-[#99f6e4] shrink-0">
        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=32`}
      alt=""
      width={18}
      height={18}
      onError={() => setFailedHostname(hostname)}
      className="h-[18px] w-[18px] rounded-sm shrink-0 bg-[#f8fafc] border border-[#e5e7eb] object-contain"
    />
  );
}

function getScrollBehavior(): ScrollBehavior {
  if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return "auto";
  }
  return "smooth";
}

function ScoreDial({ score, grade }: { score: number; grade: AeoScanResult["grade"] }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 70
      ? "#0f766e"
      : clamped >= 50
        ? "#d97706"
        : "#dc2626";

  const verdict = getScoreVerdict(clamped);

  return (
    <div
      role="img"
      aria-label={`AI Visibility Score ${clamped} out of 100, Grade ${grade}, ${verdict.label}`}
      className="flex flex-col items-center justify-center rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] px-5 py-5 text-center shrink-0 w-full sm:w-[200px]"
    >
      <div className="relative h-32 w-32 flex items-center justify-center">
        <svg className="h-full w-full" viewBox="0 0 132 132" aria-hidden="true">
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="10"
          />
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 66 66)"
            className="score-dial-arc"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
          <span className="text-[2rem] font-extrabold tracking-tight text-[#111827] tabular-nums leading-none">
            {clamped}
          </span>
          <span className="mt-1 text-xs font-medium text-[#6b7280] tabular-nums">
            out of 100
          </span>
        </div>
      </div>

      <span className={`mt-3 text-sm font-semibold ${verdict.tone}`}>
        Grade {grade} · {verdict.label}
      </span>
    </div>
  );
}

function StatusPill({ status }: { status: CheckStatus }) {
  if (status === "pass") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-2.5 py-1 text-xs font-semibold text-[#047857] border border-[#a7f3d0] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
        Good
      </span>
    );
  }
  if (status === "warn") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fffbeb] px-2.5 py-1 text-xs font-semibold text-[#b45309] border border-[#fde68a] whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 text-[#b45309]" aria-hidden="true" />
        Needs work
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef2f2] px-2.5 py-1 text-xs font-semibold text-[#b91c1c] border border-[#fecaca] whitespace-nowrap">
      <XCircle className="h-3.5 w-3.5 text-[#b91c1c]" aria-hidden="true" />
      Missing
    </span>
  );
}

function CrawlerBadge({ status }: { status: CrawlerRule["status"] }) {
  switch (status) {
    case "allowed":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-2.5 py-1 text-xs font-semibold text-[#047857] border border-[#a7f3d0] whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
          Allowed
        </span>
      );
    case "default-allowed":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0f9ff] px-2.5 py-1 text-xs font-semibold text-[#0369a1] border border-[#bae6fd] whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#0369a1]" aria-hidden="true" />
          Allowed by default
        </span>
      );
    case "blocked":
    case "default-blocked":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef2f2] px-2.5 py-1 text-xs font-semibold text-[#b91c1c] border border-[#fecaca] whitespace-nowrap">
          <XCircle className="h-3.5 w-3.5 text-[#b91c1c]" aria-hidden="true" />
          Blocked
        </span>
      );
  }
}

function renderCodeLine(line: string, tab: FixTab, wrapLines: boolean) {
  const wrapClass = wrapLines ? "whitespace-pre-wrap break-words" : "whitespace-pre";
  const trimmed = line.trim();
  if (!trimmed) return <span className={wrapClass}> </span>;

  if (tab === "robotsTxt") {
    if (trimmed.startsWith("#")) {
      return <span className={`${wrapClass} text-slate-400`}>{line}</span>;
    }
    if (/^(User-agent|Allow|Disallow|Sitemap):/i.test(trimmed)) {
      const idx = line.indexOf(":");
      return (
        <span className={wrapClass}>
          <span className="text-teal-300 font-semibold">{line.slice(0, idx + 1)}</span>
          <span className="text-sky-300">{line.slice(idx + 1)}</span>
        </span>
      );
    }
  }

  if (tab === "llmsTxt") {
    if (trimmed.startsWith("#")) {
      return <span className={`${wrapClass} text-teal-300 font-semibold`}>{line}</span>;
    }
    if (trimmed.startsWith(">")) {
      return <span className={`${wrapClass} text-slate-300`}>{line}</span>;
    }
    if (trimmed.startsWith("- ")) {
      const linkMatch = /^(- \[[^\]]+\]\([^)]+\))(.*)$/.exec(line);
      if (linkMatch) {
        return (
          <span className={wrapClass}>
            <span className="text-sky-300 font-medium">{linkMatch[1]}</span>
            <span className="text-amber-200">{linkMatch[2]}</span>
          </span>
        );
      }
      return <span className={`${wrapClass} text-sky-300`}>{line}</span>;
    }
  }

  if (tab === "jsonLd") {
    const keyMatch = /^(\s*"[^"]+")(\s*:\s*)(.*)$/.exec(line);
    if (keyMatch) {
      return (
        <span className={wrapClass}>
          <span className="text-teal-300 font-medium">{keyMatch[1]}</span>
          <span className="text-slate-400">{keyMatch[2]}</span>
          <span className="text-amber-200">{keyMatch[3]}</span>
        </span>
      );
    }
  }

  return <span className={`${wrapClass} text-slate-100`}>{line}</span>;
}

const SAMPLE_LLMS_PREVIEW = `# Stripe
> Financial infrastructure platform for businesses of all sizes.

## Core Pages
- [Payments](https://stripe.com/payments): Accept cards, wallets, and local methods worldwide.
- [Billing](https://stripe.com/billing): Subscriptions, invoicing, and usage-based pricing.
- [Documentation](https://docs.stripe.com): API references, SDKs, and integration guides.`;

export default function AeoScannerClient() {
  const [urlInput, setUrlInput] = useState("");
  const [inputInvalid, setInputInvalid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [probeStep, setProbeStep] = useState(0);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<AeoScanResult | null>(null);
  const [filter, setFilter] = useState<ScorecardFilter>("issues");
  const [showPassedInline, setShowPassedInline] = useState(false);
  const [layerFilter, setLayerFilter] = useState<LayerFilter>("all");
  const [wrapLines, setWrapLines] = useState(true);
  const [copiedTab, setCopiedTab] = useState<FixTab | null>(null);
  const [copiedCheckId, setCopiedCheckId] = useState<string | null>(null);
  const [annualBilling, setAnnualBilling] = useState(true);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [shareCopied, setShareCopied] = useState(false);

  // Native <dialog> trial / monitoring signup modal state
  const [selectedPlan, setSelectedPlan] = useState<"starter" | "agency">("starter");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadDomain, setLeadDomain] = useState("");
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSuccess, setLeadSuccess] = useState<string | null>(null);
  const [checkoutBanner, setCheckoutBanner] = useState<"success" | "canceled" | null>(null);

  // Competitor Visibility Check state
  const [competitorInput, setCompetitorInput] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [gapLoading, setGapLoading] = useState(false);
  const [gapError, setGapError] = useState<string | null>(null);
  const [gapResult, setGapResult] = useState<CitationGapResponse | null>(null);

  // White-label client PDF report state
  const [showPdfOptions, setShowPdfOptions] = useState(false);
  const [agencyBrandName, setAgencyBrandName] = useState("");

  // Sticky bottom bar state
  const [scorecardPassed, setScorecardPassed] = useState(false);
  const [fixPackInView, setFixPackInView] = useState(false);
  const [stickyDismissed, setStickyDismissed] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const scannerRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const scorecardRef = useRef<HTMLDivElement>(null);
  const fixPackRef = useRef<HTMLDivElement>(null);
  const trialDialogRef = useRef<HTMLDialogElement>(null);
  const hasAutoScannedRef = useRef(false);
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const scorecardCaptionId = useId();
  const modalTitleId = useId();
  const modalEmailId = useId();
  const modalDomainId = useId();

  // Global Cmd+K / Ctrl+K shortcut (documented in footer)
  useEffect(() => {
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        scannerRef.current?.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    };
  }, []);

  // Fallback click-outside dismissal for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialog = trialDialogRef.current;
    if (!dialog || typeof HTMLDialogElement === "undefined") return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  // Auto-run shared report URL (?url=stripe.com) and detect Stripe checkout return (?checkout=success)
  useEffect(() => {
    if (hasAutoScannedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const checkoutState = params.get("checkout");
    const param = params.get("url")?.trim();
    hasAutoScannedRef.current = true;

    const timer = setTimeout(() => {
      if (checkoutState === "success" || checkoutState === "canceled") {
        setCheckoutBanner(checkoutState);
      }
      if (param) {
        setUrlInput(param);
        void executeScan(param, false);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Track scroll position for sticky Fix Pack CTA bar
  useEffect(() => {
    if (!result) return;

    const scorecardEl = scorecardRef.current;
    const fixPackEl = fixPackRef.current;

    const scorecardObserver = new IntersectionObserver(
      ([entry]) => {
        setScorecardPassed(!entry.isIntersecting && entry.boundingClientRect.bottom < 80);
      },
      { threshold: 0 }
    );

    const fixPackObserver = new IntersectionObserver(
      ([entry]) => {
        setFixPackInView(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    if (scorecardEl) scorecardObserver.observe(scorecardEl);
    if (fixPackEl) fixPackObserver.observe(fixPackEl);

    return () => {
      scorecardObserver.disconnect();
      fixPackObserver.disconnect();
    };
  }, [result]);

  function announceErrorDelayed(message: string) {
    if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    setLiveAnnouncement("");
    announceTimerRef.current = setTimeout(() => {
      setLiveAnnouncement(message);
    }, 500);
  }

  function focusScannerInput() {
    scannerRef.current?.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
    setTimeout(() => {
      inputRef.current?.focus();
    }, 220);
  }

  async function executeScan(targetUrl: string, syncHistory = true, fresh = false) {
    setLoading(true);
    setApiError(null);
    setProbeStep(0);
    setStickyDismissed(false);
    setGapResult(null);
    setGapError(null);
    setLiveAnnouncement(`Checking ${targetUrl} for AI search visibility.`);

    const stepInterval = setInterval(() => {
      setProbeStep((prev) => (prev < SCAN_STEPS.length - 1 ? prev + 1 : prev));
    }, 650);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl, fresh }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Check failed.");
      }
      const scanData = data as AeoScanResult;
      const hasIssues = scanData.checks.some((c) => c.status !== "pass");
      setResult(scanData);
      setFilter(hasIssues ? "issues" : "all");
      setShowPassedInline(false);
      setLayerFilter("all");
      if (syncHistory && typeof window !== "undefined") {
        const nextUrl = `${window.location.pathname}?url=${encodeURIComponent(scanData.hostname)}`;
        window.history.replaceState(null, "", nextUrl);
      }
      setLiveAnnouncement(
        `Check complete for ${scanData.hostname}. AI Visibility Score is ${scanData.overallScore} out of 100.`
      );
      track("scan_completed", {
        hostname: scanData.hostname,
        score: scanData.overallScore,
        grade: scanData.grade,
      });
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Check failed.";
      setApiError(message);
      setLiveAnnouncement(`Error: ${message}`);
    } finally {
      clearInterval(stepInterval);
      setLoading(false);
    }
  }

  function openTrialModal(plan: "starter" | "agency") {
    setSelectedPlan(plan);
    setLeadDomain(result?.hostname || urlInput.trim());
    setLeadError(null);
    setLeadSuccess(null);
    track("trial_modal_opened", {
      plan,
      billing: annualBilling ? "annual" : "monthly",
    });
    trialDialogRef.current?.showModal();
  }

  async function handleLeadSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLeadSubmitting(true);
    setLeadError(null);
    const billingMode = annualBilling ? "annual" : "monthly";
    try {
      // 1. Try Stripe Checkout first (when /api/checkout + Stripe keys are deployed)
      try {
        const checkoutRes = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: leadEmail,
            domain: leadDomain,
            plan: selectedPlan,
            billing: billingMode,
          }),
        });
        const contentType = checkoutRes.headers.get("content-type") || "";
        if (checkoutRes.ok && contentType.includes("application/json")) {
          const checkoutData = await checkoutRes.json();
          if (checkoutData.url) {
            track("checkout_started", { plan: selectedPlan, billing: billingMode });
            window.location.href = checkoutData.url;
            return;
          }
        }
      } catch {
        // Fall through to waitlist when Stripe Checkout route is not deployed
      }

      // 2. Graceful fallback to Supabase + Resend waitlist while Stripe is not yet configured
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: leadEmail,
          domain: leadDomain,
          plan: selectedPlan,
          billing: billingMode,
          score: result?.overallScore,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not submit your request.");
      }
      setLeadSuccess(data.message || "You're on the list!");
      setLeadEmail("");
      track("lead_submitted", {
        plan: selectedPlan,
        billing: billingMode,
      });
      setLiveAnnouncement(data.message || "Early access request saved.");
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setLeadSubmitting(false);
    }
  }

  async function copyShareLink(hostname: string) {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?url=${encodeURIComponent(hostname)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      track("share_report_copied", { hostname });
      setLiveAnnouncement(`Copied shareable report link for ${hostname}.`);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Ignore if clipboard unavailable
    }
  }

  async function handleCitationGapSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!result || !competitorInput.trim()) return;
    setGapLoading(true);
    setGapError(null);
    try {
      const prompts = customPrompt.trim() ? [customPrompt.trim()] : undefined;
      const res = await fetch("/api/citation-gap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: result.hostname,
          competitor: competitorInput.trim(),
          prompts,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Competitor visibility check failed.");
      }
      setGapResult(data as CitationGapResponse);
      track("citation_gap_completed", {
        domain: result.hostname,
        competitor: data.competitor,
        lostCount: data.summary?.lostCount ?? 0,
      });
    } catch (err) {
      setGapError(err instanceof Error ? err.message : "Competitor visibility check failed.");
    } finally {
      setGapLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = inputRef.current;
    if (el && !el.validity.valid) {
      setInputInvalid(true);
      el.focus();
      return;
    }
    setInputInvalid(false);
    void executeScan(urlInput);
  }

  function handleBlur() {
    const el = inputRef.current;
    if (!el) return;
    const isInvalid =
      el.matches(":user-invalid") || (urlInput.length > 0 && !el.validity.valid);
    setInputInvalid(isInvalid);
    if (isInvalid) {
      announceErrorDelayed("Website URL: Please enter a valid website address, like yourcompany.com.");
    }
  }

  function handleChange(val: string) {
    setUrlInput(val);
    if (inputInvalid && inputRef.current?.validity.valid) {
      setInputInvalid(false);
      if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
      setLiveAnnouncement("");
    }
  }

  async function copyFix(tab: FixTab, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTab(tab);
      setLiveAnnouncement(`Copied ${tab} fix to clipboard.`);
      setTimeout(() => setCopiedTab(null), 2000);
    } catch {
      // Ignore if clipboard API unavailable
    }
  }

  function downloadFix(tab: FixTab, text: string) {
    const meta = FIX_TABS.find((t) => t.id === tab);
    if (!meta) return;
    const blob = new Blob([text], { type: meta.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = meta.downloadName;
    a.click();
    URL.revokeObjectURL(url);
    track("fix_downloaded", { file: meta.downloadName });
    setLiveAnnouncement(`Downloaded ${meta.downloadName}.`);
  }

  async function copyCheckFix(check: AuditCheck) {
    const textToCopy = check.recommendation || check.detail;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedCheckId(check.id);
      setLiveAnnouncement(`Copied fix guidance for ${check.label}.`);
      setTimeout(() => setCopiedCheckId(null), 2000);
    } catch {
      fixPackRef.current?.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
    }
  }

  function getCheckActionMeta(check: AuditCheck): {
    label: string;
    kind: "download" | "copy";
  } | null {
    if (!result || check.status === "pass") return null;

    if (check.id === "llms-txt") {
      return { label: "Download llms.txt", kind: "download" };
    }
    if (check.id === "robots-ai-access") {
      return { label: "Download robots.txt", kind: "download" };
    }
    if (check.id === "structured-schema") {
      return { label: "Download Snippet", kind: "download" };
    }

    return {
      label: copiedCheckId === check.id ? "Copied" : "Copy fix",
      kind: "copy",
    };
  }

  function handleCheckAction(check: AuditCheck) {
    if (!result || check.status === "pass") return;

    if (check.id === "llms-txt") {
      downloadFix("llmsTxt", result.fixes.llmsTxt);
      return;
    }
    if (check.id === "robots-ai-access") {
      downloadFix("robotsTxt", result.fixes.robotsTxt);
      return;
    }
    if (check.id === "structured-schema") {
      downloadFix("jsonLd", result.fixes.jsonLd);
      return;
    }

    void copyCheckFix(check);
  }

  const issueChecks = result
    ? result.checks
        .filter((c) => c.status !== "pass")
        .sort((a, b) => (b.maxPoints - b.points) - (a.maxPoints - a.points))
    : [];
  const passedChecks = result ? result.checks.filter((c) => c.status === "pass") : [];
  const issueCount = issueChecks.length;
  const passCount = passedChecks.length;

  const missingPoints = issueChecks.reduce((sum, c) => sum + (c.maxPoints - c.points), 0);
  const projectedScore = result ? Math.min(100, result.overallScore + missingPoints) : 0;
  const projectedGrade = scoreToGrade(projectedScore);

  const allowedCrawlerCount = result
    ? result.crawlers.filter((c) => c.status === "allowed" || c.status === "default-allowed").length
    : 0;

  const matchesLayer = (c: AuditCheck) => (layerFilter === "all" ? true : c.layer === layerFilter);

  const visibleChecks = result
    ? filter === "issues"
      ? [
          ...issueChecks.filter(matchesLayer),
          ...(showPassedInline ? passedChecks.filter(matchesLayer) : []),
        ]
      : filter === "passed"
        ? passedChecks.filter(matchesLayer)
        : result.checks.filter(matchesLayer)
    : [];

  const filteredPassCount = passedChecks.filter(matchesLayer).length;

  const starterPrice = annualBilling ? 23 : 29;
  const agencyPrice = annualBilling ? 63 : 79;

  const showStickyBar = Boolean(
    result && issueCount > 0 && scorecardPassed && !fixPackInView && !stickyDismissed
  );

  return (
    <div className="flex-1 flex flex-col bg-white text-[#111827] min-w-0">
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      {/* Apple Minimal Navigation Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[#e5e7eb] bg-white/85 backdrop-blur-md">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 min-h-[72px] flex items-center justify-between gap-4">
          <a
            href="#scanner"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg transition-opacity duration-200 hover:opacity-85 shrink-0"
          >
            <span className="h-8 w-8 rounded-[9px] bg-[#111827] text-white flex items-center justify-center shrink-0">
              <Radar className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-[1.0625rem] font-bold tracking-tight text-[#111827] whitespace-nowrap">
              AEO Radar
            </span>
          </a>

          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2 text-sm font-medium text-[#4b5563] shrink-0">
            <a
              href="#scanner"
              className="hidden sm:inline-flex min-h-[44px] items-center px-3 rounded-lg hover:text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200"
            >
              Check Your Site
            </a>
            {result && (
              <a
                href="#fix-pack"
                className="hidden md:inline-flex min-h-[44px] items-center px-3 rounded-lg hover:text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200"
              >
                Fixes
              </a>
            )}
            <Link
              href="/methodology"
              className="hidden md:inline-flex min-h-[44px] items-center px-3 rounded-lg hover:text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200"
            >
              How It Works
            </Link>
            <a
              href="#pricing"
              className="hidden sm:inline-flex min-h-[44px] items-center px-3 rounded-lg hover:text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200"
            >
              Pricing
            </a>
            <a
              href="#faq"
              className="hidden lg:inline-flex min-h-[44px] items-center px-3 rounded-lg hover:text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200"
            >
              FAQ
            </a>
            <button
              type="button"
              onClick={() => openTrialModal("starter")}
              className="ml-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#111827] px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1f2937] transition-colors duration-200 shadow-[0_1px_2px_rgba(17,24,39,0.08)] whitespace-nowrap cursor-pointer"
            >
              Start Free Trial
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        </div>
      </header>

      <main className={`flex-1 ${showStickyBar ? "pb-24" : ""}`}>
        {checkoutBanner && (
          <div
            role="status"
            className={`no-print border-b px-4 sm:px-6 py-3 ${
              checkoutBanner === "success"
                ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]"
                : "border-[#fde68a] bg-[#fffbeb] text-[#92400e]"
            }`}
          >
            <div className="mx-auto max-w-[1120px] flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2">
                {checkoutBanner === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-[#047857] shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-[#b45309] shrink-0" aria-hidden="true" />
                )}
                <span>
                  {checkoutBanner === "success"
                    ? "Subscription active! Welcome to AEO Radar — check your inbox for your receipt and weekly tracking setup."
                    : "Checkout was canceled — no charge was made. You can restart anytime below."}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutBanner(null)}
                aria-label="Dismiss checkout notice"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-black/5 transition-colors duration-200 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Hero & Website URL Input */}
        <section
          id="scanner"
          ref={scannerRef}
          className="no-print bg-hero-mesh pt-14 pb-12 sm:pt-24 sm:pb-16 border-b border-slate-200/60"
        >
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex rounded-full bg-gradient-to-r from-teal-400/50 via-sky-400/50 to-indigo-400/50 p-[1px] shadow-xs mb-6">
                <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-teal-50/95 via-white to-indigo-50/95 px-3.5 py-1.5 text-[13px] font-semibold text-teal-800">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  AI Search Visibility Check
                </div>
              </div>

              <h1 className="text-[2.25rem] sm:text-[3.5rem] font-extrabold tracking-[-0.03em] text-[#111827] leading-[1.08] [text-wrap:balance]">
                See if AI search{" "}
                <span className="text-brand-gradient">recommends your business.</span>
              </h1>

              <p className="mt-5 text-base sm:text-[1.125rem] text-[#4b5563] max-w-[610px] mx-auto leading-[1.65]">
                Check your website in 5 seconds. See how ChatGPT, Perplexity, Claude, and Gemini
                read your site—and get simple, ready-to-upload fixes to win more recommendations.
              </p>
            </div>

            {/* Scanner Input Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-10 mx-auto max-w-[680px]"
            >
              <div className="flex items-baseline justify-between mb-2.5 px-1 gap-3 text-[13px]">
                <label
                  htmlFor={inputId}
                  className="font-semibold text-[#111827]"
                >
                  Website URL
                </label>
                <span id={hintId} className="text-[#6b7280]">
                  Free check · No signup required
                </span>
              </div>

              <div className="rounded-[18px] border border-[#d1d5db] bg-white p-2 shadow-[0_12px_36px_rgba(17,24,39,0.06),0_1px_3px_rgba(17,24,39,0.04)] focus-within:border-[#0f766e] focus-within:ring-4 focus-within:ring-[#0f766e]/10 transition-all duration-200">
                <div className="flex flex-col sm:flex-row gap-2 items-stretch">
                  <div className="relative flex-1 min-w-0">
                    <div className="pointer-events-none absolute left-3.5 top-3.5 flex items-center text-[#6b7280]">
                      <Globe className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
                    </div>
                    <input
                      ref={inputRef}
                      id={inputId}
                      name="url"
                      type="text"
                      inputMode="url"
                      required
                      pattern="(https?:\/\/)?[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([/?#].*)?"
                      placeholder="Enter your website (e.g. stripe.com)"
                      value={urlInput}
                      onChange={(e) => handleChange(e.target.value)}
                      onBlur={handleBlur}
                      aria-invalid={inputInvalid ? "true" : "false"}
                      aria-describedby={inputInvalid ? `${hintId} ${errorId}` : hintId}
                      className={`aeo-input w-full min-h-[48px] rounded-xl border border-transparent bg-transparent pl-10 pr-4 py-2.5 text-base text-[#111827] placeholder:text-[#9ca3af] focus:outline-none transition-colors duration-200 ${
                        inputInvalid ? "user-invalid-fallback" : ""
                      }`}
                    />

                    <div
                      id={errorId}
                      className="error-msg items-center gap-1.5 px-2 pt-2 pb-1 text-[13px] font-medium text-[#b91c1c]"
                    >
                      <XCircle className="h-4 w-4 text-[#b91c1c] shrink-0" aria-hidden="true" />
                      <span>Please enter a valid website address, like yourcompany.com.</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-6 py-3 text-[15px] font-semibold text-white hover:from-teal-700 hover:to-cyan-700 shadow-md shadow-teal-600/20 disabled:opacity-60 transition-all duration-200 cursor-pointer shrink-0"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        Checking…
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4" aria-hidden="true" />
                        Check My Site
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Demo Chips + Speed Note */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1 text-[13px] text-[#6b7280]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-[#4b5563]">Try an example:</span>
                  {SAMPLE_DOMAINS.map((domain) => (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => {
                        setUrlInput(domain);
                        setInputInvalid(false);
                        void executeScan(domain);
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-full border border-[#e5e7eb] bg-[#f8fafc] px-3.5 py-2 font-mono text-xs text-[#4b5563] hover:border-[#99f6e4] hover:bg-[#f0fdfa] hover:text-[#0f766e] transition-colors duration-200 cursor-pointer"
                    >
                      {domain}
                    </button>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#6b7280]">
                  <Clock className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
                  Free · Takes ~5 seconds
                </span>
              </div>
            </form>

            {/* Live Progress Steps */}
            {loading && (
              <div className="mt-8 mx-auto max-w-[680px] rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-5 sm:p-6">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0f766e] mb-4">
                  <span className="inline-flex items-center gap-2">
                    <Radar className="h-4 w-4 radar-sweep" aria-hidden="true" />
                    Checking {urlInput}
                  </span>
                  <span className="font-mono tabular-nums text-[#4b5563]">
                    Step {probeStep + 1} of {SCAN_STEPS.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {SCAN_STEPS.map((step, i) => (
                    <div
                      key={step}
                      className={`flex items-center gap-3 text-sm transition-colors duration-200 ${
                        i <= probeStep ? "text-[#111827] font-medium" : "text-[#6b7280]"
                      }`}
                    >
                      {i < probeStep ? (
                        <CheckCircle2 className="h-4 w-4 text-[#0f766e] shrink-0" aria-hidden="true" />
                      ) : i === probeStep ? (
                        <Loader2 className="h-4 w-4 text-[#0f766e] animate-spin motion-reduce:animate-none shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-[#d1d5db] shrink-0" aria-hidden="true" />
                      )}
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {apiError && (
              <div
                role="alert"
                className="mt-6 mx-auto max-w-[680px] rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-4 text-sm text-[#991b1b] flex items-start gap-3"
              >
                <XCircle className="h-5 w-5 text-[#b91c1c] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#7f1d1d]">We could not complete this check</p>
                  <p className="mt-0.5 text-[#991b1b]">{apiError}</p>
                </div>
              </div>
            )}

            {/* Supported AI Assistants Strip */}
            <div
              aria-label="Supported AI assistants"
              className="mt-12 pt-8 border-t border-[#e5e7eb] flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-sm font-medium text-[#4b5563]"
            >
              {SUPPORTED_ENGINES.map((engine) => (
                <span key={engine} className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0f766e]/70" aria-hidden="true" />
                  {engine}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Pre-Scan Sample Report Section */}
        {!result && !loading && (
          <section id="sample-report" className="no-print bg-white pt-10 pb-14 sm:pt-12 sm:pb-20">
            <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
              <div className="max-w-[760px] mx-auto text-center mb-10">
                <p className="inline-flex items-center rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-700 mb-3.5">
                  Instant Visibility Report
                </p>
                <h2 className="text-[1.75rem] sm:text-[2.5rem] font-bold tracking-[-0.025em] text-slate-900 leading-[1.15] [text-wrap:balance]">
                  Know your score and what to fix first
                </h2>
                <p className="mt-3.5 max-w-[600px] mx-auto text-base sm:text-[1.0625rem] text-[#4b5563] leading-relaxed [text-wrap:balance]">
                  See your visibility score, which AI assistants can access your site, and the
                  highest-impact fixes to deploy first.
                </p>
              </div>

              <div className="rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_24px_64px_rgba(17,24,39,0.07),0_2px_6px_rgba(17,24,39,0.03)] overflow-hidden">
                {/* Sample Report Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5e7eb] bg-[#fcfcfd] px-5 sm:px-8 py-4">
                  <div className="inline-flex items-center gap-2.5 text-[15px] font-semibold text-[#111827]">
                    <FileText className="h-4 w-4 text-[#0f766e] shrink-0" aria-hidden="true" />
                    <span>
                      Sample Report ·{" "}
                      <span className="font-mono text-[#0f766e]">stripe.com</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUrlInput("stripe.com");
                      setInputInvalid(false);
                      void executeScan("stripe.com");
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#d1d5db] bg-white px-4 py-2 text-sm font-semibold text-[#111827] hover:bg-[#f8fafc] hover:border-[#9ca3af] transition-colors duration-200 cursor-pointer"
                  >
                    Run live check on stripe.com
                    <ArrowUpRight className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
                  </button>
                </div>

                {/* Sample Report Body */}
                <div className="p-5 sm:p-8 space-y-8">
                  <div className="flex flex-col lg:flex-row gap-8 items-start lg:items-center">
                    <ScoreDial score={67} grade="C" />

                    <div className="flex-1 min-w-0 w-full">
                      <div className="inline-flex items-center gap-2 rounded-full border border-[#99f6e4] bg-[#f0fdfa] px-3.5 py-1.5 text-sm font-semibold text-[#0f766e] tabular-nums mb-4">
                        <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                        3 quick fixes → up to 96/100 (Grade A)
                      </div>

                      <h3 className="text-[1.375rem] font-bold tracking-tight text-[#111827]">
                        AI Visibility Score
                      </h3>
                      <p className="mt-2 text-[15px] text-[#4b5563] max-w-[62ch] leading-relaxed">
                        <strong className="text-[#111827]">Bottom line:</strong> AI assistants can
                        read your pages well (90%), but Business Info is low (47%). Fix the 3 items
                        below to lift your score by +29 points.
                      </p>

                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {[
                          {
                            name: "AI Access",
                            score: "24/45",
                            verdict: "Fair",
                            desc: "Can AI assistants visit and find your key pages?",
                            pct: 53,
                            barClass: "bg-teal-600",
                            icon: Bot,
                            chipClass: "bg-teal-50 text-teal-700 ring-teal-200",
                          },
                          {
                            name: "Page Readability",
                            score: "36/40",
                            verdict: "Strong",
                            desc: "Can AI read your copy cleanly without missing text?",
                            pct: 90,
                            barClass: "bg-indigo-600",
                            icon: FileCode2,
                            chipClass: "bg-indigo-50 text-indigo-700 ring-indigo-200",
                          },
                          {
                            name: "Business Info",
                            score: "7/15",
                            verdict: "Needs work",
                            desc: "Does your site clearly state what you do and who you serve?",
                            pct: 47,
                            barClass: "bg-violet-600",
                            icon: ShieldCheck,
                            chipClass: "bg-violet-50 text-violet-700 ring-violet-200",
                          },
                        ].map((pillar) => {
                          const PillarIcon = pillar.icon;
                          return (
                            <div
                              key={pillar.name}
                              className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4 flex flex-col justify-between"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#111827] min-w-0">
                                    <span
                                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ring-1 ring-inset shrink-0 ${pillar.chipClass}`}
                                    >
                                      <PillarIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                    </span>
                                    <span className="truncate">{pillar.name}</span>
                                  </span>
                                  <span className="font-mono text-xs font-semibold text-[#111827] tabular-nums shrink-0">
                                    {pillar.score}
                                  </span>
                                </div>
                                <p className="text-xs text-[#6b7280] leading-relaxed mb-3">
                                  {pillar.desc}
                                </p>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[#e5e7eb] overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${pillar.barClass}`}
                                  style={{ width: `${pillar.pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Sample Top 3 Fixes + AI Assistant Access */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 pt-7 border-t border-[#e5e7eb]">
                    <div className="lg:col-span-7">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <h3 className="text-lg font-bold tracking-tight text-[#111827]">
                          What to Fix First
                        </h3>
                        <span className="text-xs font-medium text-[#6b7280]">
                          3 issues to fix · 7 checks passed
                        </span>
                      </div>

                      <div className="space-y-3">
                        {[
                          {
                            title: "Add an AI Guide File (llms.txt)",
                            status: "fail" as const,
                            pts: "+15 pts",
                            desc: "Your site doesn't have an llms.txt guide yet, so AI tools have to guess which pages matter most.",
                            cta: "Download llms.txt",
                            icon: Download,
                          },
                          {
                            title: "Allow Claude to Read Your Site",
                            status: "warn" as const,
                            pts: "+8 pts",
                            desc: "Your site settings don't explicitly welcome Claude's reader, which can limit mentions in Claude answers.",
                            cta: "Download robots.txt",
                            icon: Download,
                          },
                          {
                            title: "Add Structured Business & FAQ Info",
                            status: "warn" as const,
                            pts: "+6 pts",
                            desc: "AI search engines can't see a clear summary of your company details and common questions.",
                            cta: "Copy Snippet",
                            icon: Copy,
                          },
                        ].map((item) => {
                          const ActionIcon = item.icon;
                          return (
                            <article
                              key={item.title}
                              className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-5 hover:border-[#d1d5db] transition-colors duration-200"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                <h4 className="text-[15px] font-semibold text-[#111827]">
                                  {item.title}
                                </h4>
                                <div className="flex items-center gap-2">
                                  <StatusPill status={item.status} />
                                  <span className="rounded-full bg-[#f0fdfa] border border-[#99f6e4] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#0f766e] tabular-nums">
                                    {item.pts}
                                  </span>
                                </div>
                              </div>
                              <p className="text-sm text-[#4b5563] leading-relaxed mb-3">
                                {item.desc}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setUrlInput("stripe.com");
                                  setInputInvalid(false);
                                  void executeScan("stripe.com");
                                }}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-3.5 py-2 text-xs font-semibold text-[#111827] hover:border-[#99f6e4] hover:bg-[#f0fdfa] hover:text-[#0f766e] transition-colors duration-200 cursor-pointer"
                              >
                                <ActionIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                {item.cta}
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <h3 className="text-lg font-bold tracking-tight text-[#111827]">
                          AI Assistant Access
                        </h3>
                        <span className="text-xs font-medium text-[#6b7280]">
                          3 of 4 allowed
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {[
                          { name: "ChatGPT Search", bot: "OAI-SearchBot", status: "allowed" as const },
                          { name: "Perplexity", bot: "PerplexityBot", status: "allowed" as const },
                          { name: "Claude", bot: "ClaudeBot", status: "blocked" as const },
                          { name: "Google Gemini", bot: "Google-Extended", status: "allowed" as const },
                        ].map((row) => (
                          <div
                            key={row.bot}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-3.5"
                          >
                            <div className="min-w-0">
                              <p className="text-[15px] font-semibold text-[#111827] truncate">
                                {row.name}
                              </p>
                              <p className="font-mono text-xs text-[#6b7280] mt-0.5 truncate">
                                {row.bot}
                              </p>
                            </div>
                            <CrawlerBadge status={row.status} />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Pre-Scan Code Preview (Stripe Docs dark obsidian-slate contrast) */}
                  <div className="pt-7 border-t border-[#e5e7eb]">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <h3 className="text-base sm:text-lg font-bold tracking-tight text-[#111827]">
                        Ready-to-Upload Fix Preview
                      </h3>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700">
                        Auto-generated for your domain
                      </span>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-[#0f172a] text-slate-100 overflow-hidden shadow-lg shadow-slate-900/10">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs sm:text-sm font-semibold text-slate-100">
                            llms.txt
                          </span>
                          <span className="hidden sm:inline text-xs text-slate-400">
                            AI Guide File · Upload to your website root
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={focusScannerInput}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-teal-600 to-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:from-teal-500 hover:to-cyan-500 transition-all duration-200 cursor-pointer shrink-0"
                        >
                          Generate for My Site
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="p-4 overflow-x-auto">
                        <pre className="text-xs sm:text-[13px] font-mono leading-relaxed">
                          {SAMPLE_LLMS_PREVIEW.split("\n").map((line, i) => (
                            <div key={i} className="flex items-start">
                              <span
                                aria-hidden="true"
                                className="select-none w-7 pr-3 text-right text-slate-500 tabular-nums shrink-0"
                              >
                                {i + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                {renderCodeLine(line, "llmsTxt", true)}
                              </div>
                            </div>
                          ))}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pre-Scan Executive Weekly Tracking Banner */}
              <div className="mt-8 rounded-3xl border border-teal-200/80 ring-1 ring-indigo-500/10 bg-gradient-to-br from-teal-50/70 via-white to-indigo-50/60 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm">
                <div className="max-w-[560px]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700 mb-3">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                    Weekly AI Visibility Tracking
                  </span>
                  <h3 className="text-xl sm:text-[1.375rem] font-bold tracking-tight text-[#111827]">
                    Know the moment ChatGPT or Perplexity recommends a rival instead of you
                  </h3>
                  <p className="mt-2 text-[15px] text-[#4b5563] leading-relaxed">
                    Automatically test real customer questions every week across ChatGPT, Claude,
                    Gemini, and Perplexity. Spot drops early and export clean PDF reports.
                  </p>
                </div>
                <a
                  href="#pricing"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-teal-600 to-cyan-600 px-6 py-2.5 text-sm font-semibold text-white hover:from-teal-700 hover:to-cyan-700 shadow-md shadow-teal-600/20 transition-all duration-200 shrink-0"
                >
                  See Plans
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>
        )}

        {/* Live Diagnostic Report */}
        {result && (
          <section
            ref={resultsRef}
            className="mx-auto max-w-[1120px] px-4 sm:px-6 py-12 sm:py-16 space-y-10"
          >
            {/* Print-only White-Label Agency Cover Header (uses h2 so single h1 outside dialog is preserved) */}
            <div className="hidden print-only border-b border-[#cbd5e1] pb-4 mb-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#4b5563]">
                    Prepared by {agencyBrandName.trim() || "AEO Radar"}
                  </p>
                  <h2 className="text-2xl font-bold text-[#111827] mt-1">
                    AI Visibility Report — {result.hostname}
                  </h2>
                </div>
                <p className="text-xs font-mono text-[#4b5563]">
                  {new Date(result.scannedAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>

            {/* Executive Summary Card */}
            <div className="surface-card rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_24px_64px_rgba(17,24,39,0.07),0_2px_6px_rgba(17,24,39,0.03)] overflow-hidden">
              {/* Report Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5e7eb] bg-[#fcfcfd] px-5 sm:px-8 py-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <DomainFavicon hostname={result.hostname} />
                  <h2
                    title={result.hostname}
                    className="text-base sm:text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap overflow-hidden text-ellipsis min-w-0"
                  >
                    {result.hostname}
                  </h2>
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${result.hostname} in a new tab`}
                    className="no-print inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#6b7280] hover:text-[#0f766e] hover:bg-[#f0fdfa] transition-colors duration-200 shrink-0"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void executeScan(result.hostname, true, true)}
                    title="Re-check live to verify uploaded fixes"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#d1d5db] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#111827] hover:bg-[#f8fafc] disabled:opacity-50 transition-colors duration-200 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 text-[#0f766e] ${loading ? "animate-spin motion-reduce:animate-none" : ""}`}
                      aria-hidden="true"
                    />
                    Re-check
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPdfOptions((v) => !v)}
                    title="Export a white-label PDF report"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#d1d5db] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200 cursor-pointer"
                  >
                    <FileDown className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
                    Export PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyShareLink(result.hostname)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold text-[#4b5563] hover:text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200 cursor-pointer"
                  >
                    {shareCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Share Report
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Optional White-Label Client PDF Export Bar */}
              {showPdfOptions && (
                <div className="no-print border-b border-[#e5e7eb] bg-[#f8fafc] px-5 sm:px-8 py-4">
                  <div className="max-w-xl space-y-2">
                    <label
                      htmlFor="agency-brand-input"
                      className="block text-xs font-semibold text-[#111827]"
                    >
                      Agency or Company Name (optional)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="agency-brand-input"
                        type="text"
                        placeholder="e.g. Northstar Marketing"
                        value={agencyBrandName}
                        onChange={(e) => setAgencyBrandName(e.target.value)}
                        className="flex-1 min-h-[44px] rounded-xl border border-[#d1d5db] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9ca3af] focus:outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 transition-colors duration-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          track("pdf_report_exported", {
                            hostname: result.hostname,
                            whiteLabel: Boolean(agencyBrandName.trim()),
                          });
                          window.print();
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0f766e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115e59] transition-colors duration-200 cursor-pointer shrink-0"
                      >
                        <FileDown className="h-4 w-4" aria-hidden="true" />
                        Download PDF Report
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Executive Summary Body */}
              <div className="p-5 sm:p-8 space-y-8">
                <div className="flex flex-col lg:flex-row gap-8 items-start">
                  <ScoreDial score={result.overallScore} grade={result.grade} />

                  <div className="flex-1 min-w-0 w-full space-y-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {issueCount > 0 ? (
                        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#99f6e4] bg-[#f0fdfa] px-3.5 py-1.5 text-sm font-semibold text-[#0f766e] tabular-nums">
                          <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {issueCount} quick {issueCount === 1 ? "fix" : "fixes"} → up to{" "}
                            {projectedScore}/100 (Grade {projectedGrade})
                          </span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-3.5 py-1.5 text-sm font-semibold text-[#047857]">
                          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          All checks passed — maximum score achieved
                        </div>
                      )}

                      {/* Measurable Before -> After delta from scan history */}
                      {result.history && (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e7eb] bg-[#f8fafc] px-3 py-1.5 text-xs font-mono font-medium text-[#374151] tabular-nums">
                          <TrendingUp
                            className={`h-3.5 w-3.5 ${
                              result.history.delta > 0
                                ? "text-[#047857]"
                                : result.history.delta < 0
                                  ? "text-[#b91c1c]"
                                  : "text-[#6b7280]"
                            }`}
                            aria-hidden="true"
                          />
                          {result.history.delta > 0 ? (
                            <span className="text-[#047857]">
                              +{result.history.delta} pts since last check (was {result.history.previousScore})
                            </span>
                          ) : result.history.delta < 0 ? (
                            <span className="text-[#b91c1c]">
                              {result.history.delta} pts since last check (was {result.history.previousScore})
                            </span>
                          ) : (
                            <span>
                              Unchanged from {result.history.previousScore} · {result.history.totalScans} checks tracked
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xl font-bold tracking-tight text-[#111827]">
                        AI Visibility Score
                      </h3>
                      {(result.siteMeta.title || result.siteMeta.description) && (
                        <p className="mt-1 text-sm text-[#4b5563] line-clamp-2 leading-relaxed">
                          {result.siteMeta.title}
                          {result.siteMeta.description ? ` — ${result.siteMeta.description}` : ""}
                        </p>
                      )}
                    </div>

                    {/* Dynamic Plain-English Bottom Line Takeaway */}
                    {(() => {
                      const layers = [
                        {
                          name: "AI Access",
                          score: result.layerScores.discovery.score,
                          max: result.layerScores.discovery.max,
                          pct: Math.round(
                            (result.layerScores.discovery.score / result.layerScores.discovery.max) * 100
                          ),
                        },
                        {
                          name: "Page Readability",
                          score: result.layerScores.parsability.score,
                          max: result.layerScores.parsability.max,
                          pct: Math.round(
                            (result.layerScores.parsability.score / result.layerScores.parsability.max) * 100
                          ),
                        },
                        {
                          name: "Business Info",
                          score: result.layerScores.capability.score,
                          max: result.layerScores.capability.max,
                          pct: Math.round(
                            (result.layerScores.capability.score / result.layerScores.capability.max) * 100
                          ),
                        },
                      ];
                      const sorted = [...layers].sort((a, b) => a.pct - b.pct);
                      const weakest = sorted[0];
                      const strongest = sorted[sorted.length - 1];

                      return (
                        <p className="text-[15px] text-[#4b5563] leading-relaxed max-w-[65ch]">
                          <strong className="text-[#111827]">Bottom line: </strong>
                          {weakest.pct >= 85 ? (
                            <>
                              Your site scores well across{" "}
                              <strong className="text-[#047857]">
                                AI Access, Page Readability, and Business Info
                              </strong>{" "}
                              — AI assistants can reliably read and recommend your business.
                            </>
                          ) : (
                            <>
                              AI assistants handle{" "}
                              <strong className="text-[#111827]">
                                {strongest.name} ({strongest.pct}%)
                              </strong>{" "}
                              well, but{" "}
                              <strong className="text-[#b91c1c]">
                                {weakest.name} is low ({weakest.pct}%)
                              </strong>
                              .{" "}
                              {issueCount > 0 && (
                                <>
                                  Fix the {issueCount} {issueCount === 1 ? "item" : "items"} below to
                                  lift your score by +{missingPoints} points.
                                </>
                              )}
                            </>
                          )}
                        </p>
                      );
                    })()}

                    {/* Concise Site Facts Pills */}
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4b5563] tabular-nums">
                      <span className="rounded-full bg-[#f8fafc] px-3 py-1 border border-[#e5e7eb]">
                        {result.siteMeta.wordCount.toLocaleString()} words on homepage
                      </span>
                      <span className="rounded-full bg-[#f8fafc] px-3 py-1 border border-[#e5e7eb]">
                        {result.siteMeta.schemaTypes.length}{" "}
                        {result.siteMeta.schemaTypes.length === 1 ? "business info block" : "business info blocks"}
                      </span>
                      {result.siteMeta.likelyJsOnly && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#fef2f2] px-3 py-1 border border-[#fecaca] text-[#b91c1c] font-semibold">
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          Hidden behind scripts
                        </span>
                      )}
                    </div>

                    {/* 3 Pillars Grid: AI Access / Page Readability / Business Info */}
                    <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
                      {[
                        {
                          name: "AI Access",
                          sub: "Can AI assistants visit and find your key pages?",
                          data: result.layerScores.discovery,
                          icon: Bot,
                          chipClass: "bg-teal-50 text-teal-700 ring-teal-200",
                        },
                        {
                          name: "Page Readability",
                          sub: "Can AI read your copy cleanly without missing text?",
                          data: result.layerScores.parsability,
                          icon: FileCode2,
                          chipClass: "bg-indigo-50 text-indigo-700 ring-indigo-200",
                        },
                        {
                          name: "Business Info",
                          sub: "Does your site clearly state what you do and who you serve?",
                          data: result.layerScores.capability,
                          icon: ShieldCheck,
                          chipClass: "bg-violet-50 text-violet-700 ring-violet-200",
                        },
                      ].map(({ name, sub, data, icon: Icon, chipClass }) => {
                        const pct = Math.round((data.score / data.max) * 100);
                        const verdict = getLayerVerdict(pct);
                        const barColor =
                          pct >= 75
                            ? "bg-[#0f766e]"
                            : pct >= 50
                              ? "bg-[#d97706]"
                              : "bg-[#dc2626]";

                        return (
                          <div
                            key={name}
                            className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#111827] min-w-0">
                                  <span
                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ring-1 ring-inset shrink-0 ${chipClass}`}
                                  >
                                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                  </span>
                                  <span className="truncate">{name}</span>
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold shrink-0 ${verdict.tone} ${verdict.pillBg}`}
                                >
                                  {verdict.label}
                                </span>
                              </div>

                              <div className="flex items-baseline justify-between">
                                <span className="text-base font-bold font-mono text-[#111827] tabular-nums">
                                  {data.score}
                                  <span className="text-xs font-normal text-[#6b7280]">/{data.max}</span>
                                </span>
                                <span className="text-xs font-mono font-medium text-[#4b5563] tabular-nums">
                                  {pct}%
                                </span>
                              </div>

                              <div className="h-1.5 w-full rounded-full bg-[#e5e7eb] overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${barColor} transition-all duration-200 motion-reduce:transition-none`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>

                            <p className="text-xs text-[#6b7280] leading-snug">{sub}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Actionable Priority Banner when issues exist */}
            {issueCount > 0 && (
              <div className="no-print rounded-2xl border border-[#99f6e4] bg-[#f0fdfa] px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Wrench className="h-5 w-5 text-[#0f766e] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm sm:text-[15px] font-semibold text-[#111827]">
                      {issueCount} quick {issueCount === 1 ? "fix" : "fixes"} can raise{" "}
                      {result.hostname} from{" "}
                      <span className="font-mono text-[#0f766e] tabular-nums">
                        {result.overallScore} to {projectedScore} (Grade {projectedGrade})
                      </span>
                    </p>
                    <p className="text-sm text-[#4b5563] mt-0.5">
                      Copy or download your custom website files below—ready to hand to your team
                      or upload in minutes.
                    </p>
                  </div>
                </div>
                <a
                  href="#fix-pack"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#0f766e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#115e59] transition-colors duration-200 shrink-0"
                >
                  View Fixes
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}

            {/* What to Fix First (Filterable Scorecard) */}
            <div
              ref={scorecardRef}
              className="surface-card rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,0.04)] overflow-hidden"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#e5e7eb] px-5 sm:px-8 py-5">
                <div>
                  <h3 id={scorecardCaptionId} className="text-lg sm:text-xl font-bold tracking-tight text-[#111827]">
                    What to Fix First
                  </h3>
                  <p className="text-sm text-[#4b5563] mt-0.5">
                    {issueCount > 0
                      ? `${issueCount} ${issueCount === 1 ? "issue" : "issues"} to fix · ${passCount} checks passed`
                      : `All ${passCount} visibility checks passed cleanly.`}
                  </p>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2.5 max-w-full">
                  {/* Pillar filter */}
                  <div className="inline-flex flex-wrap max-w-full gap-1 rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-1 text-xs font-semibold">
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "discovery", label: "AI Access" },
                        { id: "parsability", label: "Readability" },
                        { id: "capability", label: "Business Info" },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setLayerFilter(item.id)}
                        className={`inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 transition-colors duration-200 cursor-pointer ${
                          layerFilter === item.id
                            ? "bg-white text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.06)]"
                            : "text-[#4b5563] hover:text-[#111827]"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  {/* Status filter */}
                  <div className="inline-flex flex-wrap max-w-full gap-1 rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-1 text-xs font-semibold">
                    {(
                      [
                        { id: "issues", label: `To Fix (${issueCount})` },
                        { id: "all", label: `All (${result.checks.length})` },
                        { id: "passed", label: `Passed (${passCount})` },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setFilter(item.id);
                          if (item.id !== "issues") setShowPassedInline(false);
                        }}
                        className={`inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 transition-colors duration-200 cursor-pointer tabular-nums ${
                          filter === item.id
                            ? "bg-[#0f766e] text-white"
                            : "text-[#4b5563] hover:text-[#111827]"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Audit Cards */}
              <div className="p-4 sm:p-6 space-y-3">
                {visibleChecks.length === 0 ? (
                  <div className="py-10 text-center text-sm text-[#4b5563]">
                    No checks match the selected filters.
                  </div>
                ) : (
                  visibleChecks.map((check) => {
                    const action = getCheckActionMeta(check);
                    const pointGain = check.maxPoints - check.points;
                    return (
                      <article
                        key={check.id}
                        className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-5 space-y-3 hover:border-[#d1d5db] transition-colors duration-200"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                            <h4 className="text-[15px] font-semibold text-[#111827] leading-snug">
                              {check.label}
                            </h4>
                            <span className="mt-0.5 inline-block text-xs font-medium text-[#6b7280]">
                              {formatLayerName(check.layer)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <StatusPill status={check.status} />
                            {pointGain > 0 && (
                              <span className="inline-flex items-center rounded-full bg-[#f0fdfa] border border-[#99f6e4] px-2.5 py-0.5 text-xs font-mono font-semibold text-[#0f766e] tabular-nums whitespace-nowrap">
                                +{pointGain} pts
                              </span>
                            )}
                            <span className="font-mono text-sm font-bold text-[#111827] tabular-nums whitespace-nowrap">
                              {check.points}
                              <span className="font-normal text-[#6b7280]">/{check.maxPoints}</span>
                            </span>
                          </div>
                        </div>

                        <p className="text-sm text-[#4b5563] leading-relaxed">{check.detail}</p>

                        {check.recommendation && (
                          <div className="rounded-xl border border-[#99f6e4] bg-[#f0fdfa] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p className="text-sm text-[#115e59] leading-relaxed">
                              <span className="font-semibold text-[#0f766e]">How to fix: </span>
                              {check.recommendation}
                            </p>
                            {action && (
                              <button
                                type="button"
                                onClick={() => handleCheckAction(check)}
                                className="no-print inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#0f766e]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f766e] hover:bg-[#0f766e] hover:text-white transition-colors duration-200 cursor-pointer shrink-0 self-start sm:self-center"
                              >
                                {action.kind === "download" ? (
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : copiedCheckId === check.id ? (
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {action.label}
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })
                )}
              </div>

              {/* Expandable Passed Checks Row */}
              {filter === "issues" && filteredPassCount > 0 && (
                <div className="no-print border-t border-[#e5e7eb] bg-[#f8fafc] px-5 sm:px-6 py-2">
                  <button
                    type="button"
                    aria-expanded={showPassedInline}
                    onClick={() => setShowPassedInline((prev) => !prev)}
                    className="w-full min-h-[44px] flex items-center justify-between text-sm font-medium text-[#374151] hover:text-[#111827] transition-colors duration-200 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                      <span>
                        {filteredPassCount} {filteredPassCount === 1 ? "check" : "checks"} passed —{" "}
                        <span className="text-[#0f766e] font-semibold underline underline-offset-2">
                          {showPassedInline ? "Hide details" : "Show details"}
                        </span>
                      </span>
                    </span>
                    {showPassedInline ? (
                      <ChevronUp className="h-4 w-4 text-[#6b7280]" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#6b7280]" aria-hidden="true" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* AI Assistant Access — 6-Crawler Grid */}
            <div className="surface-card rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,0.04)] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e7eb] px-5 sm:px-8 py-5">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#111827]">
                    AI Assistant Access
                  </h3>
                  <p className="text-sm text-[#4b5563] mt-0.5">
                    Live permissions checked at{" "}
                    <code className="font-mono text-xs text-[#0f766e] break-all">
                      {result.origin}/robots.txt
                    </code>
                  </p>
                </div>
                <span className="rounded-full border border-[#e5e7eb] bg-[#f8fafc] px-3.5 py-1.5 text-xs font-semibold text-[#111827] tabular-nums shrink-0">
                  {allowedCrawlerCount} of {result.crawlers.length} AI assistants allowed
                </span>
              </div>

              <div className="p-5 sm:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {result.crawlers.map((crawler) => {
                  const display = CRAWLER_DISPLAY[crawler.bot];
                  return (
                    <div
                      key={crawler.bot}
                      className="h-full flex flex-col justify-between gap-4 rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4"
                    >
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#111827] truncate">
                          {display?.label ?? crawler.vendor}
                        </p>
                        <p className="font-mono text-xs text-[#6b7280] mt-0.5 truncate" title={crawler.bot}>
                          {crawler.bot}
                        </p>
                        <p className="mt-2 text-[13px] text-[#4b5563] leading-snug">
                          {display?.description ?? crawler.purpose}
                        </p>
                      </div>
                      <div className="flex justify-end pt-3 border-t border-[#e5e7eb]">
                        <CrawlerBadge status={crawler.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ready-to-Upload Fix Pack */}
            <div
              id="fix-pack"
              ref={fixPackRef}
              className="surface-card rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,0.04)] overflow-hidden scroll-mt-24"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5e7eb] px-5 sm:px-8 py-5">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#111827]">
                    Ready-to-Upload Fixes for {result.hostname}
                  </h3>
                  <p className="text-sm text-[#4b5563] mt-0.5">
                    Download these tailored files and upload them to your website—or send them
                    straight to your developer.
                  </p>
                </div>
                <button
                  type="button"
                  aria-pressed={wrapLines}
                  onClick={() => setWrapLines((w) => !w)}
                  className={`no-print inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors duration-200 cursor-pointer shrink-0 ${
                    wrapLines
                      ? "border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e]"
                      : "border-[#d1d5db] bg-white text-[#4b5563] hover:bg-[#f8fafc]"
                  }`}
                >
                  <WrapText className="h-3.5 w-3.5" aria-hidden="true" />
                  {wrapLines ? "Wrap lines: On" : "Wrap lines: Off"}
                </button>
              </div>

              <div className="p-5 sm:p-8 space-y-5">
                {/* Side-by-side: llms.txt + robots.txt */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {(
                    [
                      {
                        tab: "llmsTxt" as const,
                        meta: FIX_TABS[0],
                        subtitle: "AI Guide File · Highlights your key pages, products, and pricing",
                        code: result.fixes.llmsTxt,
                      },
                      {
                        tab: "robotsTxt" as const,
                        meta: FIX_TABS[1],
                        subtitle: "AI Access Rules · Welcomes ChatGPT, Perplexity, Claude & Gemini",
                        code: result.fixes.robotsTxt,
                      },
                    ] as const
                  ).map(({ tab, meta, subtitle, code }) => (
                    <div
                      key={tab}
                      className="rounded-2xl border border-slate-800 bg-[#0f172a] text-slate-100 overflow-hidden flex flex-col shadow-lg shadow-slate-900/10"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-3">
                        <div className="min-w-0">
                          <p className="font-mono text-sm font-bold text-slate-100">
                            {meta.downloadName}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
                        </div>
                        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void copyFix(tab, code)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 transition-colors duration-200 cursor-pointer"
                          >
                            {copiedTab === tab ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                                Copy
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadFix(tab, code)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-teal-600 to-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:from-teal-500 hover:to-cyan-500 transition-all duration-200 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            {meta.downloadLabel}
                          </button>
                        </div>
                      </div>

                      <div className="relative flex-1 bg-[#0f172a]">
                        <div
                          key={`${result.hostname}-${tab}`}
                          className={`p-4 pb-8 max-h-[340px] overflow-y-auto ${
                            wrapLines ? "overflow-x-hidden" : "overflow-x-auto"
                          }`}
                        >
                          <pre className="text-xs sm:text-[13px] font-mono leading-relaxed text-slate-100">
                            {code.split("\n").map((line, i) => (
                              <div key={i} className="flex items-start">
                                <span
                                  aria-hidden="true"
                                  className="select-none w-8 pr-3 text-right text-slate-500 tabular-nums shrink-0"
                                >
                                  {i + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                  {renderCodeLine(line, tab, wrapLines)}
                                </div>
                              </div>
                            ))}
                          </pre>
                        </div>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#0f172a] to-transparent"
                        />
                        {!wrapLines && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#0f172a] to-transparent"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Full-Width Business & FAQ Info Snippet */}
                <div className="rounded-2xl border border-slate-800 bg-[#0f172a] text-slate-100 overflow-hidden shadow-lg shadow-slate-900/10">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-bold text-slate-100">
                        {FIX_TABS[2].downloadName}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Business &amp; FAQ info for AI answers · Paste into your site header
                      </p>
                    </div>
                    <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void copyFix("jsonLd", result.fixes.jsonLd)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 transition-colors duration-200 cursor-pointer"
                      >
                        {copiedTab === "jsonLd" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadFix("jsonLd", result.fixes.jsonLd)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-teal-600 to-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:from-teal-500 hover:to-cyan-500 transition-all duration-200 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {FIX_TABS[2].downloadLabel}
                      </button>
                    </div>
                  </div>

                  <div className="relative bg-[#0f172a]">
                    <div
                      key={`${result.hostname}-jsonLd`}
                      className={`p-4 pb-8 max-h-[300px] overflow-y-auto ${
                        wrapLines ? "overflow-x-hidden" : "overflow-x-auto"
                      }`}
                    >
                      <pre className="text-xs sm:text-[13px] font-mono leading-relaxed text-slate-100">
                        {result.fixes.jsonLd.split("\n").map((line, i) => (
                          <div key={i} className="flex items-start">
                            <span
                              aria-hidden="true"
                              className="select-none w-8 pr-3 text-right text-slate-500 tabular-nums shrink-0"
                            >
                              {i + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              {renderCodeLine(line, "jsonLd", wrapLines)}
                            </div>
                          </div>
                        ))}
                      </pre>
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#0f172a] to-transparent"
                    />
                    {!wrapLines && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#0f172a] to-transparent"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Competitor Visibility Check */}
            <div
              id="citation-gap"
              className="surface-card rounded-3xl border border-teal-200/70 ring-1 ring-indigo-500/10 bg-gradient-to-br from-teal-50/70 via-white to-indigo-50/60 overflow-hidden scroll-mt-24"
            >
              <div className="border-b border-slate-200/80 px-5 sm:px-8 py-5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700">
                  <Swords className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  Competitor Visibility Check
                </div>
                <h3 className="mt-2 text-lg sm:text-xl font-bold tracking-tight text-[#111827]">
                  See when AI recommends a competitor instead of {result.hostname}
                </h3>
                <p className="text-sm text-[#4b5563] mt-0.5">
                  Enter a competitor to test real customer questions live and see who AI recommends.
                </p>
              </div>

              <div className="p-5 sm:p-8 space-y-5">
                <form
                  onSubmit={handleCitationGapSubmit}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                  <div className="md:col-span-4 space-y-1.5">
                    <label
                      htmlFor="competitor-domain-input"
                      className="block text-xs font-semibold text-[#111827]"
                    >
                      Competitor website
                    </label>
                    <input
                      id="competitor-domain-input"
                      type="text"
                      required
                      placeholder="e.g. ahrefs.com or semrush.com"
                      value={competitorInput}
                      onChange={(e) => setCompetitorInput(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#d1d5db] bg-white px-3.5 py-2.5 text-sm font-mono text-[#111827] placeholder:text-[#9ca3af] focus:outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 transition-colors duration-200"
                    />
                  </div>

                  <div className="md:col-span-5 space-y-1.5">
                    <label
                      htmlFor="custom-buyer-prompt"
                      className="block text-xs font-semibold text-[#111827]"
                    >
                      Customer question <span className="font-normal text-[#6b7280]">(optional)</span>
                    </label>
                    <input
                      id="custom-buyer-prompt"
                      type="text"
                      placeholder="Leave blank to test 3 common buying questions automatically"
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#d1d5db] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9ca3af] focus:outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 transition-colors duration-200"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <button
                      type="submit"
                      disabled={gapLoading || !competitorInput.trim()}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:from-teal-700 hover:to-cyan-700 shadow-md shadow-teal-600/20 disabled:opacity-60 transition-all duration-200 cursor-pointer"
                    >
                      {gapLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                          Checking AI answers…
                        </>
                      ) : (
                        <>
                          <Search className="h-4 w-4" aria-hidden="true" />
                          Compare Visibility
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {gapError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b] flex items-start gap-2.5"
                  >
                    <XCircle className="h-4 w-4 text-[#b91c1c] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{gapError}</span>
                  </div>
                )}

                {gapResult && (
                  <div className="space-y-4">
                    {/* Summary KPI strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
                        <p className="text-xs font-semibold text-[#4b5563]">You Recommended</p>
                        <p className="mt-1 text-2xl font-extrabold font-mono text-[#0f766e] tabular-nums">
                          {gapResult.summary.youCitedCount}/{gapResult.summary.totalPrompts}
                        </p>
                        <p className="text-xs text-[#6b7280] truncate">{gapResult.domain}</p>
                      </div>
                      <div className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
                        <p className="text-xs font-semibold text-[#4b5563]">Competitor Recommended</p>
                        <p className="mt-1 text-2xl font-extrabold font-mono text-[#111827] tabular-nums">
                          {gapResult.summary.competitorCitedCount}/{gapResult.summary.totalPrompts}
                        </p>
                        <p className="text-xs text-[#6b7280] truncate">{gapResult.competitor}</p>
                      </div>
                      <div className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-4">
                        <p className="text-xs font-semibold text-[#991b1b]">Missed Opportunities</p>
                        <p className="mt-1 text-2xl font-extrabold font-mono text-[#b91c1c] tabular-nums">
                          {gapResult.summary.lostCount}
                        </p>
                        <p className="text-xs text-[#991b1b]">Competitor recommended, you missing</p>
                      </div>
                    </div>

                    {/* Per-question live AI answers + sources */}
                    <div className="space-y-3">
                      {gapResult.results.map((item) => (
                        <article
                          key={item.prompt}
                          className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4 sm:p-5 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold text-[#111827]">
                              “{item.prompt}”
                            </h4>
                            {item.verdict === "lost" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef2f2] px-2.5 py-1 text-xs font-semibold text-[#b91c1c] border border-[#fecaca]">
                                <XCircle className="h-3.5 w-3.5 text-[#b91c1c]" aria-hidden="true" />
                                Missed · Competitor Recommended
                              </span>
                            ) : item.verdict === "won" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-2.5 py-1 text-xs font-semibold text-[#047857] border border-[#a7f3d0]">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                                Won · You Recommended
                              </span>
                            ) : item.verdict === "tied" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0f9ff] px-2.5 py-1 text-xs font-semibold text-[#0369a1] border border-[#bae6fd]">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#0369a1]" aria-hidden="true" />
                                Tied · Both Mentioned
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fffbeb] px-2.5 py-1 text-xs font-semibold text-[#b45309] border border-[#fde68a]">
                                <AlertTriangle className="h-3.5 w-3.5 text-[#b45309]" aria-hidden="true" />
                                Not Mentioned
                              </span>
                            )}
                          </div>

                          <p className="text-sm text-[#4b5563] leading-relaxed">{item.excerpt}</p>

                          {item.sources.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <span className="text-xs font-semibold text-[#6b7280]">Sources:</span>
                              {item.sources.map((src) => (
                                <a
                                  key={src.url}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-medium text-[#0f766e] hover:border-[#99f6e4] hover:bg-[#f0fdfa] transition-colors duration-200 max-w-[240px] truncate"
                                  title={src.url}
                                >
                                  <span className="truncate">{src.title}</span>
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                </a>
                              ))}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>

                    <p className="text-xs text-[#6b7280]">
                      Checked with {gapResult.engine} · Upgrade to Starter for weekly automated
                      tracking across ChatGPT, Perplexity, Claude &amp; Gemini.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Weekly AI Visibility Tracking Banner with Blurred Preview */}
            <div className="no-print rounded-3xl border border-teal-200/80 ring-1 ring-indigo-500/10 bg-gradient-to-br from-teal-50/70 via-white to-indigo-50/60 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-sm">
              <div className="lg:col-span-7 space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  Weekly AI Visibility Tracking
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
                  Know the moment ChatGPT or Perplexity recommends a rival instead of{" "}
                  {result.hostname}
                </h3>
                <p className="text-sm sm:text-[15px] text-[#4b5563] leading-relaxed">
                  Automatically test real customer questions every week across ChatGPT, Claude,
                  Gemini, and Perplexity. Spot drops early and export clean PDF reports.
                </p>
                <div className="pt-1">
                  <a
                    href="#pricing"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-teal-700 hover:to-cyan-700 shadow-md shadow-teal-600/20 transition-all duration-200"
                  >
                    See Plans
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Blurred sample preview of paid weekly prompt tracking */}
              <div className="lg:col-span-5 relative rounded-2xl border border-slate-200/90 bg-white/90 p-4 overflow-hidden shadow-sm">
                <div className="flex items-center justify-between text-xs text-[#4b5563] mb-3">
                  <span className="font-semibold text-[#111827]">Weekly Visibility Tracker</span>
                  <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700">
                    Sample Weekly Report
                  </span>
                </div>

                <div className="space-y-2.5 select-none blur-[2.5px]" aria-hidden="true">
                  {[
                    {
                      prompt: `"Best alternative to ${result.hostname}?"`,
                      chip: "Competitor recommended",
                      tone: "bg-rose-50 text-rose-700 border border-rose-200",
                    },
                    {
                      prompt: `"Top tools for teams evaluating ${result.hostname}"`,
                      chip: "Not mentioned",
                      tone: "bg-amber-50 text-amber-800 border border-amber-200",
                    },
                    {
                      prompt: `"Compare pricing & features for ${result.hostname}"`,
                      chip: "Competitor recommended",
                      tone: "bg-rose-50 text-rose-700 border border-rose-200",
                    },
                  ].map((item) => (
                    <div
                      key={item.prompt}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs text-[#374151] truncate">{item.prompt}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0 ${item.tone}`}>
                        {item.chip}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white via-white/90 to-transparent flex items-end justify-center pb-2.5">
                  <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    Included in Starter &amp; Agency
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Pricing Section */}
        <section
          id="pricing"
          className="no-print border-y border-slate-200/80 bg-slate-50/80 py-16 sm:py-24 px-4 sm:px-6"
        >
          <div className="mx-auto max-w-[1120px]">
            <div className="max-w-[640px] mx-auto text-center">
              <p className="text-[13px] font-semibold text-[#0f766e] tracking-wide mb-2.5">
                Simple Pricing
              </p>
              <h2 className="text-[1.75rem] sm:text-[2.5rem] font-bold tracking-[-0.025em] text-[#111827] leading-[1.15] [text-wrap:balance]">
                Start free. Upgrade when you want weekly tracking.
              </h2>
              <p className="mt-3.5 text-base sm:text-[1.0625rem] text-[#4b5563]">
                Run unlimited instant checks for free, or automate weekly visibility tracking
                across every major AI assistant.
              </p>

              {/* Monthly / Annual Billing Switch */}
              <div
                role="group"
                aria-label="Billing period"
                className="mt-7 inline-flex items-center gap-1 rounded-full border border-[#d1d5db] bg-white p-1.5 text-sm font-semibold"
              >
                <button
                  type="button"
                  aria-pressed={!annualBilling}
                  onClick={() => setAnnualBilling(false)}
                  className={`inline-flex min-h-[44px] items-center rounded-full px-5 py-2 transition-colors duration-200 cursor-pointer ${
                    !annualBilling
                      ? "bg-[#111827] text-white"
                      : "text-[#4b5563] hover:text-[#111827]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  aria-pressed={annualBilling}
                  onClick={() => setAnnualBilling(true)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 transition-colors duration-200 cursor-pointer ${
                    annualBilling
                      ? "bg-[#111827] text-white"
                      : "text-[#4b5563] hover:text-[#111827]"
                  }`}
                >
                  <span>Annual</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      annualBilling
                        ? "bg-[#5eead4]/20 text-[#5eead4]"
                        : "bg-[#f0fdfa] text-[#0f766e]"
                    }`}
                  >
                    Save 20%
                  </span>
                </button>
              </div>
            </div>

            {/* Equalized 3-column Pricing Grid */}
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {[
                {
                  id: "free",
                  name: "Free",
                  price: 0,
                  monthlyRef: null as number | null,
                  cadence: "/forever",
                  billingSubtext: "No credit card required",
                  desc: "Instant AI visibility checks for any website.",
                  featured: false,
                  features: [
                    "Unlimited instant website checks",
                    "AI assistant access check (ChatGPT, Claude, Perplexity, Gemini)",
                    "Downloadable llms.txt, robots.txt & business info fixes",
                  ],
                  cta: "Check Your Site Free",
                },
                {
                  id: "starter",
                  name: "Starter",
                  price: starterPrice,
                  monthlyRef: 29,
                  cadence: "/mo",
                  billingSubtext: annualBilling
                    ? "Billed annually ($276/yr) · Cancel anytime"
                    : "Billed monthly · Cancel anytime",
                  desc: "For founders & marketing teams growing their AI search share.",
                  featured: true,
                  features: [
                    "Track 1 website + 2 competitors",
                    "15 customer questions tested every week",
                    "Covers ChatGPT, Claude, Gemini & Perplexity",
                    "Missed recommendation alerts & custom fix files",
                  ],
                  cta: "Start 7-Day Free Trial",
                },
                {
                  id: "agency",
                  name: "Agency",
                  price: agencyPrice,
                  monthlyRef: 79,
                  cadence: "/mo",
                  billingSubtext: annualBilling
                    ? "Billed annually ($756/yr) · Cancel anytime"
                    : "Billed monthly · Cancel anytime",
                  desc: "For agencies running AI visibility audits and client retainers.",
                  featured: false,
                  features: [
                    "Track 5 client websites + unlimited competitors",
                    "75 customer questions tested every week",
                    "White-label PDF reports with your agency logo/name",
                    "Instant Slack & email visibility alerts",
                  ],
                  cta: "Start Agency Plan",
                },
              ].map((tier) => (
                <div
                  key={tier.name}
                  className={`relative rounded-3xl bg-white p-7 sm:p-8 flex flex-col overflow-hidden transition-all duration-200 ${
                    tier.featured
                      ? "border border-teal-200/80 ring-1 ring-teal-500/25 shadow-xl shadow-teal-900/[0.06]"
                      : "border border-[#e5e7eb] hover:shadow-[0_12px_36px_rgba(17,24,39,0.06)]"
                  }`}
                >
                  {tier.featured && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-teal-500 via-sky-500 to-indigo-500"
                    />
                  )}
                  {/* Equalized header */}
                  <div className="md:min-h-[84px]">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#111827]">{tier.name}</h3>
                      {tier.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-teal-50 to-indigo-50 border border-teal-200/80 px-2.5 py-1 text-xs font-semibold text-teal-800">
                          Most Popular
                        </span>
                      )}
                    </div>
                    <p className="mt-2.5 text-[15px] text-[#4b5563] leading-relaxed">
                      {tier.desc}
                    </p>
                  </div>

                  {/* Equalized price block */}
                  <div className="mt-5 pb-6 border-b border-[#e5e7eb] md:min-h-[84px] flex flex-col justify-end">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[2.5rem] font-extrabold tracking-[-0.03em] text-[#111827] leading-none tabular-nums">
                        {tier.price === 0 ? "$0" : <AnimatedPrice value={tier.price} />}
                      </span>
                      <span className="text-[15px] text-[#6b7280]">{tier.cadence}</span>
                      {annualBilling && tier.monthlyRef !== null && (
                        <span className="text-base text-[#9ca3af] line-through tabular-nums">
                          ${tier.monthlyRef}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-[13px] text-[#6b7280]">{tier.billingSubtext}</p>
                  </div>

                  {/* Feature list */}
                  <ul className="mt-6 flex-1 space-y-3 text-[15px] text-[#4b5563]">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check
                          className="h-4 w-4 text-[#0f766e] shrink-0 mt-1"
                          aria-hidden="true"
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Pinned bottom CTA */}
                  {tier.id === "free" ? (
                    <button
                      type="button"
                      onClick={focusScannerInput}
                      className="mt-8 inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#d1d5db] bg-white px-5 py-3 text-[15px] font-semibold text-[#111827] hover:bg-[#f8fafc] hover:border-[#9ca3af] transition-colors duration-200 cursor-pointer"
                    >
                      {tier.cta}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openTrialModal(tier.id === "agency" ? "agency" : "starter")}
                      className={`mt-8 inline-flex min-h-[44px] w-full items-center justify-center rounded-full px-5 py-3 text-[15px] font-semibold transition-all duration-200 cursor-pointer ${
                        tier.featured
                          ? "bg-gradient-to-r from-teal-600 to-cyan-600 text-white hover:from-teal-700 hover:to-cyan-700 shadow-md shadow-teal-600/20"
                          : "bg-[#111827] text-white hover:bg-[#1f2937]"
                      }`}
                    >
                      {tier.cta}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Visible 5-Question FAQ Section (mirrors FAQPage JSON-LD in layout.tsx) */}
        <section id="faq" className="no-print bg-white py-16 sm:py-24 px-4 sm:px-6">
          <div className="mx-auto max-w-[820px]">
            <div className="text-center max-w-[600px] mx-auto">
              <p className="text-[13px] font-semibold text-[#0f766e] tracking-wide mb-2.5">
                FAQ
              </p>
              <h2 className="text-[1.75rem] sm:text-[2.25rem] font-bold tracking-[-0.025em] text-[#111827] leading-[1.15] [text-wrap:balance]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-10 space-y-3">
              {AEO_FAQ_ITEMS.map((item, idx) => (
                <details
                  key={item.question}
                  open={idx === 0}
                  className="group rounded-2xl border border-[#e5e7eb] bg-white overflow-hidden transition-all duration-200 hover:border-[#d1d5db] open:border-teal-300 open:shadow-sm"
                >
                  <summary className="list-none [&::-webkit-details-marker]:hidden flex min-h-[56px] w-full items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left text-[15px] sm:text-base font-semibold text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200 cursor-pointer">
                    <span>{item.question}</span>
                    <ChevronDown
                      className="h-4 w-4 text-[#0f766e] shrink-0 transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="border-t border-[#e5e7eb] bg-[#fcfcfd] px-5 sm:px-6 py-4 text-[15px] text-[#4b5563] leading-relaxed">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Sticky Bottom Fix Pack CTA Bar */}
      {showStickyBar && result && (
        <div
          role="region"
          aria-label="Fix Pack quick access"
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#e5e7eb] bg-white/95 backdrop-blur-md shadow-[0_-12px_36px_rgba(17,24,39,0.08)]"
        >
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <DomainFavicon hostname={result.hostname} />
              <span className="font-mono text-xs sm:text-sm text-[#111827] font-semibold truncate">
                {result.hostname}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#f0fdfa] border border-[#99f6e4] px-3 py-0.5 text-xs font-semibold text-[#0f766e] tabular-nums shrink-0">
                {result.overallScore} → up to {projectedScore} with fixes
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href="#fix-pack"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#0f766e] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#115e59] transition-colors duration-200"
              >
                View Fixes
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => setStickyDismissed(true)}
                aria-label="Dismiss Fix Pack bar"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#e5e7eb] text-[#4b5563] hover:text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="no-print border-t border-[#e5e7eb] bg-white py-10 px-4 sm:px-6">
        <div className="mx-auto max-w-[1120px] flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#6b7280]">
          <span>AEO Radar · See and grow how AI recommends your business.</span>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link
              href="/methodology"
              className="inline-flex min-h-[44px] items-center text-[#0f766e] font-medium hover:text-[#115e59] transition-colors duration-200"
            >
              How Scoring Works
            </Link>
            <a
              href="#pricing"
              className="inline-flex min-h-[44px] items-center hover:text-[#111827] transition-colors duration-200"
            >
              Pricing
            </a>
            <a
              href="#faq"
              className="inline-flex min-h-[44px] items-center hover:text-[#111827] transition-colors duration-200"
            >
              FAQ
            </a>
            <span className="font-mono text-xs text-[#6b7280]">Press ⌘K to check a site</span>
          </div>
        </div>
      </footer>

      {/* Native <dialog> Weekly Tracking & Trial Signup Modal */}
      <dialog
        ref={trialDialogRef}
        aria-labelledby={modalTitleId}
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto w-[min(460px,calc(100vw-2rem))] rounded-3xl border border-[#e5e7eb] bg-white p-0 text-[#111827] shadow-[0_24px_64px_rgba(17,24,39,0.16)]"
      >
        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0f766e]">
                {selectedPlan === "agency" ? "Agency Plan" : "Starter · 7-Day Free Trial"}
              </p>
              <h2 id={modalTitleId} className="mt-1 text-xl font-bold text-[#111827] tracking-tight [text-wrap:balance]">
                Start Weekly AI Visibility Tracking
              </h2>
            </div>
            <form method="dialog">
              <button
                type="submit"
                aria-label="Close modal"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#e5e7eb] text-[#4b5563] hover:text-[#111827] hover:bg-[#f8fafc] transition-colors duration-200 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          {leadSuccess ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#a7f3d0] bg-[#ecfdf5] p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm text-[#065f46] leading-relaxed">{leadSuccess}</div>
              </div>
              <form method="dialog">
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-full bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115e59] transition-colors duration-200 cursor-pointer"
                >
                  Done
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleLeadSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-1.5 rounded-full border border-[#e5e7eb] bg-[#f8fafc] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSelectedPlan("starter")}
                  className={`min-h-[44px] rounded-full py-2 transition-colors duration-200 cursor-pointer tabular-nums ${
                    selectedPlan === "starter"
                      ? "bg-[#111827] text-white"
                      : "text-[#4b5563] hover:text-[#111827]"
                  }`}
                >
                  Starter (${starterPrice}/mo)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlan("agency")}
                  className={`min-h-[44px] rounded-full py-2 transition-colors duration-200 cursor-pointer tabular-nums ${
                    selectedPlan === "agency"
                      ? "bg-[#111827] text-white"
                      : "text-[#4b5563] hover:text-[#111827]"
                  }`}
                >
                  Agency (${agencyPrice}/mo)
                </button>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={modalEmailId}
                  className="block text-xs font-semibold text-[#111827]"
                >
                  Work email
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#0f766e]"
                    aria-hidden="true"
                  />
                  <input
                    id={modalEmailId}
                    type="email"
                    required
                    autoFocus
                    placeholder="you@company.com"
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#d1d5db] bg-white pl-10 pr-4 py-2.5 text-sm text-[#111827] placeholder:text-[#9ca3af] focus:outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 transition-colors duration-200"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={modalDomainId}
                  className="block text-xs font-semibold text-[#111827]"
                >
                  Website to track
                </label>
                <input
                  id={modalDomainId}
                  type="text"
                  placeholder="yourcompany.com"
                  value={leadDomain}
                  onChange={(e) => setLeadDomain(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#d1d5db] bg-white px-3.5 py-2.5 text-sm font-mono text-[#111827] placeholder:text-[#9ca3af] focus:outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 transition-colors duration-200"
                />
              </div>

              {leadError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs text-[#991b1b] flex items-center gap-2"
                >
                  <XCircle className="h-4 w-4 text-[#b91c1c] shrink-0" aria-hidden="true" />
                  <span>{leadError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={leadSubmitting}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0f766e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#115e59] disabled:opacity-60 transition-colors duration-200 cursor-pointer"
              >
                {leadSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  <>
                    {selectedPlan === "agency" ? "Continue to Agency Plan" : "Start 7-Day Free Trial"}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>

              <p className="text-center text-xs text-[#6b7280]">
                {annualBilling ? "Annual billing (Save 20%)" : "Monthly billing"} · Cancel anytime
              </p>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
