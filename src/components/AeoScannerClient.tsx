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
  Terminal,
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
} from "lucide-react";
import type { AeoScanResult, AuditCheck, CheckStatus, CrawlerRule } from "@/lib/aeo-scanner";
import type { CitationGapResponse } from "@/app/api/citation-gap/route";
import { AEO_FAQ_ITEMS } from "@/lib/faq-data";

const SAMPLE_DOMAINS = ["stripe.com", "vercel.com", "anthropic.com", "linear.app"];

const AUDITED_ENGINES = [
  { name: "ChatGPT Search", bot: "OAI-SearchBot" },
  { name: "Perplexity", bot: "PerplexityBot" },
  { name: "Claude", bot: "ClaudeBot" },
  { name: "Gemini", bot: "Google-Extended" },
  { name: "Apple Intelligence", bot: "Applebot-Extended" },
];

const PROBE_STEPS = [
  "Fetching robots.txt & AI crawler rules",
  "Checking /llms.txt & /sitemap.xml",
  "Parsing raw HTML (JavaScript disabled)",
  "Estimating token budget & JSON-LD entities",
];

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
    label: "JSON-LD Schema",
    downloadName: "aeo-schema.json",
    downloadLabel: "Download .json",
    mime: "application/ld+json",
  },
];

function scoreToGrade(score: number): AeoScanResult["grade"] {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "F";
}

function getScoreVerdict(score: number): { label: string; tone: string } {
  if (score >= 85) return { label: "Citation Ready", tone: "text-teal-300" };
  if (score >= 70) return { label: "Strong Foundation", tone: "text-teal-300" };
  if (score >= 50) return { label: "Partial Visibility", tone: "text-amber-300" };
  return { label: "Critical Gaps Detected", tone: "text-rose-300" };
}

function getLayerVerdict(pct: number): { label: string; tone: string; pillBg: string } {
  if (pct === 100) {
    return {
      label: "Perfect",
      tone: "text-teal-200",
      pillBg: "bg-teal-500/15 ring-1 ring-teal-400/35",
    };
  }
  if (pct >= 75) {
    return {
      label: "Strong",
      tone: "text-teal-200",
      pillBg: "bg-teal-500/12 ring-1 ring-teal-400/30",
    };
  }
  if (pct >= 50) {
    return {
      label: "Fair",
      tone: "text-amber-200",
      pillBg: "bg-amber-500/15 ring-1 ring-amber-400/35",
    };
  }
  return {
    label: "Weak",
    tone: "text-rose-200",
    pillBg: "bg-rose-500/15 ring-1 ring-rose-400/35",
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
      <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-white/10 text-teal-300 shrink-0">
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
      className="h-[18px] w-[18px] rounded-sm shrink-0 bg-white/10 object-contain"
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
    clamped >= 80
      ? "#2dd4bf"
      : clamped >= 60
        ? "#fbbf24"
        : "#fb7185";

  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);

  return (
    <div
      role="img"
      aria-label={`AEO score ${clamped} out of 100, Grade ${grade}`}
      className="relative h-40 w-40 shrink-0 flex items-center justify-center"
    >
      <svg className="h-full w-full" viewBox="0 0 144 144" aria-hidden="true">
        <g stroke="rgba(255,255,255,0.14)" strokeWidth="1.2">
          {ticks.map((deg) => (
            <line
              key={deg}
              x1="72"
              y1="5"
              x2="72"
              y2={deg % 45 === 0 ? "11" : "8"}
              transform={`rotate(${deg} 72 72)`}
            />
          ))}
        </g>

        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="8"
        />

        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 72 72)"
          className="score-dial-arc"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center" aria-hidden="true">
        <span className="text-4xl font-bold tracking-tight text-white tabular-nums leading-none">
          {clamped}
        </span>
        <span className="mt-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-mono font-medium text-slate-200">
          Grade {grade}
        </span>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: CheckStatus }) {
  if (status === "pass") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-teal-500/12 px-2.5 py-1 text-xs font-mono font-medium text-teal-200 ring-1 ring-teal-400/30 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
        PASS
      </span>
    );
  }
  if (status === "warn") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/12 px-2.5 py-1 text-xs font-mono font-medium text-amber-200 ring-1 ring-amber-400/30 whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
        PARTIAL
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-500/12 px-2.5 py-1 text-xs font-mono font-medium text-rose-200 ring-1 ring-rose-400/35 whitespace-nowrap">
      <XCircle className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
      MISSING
    </span>
  );
}

function CrawlerBadge({ status }: { status: CrawlerRule["status"] }) {
  switch (status) {
    case "allowed":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-teal-500/12 px-2.5 py-1 text-xs font-mono font-medium text-teal-200 ring-1 ring-teal-400/30 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
          Explicit Allow
        </span>
      );
    case "default-allowed":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-sky-500/12 px-2.5 py-1 text-xs font-mono font-medium text-sky-200 ring-1 ring-sky-400/30 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
          Default Allow
        </span>
      );
    case "blocked":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-500/12 px-2.5 py-1 text-xs font-mono font-medium text-rose-200 ring-1 ring-rose-400/35 whitespace-nowrap">
          <XCircle className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
          Blocked
        </span>
      );
    case "default-blocked":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-500/12 px-2.5 py-1 text-xs font-mono font-medium text-rose-200 ring-1 ring-rose-400/35 whitespace-nowrap">
          <XCircle className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
          Wildcard Blocked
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
          <span className="text-teal-300 font-medium">{line.slice(0, idx + 1)}</span>
          <span className="text-slate-100">{line.slice(idx + 1)}</span>
        </span>
      );
    }
  }

  if (tab === "llmsTxt") {
    if (trimmed.startsWith("#")) {
      return <span className={`${wrapClass} text-teal-300 font-semibold`}>{line}</span>;
    }
    if (trimmed.startsWith(">")) {
      return <span className={`${wrapClass} text-slate-200`}>{line}</span>;
    }
    if (trimmed.startsWith("- ")) {
      const linkMatch = /^(- \[[^\]]+\]\([^)]+\))(.*)$/.exec(line);
      if (linkMatch) {
        return (
          <span className={wrapClass}>
            <span className="text-sky-300">{linkMatch[1]}</span>
            <span className="text-slate-300">{linkMatch[2]}</span>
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
          <span className="text-teal-300">{keyMatch[1]}</span>
          <span className="text-slate-400">{keyMatch[2]}</span>
          <span className="text-amber-200">{keyMatch[3]}</span>
        </span>
      );
    }
  }

  return <span className={`${wrapClass} text-slate-100`}>{line}</span>;
}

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

  // Pillar 2: Live Competitor Citation Gap Analyzer state
  const [competitorInput, setCompetitorInput] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [gapLoading, setGapLoading] = useState(false);
  const [gapError, setGapError] = useState<string | null>(null);
  const [gapResult, setGapResult] = useState<CitationGapResponse | null>(null);

  // White-label client PDF report state
  const [showPdfOptions, setShowPdfOptions] = useState(false);
  const [agencyBrandName, setAgencyBrandName] = useState("");

  // Sticky bottom bar state (P1-2)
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

  // Global Cmd+K / Ctrl+K shortcut (documented in footer per P1-6)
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

  // Track scroll position for sticky Fix Pack CTA bar (P1-2)
  useEffect(() => {
    if (!result) return;

    const scorecardEl = scorecardRef.current;
    const fixPackEl = fixPackRef.current;

    const scorecardObserver = new IntersectionObserver(
      ([entry]) => {
        // Trigger when scorecard has exited above the viewport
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
    setLiveAnnouncement(`Scanning ${targetUrl} for AI search readiness.`);

    const stepInterval = setInterval(() => {
      setProbeStep((prev) => (prev < PROBE_STEPS.length - 1 ? prev + 1 : prev));
    }, 650);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl, fresh }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Scan failed.");
      }
      const scanData = data as AeoScanResult;
      const hasIssues = scanData.checks.some((c) => c.status !== "pass");
      setResult(scanData);
      // P1-3: Default filter to Needs Fix when issues exist
      setFilter(hasIssues ? "issues" : "all");
      setShowPassedInline(false);
      setLayerFilter("all");
      if (syncHistory && typeof window !== "undefined") {
        const nextUrl = `${window.location.pathname}?url=${encodeURIComponent(scanData.hostname)}`;
        window.history.replaceState(null, "", nextUrl);
      }
      setLiveAnnouncement(
        `Scan complete for ${scanData.hostname}. Overall AEO score is ${scanData.overallScore} out of 100.`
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
      const message = err instanceof Error ? err.message : "Scan failed.";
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
        throw new Error(data.error || "Citation gap check failed.");
      }
      setGapResult(data as CitationGapResponse);
      track("citation_gap_completed", {
        domain: result.hostname,
        competitor: data.competitor,
        lostCount: data.summary?.lostCount ?? 0,
      });
    } catch (err) {
      setGapError(err instanceof Error ? err.message : "Citation gap check failed.");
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
      announceErrorDelayed(
        "Target Domain: Enter a valid public domain such as stripe.com or https://example.com."
      );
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
      // Fallback: jump to Fix Pack
      fixPackRef.current?.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
    }
  }

  // P1-4: Map each failed/partial check to metadata (pure, no ref access during render)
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
      return { label: "Download JSON-LD", kind: "download" };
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

  // P1-1: Projected score calculated directly from actual failed/partial checks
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
    <div className="flex-1 flex flex-col">
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      {/* Architectural Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-white/[0.09] bg-[#06080d]/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="#scanner"
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg transition-opacity duration-200 hover:opacity-90"
            >
              <div className="h-8 w-8 rounded-lg bg-teal-400/12 ring-1 ring-teal-400/35 flex items-center justify-center text-teal-300 shrink-0">
                <Radar className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-base font-semibold tracking-tight text-white whitespace-nowrap">
                AEO Radar
              </span>
            </a>

            <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-mono text-slate-300">
              <span className="h-2 w-2 rounded-full bg-teal-400" aria-hidden="true" />
              Live Probe Ready
            </span>
          </div>

          <nav aria-label="Primary" className="flex items-center gap-2 sm:gap-5 text-sm font-medium text-slate-300 shrink-0">
            <a href="#scanner" className="hidden sm:inline-flex min-h-[44px] items-center px-1.5 rounded-md hover:text-white transition-colors duration-200">
              Scanner
            </a>
            {result && (
              <a href="#fix-pack" className="hidden md:inline-flex min-h-[44px] items-center px-1.5 rounded-md hover:text-white transition-colors duration-200">
                Fix Pack
              </a>
            )}
            <Link href="/methodology" className="hidden md:inline-flex min-h-[44px] items-center px-1.5 rounded-md hover:text-white transition-colors duration-200">
              Methodology
            </Link>
            <a href="#pricing" className="hidden sm:inline-flex min-h-[44px] items-center px-1.5 rounded-md hover:text-white transition-colors duration-200">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => openTrialModal("starter")}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-white px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-slate-200 transition-colors duration-200 shadow-sm whitespace-nowrap cursor-pointer"
            >
              Start Monitoring
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        </div>
      </header>

      <main className={`flex-1 ${showStickyBar ? "pb-24" : ""}`}>
        {checkoutBanner && (
          <div
            role="status"
            className={`border-b px-4 sm:px-6 py-3 ${
              checkoutBanner === "success"
                ? "border-teal-400/35 bg-teal-500/12 text-teal-100"
                : "border-amber-400/35 bg-amber-500/12 text-amber-100"
            }`}
          >
            <div className="mx-auto max-w-6xl flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2">
                {checkoutBanner === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-teal-300 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {checkoutBanner === "success"
                    ? "Subscription active! Welcome to AEO Radar — check your inbox for your receipt and monitoring setup."
                    : "Checkout was canceled — no charge was made. You can restart anytime below."}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutBanner(null)}
                aria-label="Dismiss checkout notice"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-white/10 transition-colors duration-200 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        {/* Hero + Command Bar (P2-2: consistent 64px vertical scale) */}
        <section
          id="scanner"
          ref={scannerRef}
          className="no-print relative overflow-hidden border-b border-white/[0.08] bg-instrument-grid"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[400px] bg-[radial-gradient(55%_55%_at_50%_0%,rgba(45,212,191,0.14),transparent)]" />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-14 -translate-x-1/2 h-[520px] w-[520px] rounded-full border border-white/[0.04] opacity-70"
          >
            <div className="absolute inset-16 rounded-full border border-white/[0.04]" />
            <div className="absolute inset-32 rounded-full border border-teal-400/[0.07]" />
          </div>

          <div className="relative mx-auto max-w-5xl px-4 sm:px-6 py-14 sm:py-16">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-[#0d111a]/90 px-3.5 py-1.5 text-xs font-mono font-medium text-teal-200 mb-5 shadow-sm">
                <Terminal className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                Answer Engine Optimization · Live Technical Audit
              </div>

              <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.1]">
                See what AI search sees{" "}
                <span className="text-teal-300">
                  before it cites your rival.
                </span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
                Audit your live{" "}
                <code className="rounded bg-white/[0.08] px-1.5 py-0.5 text-slate-100 font-mono text-sm">
                  robots.txt
                </code>{" "}
                crawler rules,{" "}
                <code className="rounded bg-white/[0.08] px-1.5 py-0.5 text-slate-100 font-mono text-sm">
                  /llms.txt
                </code>{" "}
                index, no-JS HTML readability, token budget, and JSON-LD schema in one instant pass.
              </p>
            </div>

            {/* Precision Command Bar (P1-6: empty default, placeholder only, no ⌘K inside input) */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-8 mx-auto max-w-2xl"
            >
              <div className="flex items-baseline justify-between mb-2 gap-2">
                <label
                  htmlFor={inputId}
                  className="text-xs font-mono font-medium uppercase tracking-wider text-slate-200"
                >
                  Target Domain
                </label>
                <span id={hintId} className="text-[13px] text-slate-300">
                  Enter any public website to inspect
                </span>
              </div>

              <div className="surface-elevated rounded-2xl p-2">
                <div className="flex flex-col sm:flex-row gap-2 items-stretch">
                  <div className="relative flex-1 min-w-0">
                    <div className="pointer-events-none absolute left-3.5 top-3.5 flex items-center text-slate-300">
                      <Globe className="h-4 w-4 text-teal-300" aria-hidden="true" />
                    </div>
                    <input
                      ref={inputRef}
                      id={inputId}
                      name="url"
                      type="text"
                      inputMode="url"
                      required
                      pattern="(https?:\/\/)?[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([/?#].*)?"
                      placeholder="e.g. stripe.com or https://yoursite.com"
                      value={urlInput}
                      onChange={(e) => handleChange(e.target.value)}
                      onBlur={handleBlur}
                      aria-invalid={inputInvalid ? "true" : "false"}
                      aria-describedby={inputInvalid ? `${hintId} ${errorId}` : hintId}
                      className={`aeo-input w-full rounded-xl border border-white/15 bg-[#06080d] pl-10 pr-4 py-3 text-sm sm:text-base font-mono text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/25 transition-colors ${
                        inputInvalid ? "user-invalid-fallback" : ""
                      }`}
                    />

                    <div
                      id={errorId}
                      className="error-msg items-center gap-1.5 px-1 pt-2 pb-1 text-[13px] font-medium text-rose-300"
                    >
                      <XCircle className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
                      <span>
                        Enter a valid public domain such as stripe.com or https://example.com.
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-teal-300 disabled:opacity-60 transition-colors duration-200 cursor-pointer shrink-0 shadow-[0_1px_0_rgba(255,255,255,0.4)_inset]"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        Probing…
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4" aria-hidden="true" />
                        Run Audit
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* One-click Demo Chips + Speed Note */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-200 font-medium">Try live:</span>
                  {SAMPLE_DOMAINS.map((domain) => (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => {
                        setUrlInput(domain);
                        setInputInvalid(false);
                        void executeScan(domain);
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-white/15 bg-[#0d111a] px-3.5 py-2 font-mono text-xs text-slate-100 hover:border-teal-400/60 hover:text-teal-200 transition-colors duration-200 cursor-pointer"
                    >
                      {domain}
                    </button>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                  No login · ~4s live check
                </span>
              </div>
            </form>

            {/* AI Engine Coverage Strip */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
              {AUDITED_ENGINES.map((engine) => (
                <span
                  key={engine.bot}
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#0d111a]/85 px-3 py-1 text-xs text-slate-200"
                >
                  <span className="font-medium text-white">{engine.name}</span>
                  <span className="font-mono text-slate-300">{engine.bot}</span>
                </span>
              ))}
            </div>

            {/* Stepped Live Probe Indicator */}
            {loading && (
              <div className="mt-8 mx-auto max-w-2xl surface-card rounded-2xl border-teal-400/35 p-5">
                <div className="flex items-center justify-between text-xs font-mono font-medium text-teal-300 mb-4">
                  <span className="inline-flex items-center gap-2">
                    <Radar className="h-4 w-4 radar-sweep" aria-hidden="true" />
                    PROBING {urlInput.toUpperCase()}
                  </span>
                  <span className="tabular-nums text-slate-200">
                    STEP {probeStep + 1} / {PROBE_STEPS.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {PROBE_STEPS.map((step, i) => (
                    <div
                      key={step}
                      className={`flex items-center gap-3 text-sm transition-opacity duration-200 ${
                        i <= probeStep ? "opacity-100 text-slate-100" : "opacity-75 text-slate-300"
                      }`}
                    >
                      {i < probeStep ? (
                        <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
                      ) : i === probeStep ? (
                        <Loader2 className="h-4 w-4 text-teal-300 animate-spin motion-reduce:animate-none shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-slate-400 shrink-0" aria-hidden="true" />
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
                className="mt-6 mx-auto max-w-2xl rounded-2xl border border-rose-400/40 bg-rose-950/35 p-4 text-sm text-rose-100 flex items-start gap-3"
              >
                <XCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-white">Scan could not be completed</p>
                  <p className="mt-0.5 text-rose-200">{apiError}</p>
                </div>
              </div>
            )}

            {/* Pre-scan Diagnostic Console Preview */}
            {!result && !loading && (
              <div className="mt-10 surface-card rounded-2xl overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] px-5 py-3 bg-[#090c13]">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    </div>
                    <span className="text-[13px] font-mono text-slate-200">
                      sample-diagnostic · <strong className="text-white">stripe.com</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUrlInput("stripe.com");
                      void executeScan("stripe.com");
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-teal-400/35 bg-teal-400/10 px-3.5 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-400/20 transition-colors duration-200 cursor-pointer"
                  >
                    Run live scan on stripe.com
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
                  <div className="md:col-span-4 p-6 flex flex-col sm:flex-row items-center gap-5">
                    <ScoreDial score={67} grade="C" />
                    <div className="space-y-3 flex-1 w-full min-w-0">
                      <div>
                        <div className="flex items-center justify-between text-[13px] mb-1">
                          <span className="text-slate-200 font-medium">Discovery</span>
                          <span className="font-mono text-white tabular-nums">24/45</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full w-[53%] rounded-full bg-amber-400" />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-[13px] mb-1">
                          <span className="text-slate-200 font-medium">Parsability</span>
                          <span className="font-mono text-white tabular-nums">36/40</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full w-[90%] rounded-full bg-teal-400" />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-[13px] mb-1">
                          <span className="text-slate-200 font-medium">Capability</span>
                          <span className="font-mono text-white tabular-nums">7/15</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full w-[47%] rounded-full bg-rose-400" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-4 p-6 space-y-3">
                    <p className="text-xs font-mono font-medium uppercase tracking-wider text-slate-300">
                      AI Crawler Handshake
                    </p>
                    <div className="space-y-2.5">
                      {[
                        { bot: "PerplexityBot", ok: true },
                        { bot: "OAI-SearchBot", ok: true },
                        { bot: "GPTBot", ok: true },
                        { bot: "ClaudeBot", ok: false },
                      ].map((row) => (
                        <div
                          key={row.bot}
                          className="flex items-center justify-between text-[13px] border-b border-white/[0.06] pb-2 last:border-0 last:pb-0"
                        >
                          <span className="font-mono text-slate-100">{row.bot}</span>
                          {row.ok ? (
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-teal-300">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              ALLOW
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-rose-300">
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              MISSING RULE
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-4 p-6 bg-[#090c13]">
                    <p className="text-xs font-mono font-medium uppercase tracking-wider text-slate-300 mb-3">
                      Auto-Generated Fix Pack
                    </p>
                    <pre className="text-xs font-mono leading-relaxed text-slate-200 whitespace-pre-wrap break-words">
                      <span className="text-teal-300 font-semibold"># /llms.txt (Ready to deploy)</span>
                      {"\n"}
                      <span className="text-slate-200">&gt; Financial infrastructure for the internet.</span>
                      {"\n\n"}
                      <span className="text-teal-300 font-semibold">## Key Pages</span>
                      {"\n"}
                      <span className="text-sky-300">- [Payments](/payments)</span>
                      {"\n"}
                      <span className="text-sky-300">- [Billing](/billing)</span>
                      {"\n"}
                      <span className="text-sky-300">- [Docs](/docs)</span>
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Live Diagnostic Workbench (P2-2: consistent 64px vertical spacing) */}
        {result && (
          <section
            ref={resultsRef}
            className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 space-y-10"
          >
            {/* Print-only White-Label Agency Cover Header */}
            <div className="hidden print-only border-b border-slate-300 pb-4 mb-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-600">
                    Prepared by {agencyBrandName.trim() || "AEO Radar"}
                  </p>
                  <h1 className="text-2xl font-bold text-slate-900 mt-1">
                    AI Search Readiness Audit — {result.hostname}
                  </h1>
                </div>
                <p className="text-xs font-mono text-slate-600">
                  {new Date(result.scannedAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>

            {/* Executive Summary Bento (P0-1, P1-1, P2-1, P2-5) */}
            <div className="surface-card rounded-2xl overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
                {/* Left: Gauge + Target Identity + Projected Upside */}
                <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col sm:flex-row items-center sm:items-start gap-6 min-w-0">
                  <ScoreDial score={result.overallScore} grade={result.grade} />

                  <div className="text-center sm:text-left min-w-0 flex-1 w-full overflow-hidden">
                    <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                      <span className={`text-xs font-mono font-semibold uppercase tracking-wider ${getScoreVerdict(result.overallScore).tone}`}>
                        {getScoreVerdict(result.overallScore).label}
                      </span>
                      <div className="no-print flex flex-wrap items-center justify-center sm:justify-end gap-2">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => void executeScan(result.hostname, true, true)}
                          title="Re-scan live to verify deployed fixes"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-mono font-medium text-slate-200 hover:border-teal-400/50 hover:text-teal-200 disabled:opacity-50 transition-colors duration-200 cursor-pointer"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`} aria-hidden="true" />
                          Re-scan
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPdfOptions((v) => !v)}
                          title="Export a white-label client PDF audit report"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-mono font-medium text-slate-200 hover:border-teal-400/50 hover:text-teal-200 transition-colors duration-200 cursor-pointer"
                        >
                          <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                          Export PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => void copyShareLink(result.hostname)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-mono font-medium text-slate-200 hover:border-teal-400/50 hover:text-teal-200 transition-colors duration-200 cursor-pointer"
                        >
                          {shareCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                              Link Copied
                            </>
                          ) : (
                            <>
                              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Share
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Optional White-Label Client PDF Export Bar */}
                    {showPdfOptions && (
                      <div className="no-print mt-3 rounded-xl border border-teal-400/30 bg-[#090c13] p-3.5 space-y-2.5 text-left">
                        <label
                          htmlFor="agency-brand-input"
                          className="block text-xs font-mono uppercase tracking-wider text-teal-300"
                        >
                          White-Label Agency Name (optional)
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            id="agency-brand-input"
                            type="text"
                            placeholder="e.g. Apex SEO Agency"
                            value={agencyBrandName}
                            onChange={(e) => setAgencyBrandName(e.target.value)}
                            className="flex-1 min-h-[44px] rounded-lg border border-white/15 bg-[#06080d] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/25 transition-colors duration-200"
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
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-teal-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 transition-colors duration-200 cursor-pointer shrink-0"
                          >
                            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                            Save as PDF
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Pillar 3: Measurable Before -> After delta from Supabase scan history */}
                    {result.history && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.05] px-2.5 py-1 text-xs font-mono text-slate-200 tabular-nums">
                        <TrendingUp
                          className={`h-3.5 w-3.5 ${
                            result.history.delta > 0
                              ? "text-teal-300"
                              : result.history.delta < 0
                                ? "text-rose-300"
                                : "text-slate-300"
                          }`}
                          aria-hidden="true"
                        />
                        {result.history.delta > 0 ? (
                          <span className="text-teal-200">
                            +{result.history.delta} pts since last scan (was {result.history.previousScore})
                          </span>
                        ) : result.history.delta < 0 ? (
                          <span className="text-rose-200">
                            {result.history.delta} pts since last scan (was {result.history.previousScore})
                          </span>
                        ) : (
                          <span>
                            Unchanged from {result.history.previousScore} · {result.history.totalScans} scans tracked
                          </span>
                        )}
                      </div>
                    )}

                    {/* P0-1: Favicon + single-line truncated 20px domain with tooltip */}
                    <div className="mt-1.5 flex items-center justify-center sm:justify-start gap-2 min-w-0">
                      <DomainFavicon hostname={result.hostname} />
                      <h2
                        title={result.hostname}
                        className="text-xl font-bold tracking-tight text-white whitespace-nowrap overflow-hidden text-ellipsis min-w-0"
                      >
                        {result.hostname}
                      </h2>
                      <a
                        href={result.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${result.hostname} in a new tab`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-300 hover:text-teal-300 hover:bg-white/[0.06] transition-colors duration-200 shrink-0"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>

                    {/* P1-1: Projected upside calculated from actual failed/partial checks */}
                    {issueCount > 0 ? (
                      <div className="mt-2.5 inline-flex flex-wrap items-center justify-center sm:justify-start gap-1.5 rounded-lg border border-teal-400/30 bg-teal-500/10 px-2.5 py-1.5 text-[13px] font-mono text-teal-200 tabular-nums">
                        <span className="font-semibold text-white">{issueCount} fixes</span>
                        <span className="text-slate-300">=</span>
                        <span className="text-teal-300 font-semibold">+{missingPoints} pts</span>
                        <span className="text-slate-300">→</span>
                        <span className="font-bold text-white">
                          up to {projectedScore} (Grade {projectedGrade})
                        </span>
                      </div>
                    ) : (
                      <p className="mt-2 text-[13px] font-medium text-teal-300">
                        All foundation checks passed — maximum score achieved.
                      </p>
                    )}

                    <p className="mt-2.5 text-[13px] text-slate-300 line-clamp-2 leading-relaxed">
                      {result.siteMeta.title}
                      {result.siteMeta.description ? ` — ${result.siteMeta.description}` : ""}
                    </p>

                    <div className="mt-3.5 flex flex-wrap justify-center sm:justify-start gap-2 text-xs font-mono text-slate-200 tabular-nums">
                      <span className="rounded-md bg-white/[0.06] px-2.5 py-1 border border-white/10">
                        {result.siteMeta.wordCount.toLocaleString()} words
                      </span>
                      <span className="rounded-md bg-white/[0.06] px-2.5 py-1 border border-white/10">
                        ~{result.siteMeta.estimatedTokens.toLocaleString()} tokens
                      </span>
                      <span className="rounded-md bg-white/[0.06] px-2.5 py-1 border border-white/10">
                        {result.siteMeta.schemaTypes.length} schemas
                      </span>
                      {result.siteMeta.likelyJsOnly && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2.5 py-1 border border-rose-400/35 text-rose-200">
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          JS-Heavy HTML
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: 3-Layer Breakdown with one-word verdicts + dynamic "Why it matters" takeaway */}
                <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
                    {[
                      {
                        name: "Discovery",
                        sub: "robots.txt, llms.txt, sitemap",
                        data: result.layerScores.discovery,
                        icon: Bot,
                      },
                      {
                        name: "Parsability",
                        sub: "No-JS HTML, tokens, schema",
                        data: result.layerScores.parsability,
                        icon: FileCode2,
                      },
                      {
                        name: "Capability",
                        sub: "Landmarks & agent files",
                        data: result.layerScores.capability,
                        icon: ShieldCheck,
                      },
                    ].map(({ name, sub, data, icon: Icon }) => {
                      const pct = Math.round((data.score / data.max) * 100);
                      const verdict = getLayerVerdict(pct);
                      const barColor =
                        pct >= 75 ? "bg-teal-400" : pct >= 50 ? "bg-amber-400" : "bg-rose-400";

                      return (
                        <div
                          key={name}
                          className="rounded-xl border border-white/[0.09] bg-[#090c13] p-4 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                                <Icon className="h-4 w-4 text-teal-300 shrink-0" aria-hidden="true" />
                                {name}
                              </span>
                              <span
                                className={`rounded-md px-2 py-0.5 text-xs font-mono font-semibold ${verdict.tone} ${verdict.pillBg}`}
                              >
                                {verdict.label}
                              </span>
                            </div>

                            <div className="flex items-baseline justify-between">
                              <span className="text-lg font-bold font-mono text-white tabular-nums">
                                {data.score}
                                <span className="text-sm font-normal text-slate-300">/{data.max}</span>
                              </span>
                              <span className="text-sm font-mono text-slate-200 tabular-nums">
                                {pct}%
                              </span>
                            </div>

                            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${barColor} transition-all duration-200 motion-reduce:transition-none`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <p className="text-[13px] text-slate-300 leading-snug">{sub}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Dynamic "Why it matters" takeaway */}
                  {(() => {
                    const layers = [
                      {
                        name: "Discovery",
                        score: result.layerScores.discovery.score,
                        max: result.layerScores.discovery.max,
                        pct: Math.round(
                          (result.layerScores.discovery.score / result.layerScores.discovery.max) * 100
                        ),
                      },
                      {
                        name: "Parsability",
                        score: result.layerScores.parsability.score,
                        max: result.layerScores.parsability.max,
                        pct: Math.round(
                          (result.layerScores.parsability.score / result.layerScores.parsability.max) * 100
                        ),
                      },
                      {
                        name: "Capability",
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
                      <p className="border-t border-dashed border-white/12 pt-3.5 text-[13px] text-slate-300 leading-relaxed">
                        <strong className="text-white">Why it matters: </strong>
                        {weakest.pct >= 85 ? (
                          <>
                            Strong readiness across{" "}
                            <strong className="text-teal-200">Discovery, Parsability, and Capability</strong>{" "}
                            — AI answer engines can reliably discover, parse, and cite this site.
                          </>
                        ) : (
                          <>
                            AI answer engines handle{" "}
                            <strong className="text-white">
                              {strongest.name} ({strongest.pct}%)
                            </strong>{" "}
                            well, but{" "}
                            <strong className="text-rose-200">
                              {weakest.name} is {weakest.score}/{weakest.max} ({weakest.pct}%)
                            </strong>
                            . Highest-impact fixes are prioritized below.
                          </>
                        )}
                      </p>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Actionable Priority Banner when issues exist */}
            {issueCount > 0 && (
              <div className="rounded-2xl border border-teal-400/35 bg-teal-500/[0.08] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Wrench className="h-5 w-5 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {issueCount} {issueCount === 1 ? "fix" : "fixes"} ready to lift {result.hostname} from{" "}
                      <span className="font-mono text-teal-200">
                        {result.overallScore} → up to {projectedScore} (Grade {projectedGrade})
                      </span>
                    </p>
                    <p className="text-[13px] text-slate-200 mt-0.5">
                      Download or copy tailored <code className="font-mono text-teal-200">llms.txt</code>,{" "}
                      <code className="font-mono text-teal-200">robots.txt</code>, and{" "}
                      <code className="font-mono text-teal-200">JSON-LD</code> files below.
                    </p>
                  </div>
                </div>
                <a
                  href="#fix-pack"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 transition-colors duration-200 shrink-0"
                >
                  Jump to Fix Pack
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}

            {/* Filterable Foundations Scorecard (P0-5, P1-3, P1-4, P2-1) */}
            <div ref={scorecardRef} className="surface-card rounded-2xl overflow-hidden">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.09] px-5 sm:px-6 py-5">
                <div>
                  <h3 id={scorecardCaptionId} className="text-lg font-semibold text-white">
                    Foundations Audit Scorecard
                  </h3>
                  <p className="text-[13px] text-slate-300 mt-0.5">
                    {issueCount > 0
                      ? `Showing ${filter === "issues" ? "items needing fixes first" : "selected checks"} · ${issueCount} to fix, ${passCount} passed`
                      : "All foundation checks passed cleanly."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 max-w-full">
                  {/* Layer filter */}
                  <div className="inline-flex flex-wrap max-w-full gap-1 rounded-lg border border-white/15 bg-[#06080d] p-1 text-xs font-medium">
                    {(
                      [
                        { id: "all", label: "All Layers" },
                        { id: "discovery", label: "Discovery" },
                        { id: "parsability", label: "Parsability" },
                        { id: "capability", label: "Capability" },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setLayerFilter(item.id)}
                        className={`inline-flex min-h-[44px] items-center rounded-md px-3 py-2 transition-colors duration-200 cursor-pointer ${
                          layerFilter === item.id
                            ? "bg-white/15 text-white"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  {/* Status filter (P1-3: Needs Fix default) */}
                  <div className="inline-flex flex-wrap max-w-full gap-1 rounded-lg border border-white/15 bg-[#06080d] p-1 text-xs font-mono">
                    {(
                      [
                        { id: "issues", label: `Needs Fix (${issueCount})` },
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
                        className={`inline-flex min-h-[44px] items-center rounded-md px-3 py-2 transition-colors duration-200 cursor-pointer ${
                          filter === item.id
                            ? "bg-teal-400/20 text-teal-200"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Unified Spacious Audit Cards (all widths, with per-check Fix = +X pts gain chip) */}
              <div className="p-4 sm:p-6 space-y-3">
                {visibleChecks.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-300">
                    No checks match the selected filters.
                  </div>
                ) : (
                  visibleChecks.map((check) => {
                    const action = getCheckActionMeta(check);
                    const pointGain = check.maxPoints - check.points;
                    return (
                      <article
                        key={check.id}
                        className="rounded-xl border border-white/[0.09] bg-[#090c13] p-4 sm:p-5 space-y-3 hover:border-white/[0.16] transition-colors"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                            <h4 className="text-[15px] font-semibold text-white leading-snug">
                              {check.label}
                            </h4>
                            <span className="mt-0.5 inline-block text-xs font-mono uppercase tracking-wider text-slate-300">
                              {check.layer}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <StatusPill status={check.status} />
                            {pointGain > 0 && (
                              <span className="inline-flex items-center rounded-md bg-teal-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-teal-200 ring-1 ring-teal-400/35 tabular-nums whitespace-nowrap">
                                Fix = +{pointGain} pts
                              </span>
                            )}
                            <span className="font-mono text-sm font-bold text-white tabular-nums whitespace-nowrap">
                              {check.points}
                              <span className="font-normal text-slate-300">/{check.maxPoints}</span>
                            </span>
                          </div>
                        </div>

                        <p className="text-[13px] sm:text-sm text-slate-200 leading-relaxed">
                          {check.detail}
                        </p>

                        {check.recommendation && (
                          <div className="rounded-xl border border-teal-400/25 bg-teal-400/[0.07] px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p className="text-[13px] sm:text-sm text-teal-100 leading-relaxed">
                              <span className="font-mono font-semibold text-teal-300">Fix: </span>
                              {check.recommendation}
                            </p>
                            {action && (
                              <button
                                type="button"
                                onClick={() => handleCheckAction(check)}
                                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-teal-300/40 bg-teal-400/15 px-3.5 py-2 text-xs font-mono font-semibold text-teal-100 hover:bg-teal-400/25 transition-colors duration-200 cursor-pointer shrink-0 self-start sm:self-center"
                              >
                                {action.kind === "download" ? (
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : copiedCheckId === check.id ? (
                                  <Check className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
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

              {/* P1-3: Expandable passed checks row when in Needs Fix view */}
              {filter === "issues" && filteredPassCount > 0 && (
                <div className="border-t border-white/[0.09] bg-[#090c13] px-5 sm:px-6 py-2">
                  <button
                    type="button"
                    aria-expanded={showPassedInline}
                    onClick={() => setShowPassedInline((prev) => !prev)}
                    className="w-full min-h-[44px] flex items-center justify-between text-sm font-medium text-slate-200 hover:text-white transition-colors duration-200 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-teal-400" aria-hidden="true" />
                      <span>
                        {filteredPassCount} {filteredPassCount === 1 ? "check" : "checks"} passed —{" "}
                        <span className="text-teal-300 underline underline-offset-2">
                          {showPassedInline ? "hide" : "show"}
                        </span>
                      </span>
                    </span>
                    {showPassedInline ? (
                      <ChevronUp className="h-4 w-4 text-slate-300" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-300" aria-hidden="true" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* AI Crawler Access Matrix — Uniform Responsive Grid (P0-2) */}
            <div className="surface-card rounded-2xl overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] px-5 sm:px-6 py-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    AI Crawler Access Matrix
                  </h3>
                  <p className="text-sm text-slate-300 mt-0.5">
                    Parsed directly from{" "}
                    <code className="font-mono text-slate-200 break-all">{result.origin}/robots.txt</code>
                  </p>
                </div>
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-mono font-medium text-slate-100 tabular-nums shrink-0">
                  {allowedCrawlerCount}/{result.crawlers.length} allowed
                </span>
              </div>

              {/* Balanced 3-column desktop grid (2 rows of 3 for 6 crawlers — zero orphans), 2 tablet, 1 mobile */}
              <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {result.crawlers.map((crawler) => (
                  <div
                    key={crawler.bot}
                    className="h-full flex flex-col justify-between gap-4 rounded-xl border border-white/[0.1] bg-[#090c13] p-4"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-semibold text-white truncate" title={crawler.bot}>
                        {crawler.bot}
                      </p>
                      <p className="mt-1 text-[13px] font-medium text-slate-200">
                        {crawler.vendor}
                      </p>
                      <p className="mt-0.5 text-[13px] text-slate-300 leading-snug">
                        {crawler.purpose}
                      </p>
                    </div>
                    <div className="flex justify-end pt-2 border-t border-white/[0.06]">
                      <CrawlerBadge status={crawler.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Side-by-Side Fix Pack Generator (llms.txt + robots.txt + JSON-LD) */}
            <div
              id="fix-pack"
              ref={fixPackRef}
              className="surface-card rounded-2xl overflow-hidden scroll-mt-24"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.09] px-5 sm:px-6 py-5">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    Drop-in Fix Pack for {result.hostname}
                  </h3>
                  <p className="text-[13px] sm:text-sm text-slate-300 mt-0.5">
                    Copy or download each generated file and publish it at your site root — no code rewrite needed.
                  </p>
                </div>
                <button
                  type="button"
                  aria-pressed={wrapLines}
                  onClick={() => setWrapLines((w) => !w)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-mono font-medium transition-colors duration-200 cursor-pointer shrink-0 ${
                    wrapLines
                      ? "border-teal-400/40 bg-teal-400/15 text-teal-200"
                      : "border-white/15 bg-white/[0.05] text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <WrapText className="h-3.5 w-3.5" aria-hidden="true" />
                  {wrapLines ? "Wrap: On" : "Wrap: Off"}
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                {/* Primary Root Files Side-by-Side: llms.txt + robots.txt */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {(
                    [
                      {
                        tab: "llmsTxt" as const,
                        meta: FIX_TABS[0],
                        subtitle: `generated for ${result.hostname}`,
                        code: result.fixes.llmsTxt,
                      },
                      {
                        tab: "robotsTxt" as const,
                        meta: FIX_TABS[1],
                        subtitle: "AI crawler policy patch",
                        code: result.fixes.robotsTxt,
                      },
                    ] as const
                  ).map(({ tab, meta, subtitle, code }) => (
                    <div
                      key={tab}
                      className="rounded-xl border border-white/[0.1] bg-[#06080d] overflow-hidden flex flex-col"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0b0f17] px-4 py-2.5">
                        <div className="min-w-0 truncate">
                          <span className="font-mono text-[13px] font-bold text-white">
                            {meta.downloadName}
                          </span>
                          <span className="ml-2 text-xs text-slate-300">{subtitle}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void copyFix(tab, code)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-mono font-medium text-slate-100 hover:bg-white/12 transition-colors duration-200 cursor-pointer"
                          >
                            {copiedTab === tab ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                Copy
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadFix(tab, code)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-teal-400 px-3 py-2 text-xs font-mono font-semibold text-slate-950 hover:bg-teal-300 transition-colors duration-200 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            {meta.downloadLabel}
                          </button>
                        </div>
                      </div>

                      <div className="relative flex-1">
                        <div
                          key={`${result.hostname}-${tab}`}
                          className={`p-4 pb-8 max-h-[340px] overflow-y-auto ${
                            wrapLines ? "overflow-x-hidden" : "overflow-x-auto"
                          }`}
                        >
                          <pre className="text-xs sm:text-[13px] font-mono leading-relaxed">
                            {code.split("\n").map((line, i) => (
                              <div key={i} className="flex items-start">
                                <span
                                  aria-hidden="true"
                                  className="select-none w-8 pr-3 text-right text-slate-400 tabular-nums shrink-0"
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
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#06080d] to-transparent"
                        />
                        {!wrapLines && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#06080d] to-transparent"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Full-Width JSON-LD Schema Card */}
                <div className="rounded-xl border border-white/[0.1] bg-[#06080d] overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0b0f17] px-4 py-2.5">
                    <div className="min-w-0 truncate">
                      <span className="font-mono text-[13px] font-bold text-white">
                        {FIX_TABS[2].downloadName}
                      </span>
                      <span className="ml-2 text-xs text-slate-300">
                        Organization + FAQPage JSON-LD for &lt;head&gt;
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void copyFix("jsonLd", result.fixes.jsonLd)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-mono font-medium text-slate-100 hover:bg-white/12 transition-colors duration-200 cursor-pointer"
                      >
                        {copiedTab === "jsonLd" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadFix("jsonLd", result.fixes.jsonLd)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-teal-400 px-3 py-2 text-xs font-mono font-semibold text-slate-950 hover:bg-teal-300 transition-colors duration-200 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {FIX_TABS[2].downloadLabel}
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <div
                      key={`${result.hostname}-jsonLd`}
                      className={`p-4 pb-8 max-h-[300px] overflow-y-auto ${
                        wrapLines ? "overflow-x-hidden" : "overflow-x-auto"
                      }`}
                    >
                      <pre className="text-xs sm:text-[13px] font-mono leading-relaxed">
                        {result.fixes.jsonLd.split("\n").map((line, i) => (
                          <div key={i} className="flex items-start">
                            <span
                              aria-hidden="true"
                              className="select-none w-8 pr-3 text-right text-slate-400 tabular-nums shrink-0"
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
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#06080d] to-transparent"
                    />
                    {!wrapLines && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#06080d] to-transparent"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Pillar 2: Live Competitor Citation Gap Analyzer */}
            <div
              id="citation-gap"
              className="surface-card rounded-2xl overflow-hidden border-teal-400/25 scroll-mt-24"
            >
              <div className="border-b border-white/[0.09] px-5 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-teal-300">
                    <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                    Competitor Citation Gap Analysis · Live AI Probe
                  </div>
                  <h3 className="mt-1 text-lg font-semibold text-white">
                    See where AI answers cite a competitor instead of {result.hostname}
                  </h3>
                  <p className="text-[13px] sm:text-sm text-slate-300 mt-0.5">
                    Enter a competitor domain to run live web-grounded buyer prompts and uncover lost AI citations.
                  </p>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <form onSubmit={handleCitationGapSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-4 space-y-1.5">
                    <label
                      htmlFor="competitor-domain-input"
                      className="block text-xs font-mono font-medium uppercase tracking-wider text-slate-200"
                    >
                      Competitor Domain
                    </label>
                    <input
                      id="competitor-domain-input"
                      type="text"
                      required
                      placeholder="e.g. ahrefs.com or semrush.com"
                      value={competitorInput}
                      onChange={(e) => setCompetitorInput(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#06080d] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/25 transition-colors duration-200"
                    />
                  </div>

                  <div className="md:col-span-5 space-y-1.5">
                    <label
                      htmlFor="custom-buyer-prompt"
                      className="block text-xs font-mono font-medium uppercase tracking-wider text-slate-200"
                    >
                      Buyer-Intent Prompt <span className="text-slate-300 normal-case">(optional)</span>
                    </label>
                    <input
                      id="custom-buyer-prompt"
                      type="text"
                      placeholder="Leave blank to auto-test 3 buyer comparison prompts"
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#06080d] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/25 transition-colors duration-200"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <button
                      type="submit"
                      disabled={gapLoading || !competitorInput.trim()}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-300 disabled:opacity-60 transition-colors duration-200 cursor-pointer"
                    >
                      {gapLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                          Checking AI…
                        </>
                      ) : (
                        <>
                          <Search className="h-4 w-4" aria-hidden="true" />
                          Check Citation Gap
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {gapError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-400/40 bg-rose-950/35 px-4 py-3 text-sm text-rose-100 flex items-start gap-2.5"
                  >
                    <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{gapError}</span>
                  </div>
                )}

                {gapResult && (
                  <div className="space-y-4">
                    {/* Summary KPI strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl border border-white/[0.09] bg-[#090c13] p-4">
                        <p className="text-xs font-mono uppercase text-slate-300">Your Citations</p>
                        <p className="mt-1 text-2xl font-bold font-mono text-teal-300 tabular-nums">
                          {gapResult.summary.youCitedCount}/{gapResult.summary.totalPrompts}
                        </p>
                        <p className="text-xs text-slate-300 truncate">{gapResult.domain}</p>
                      </div>
                      <div className="rounded-xl border border-white/[0.09] bg-[#090c13] p-4">
                        <p className="text-xs font-mono uppercase text-slate-300">Competitor Citations</p>
                        <p className="mt-1 text-2xl font-bold font-mono text-white tabular-nums">
                          {gapResult.summary.competitorCitedCount}/{gapResult.summary.totalPrompts}
                        </p>
                        <p className="text-xs text-slate-300 truncate">{gapResult.competitor}</p>
                      </div>
                      <div className="rounded-xl border border-rose-400/25 bg-rose-500/[0.07] p-4">
                        <p className="text-xs font-mono uppercase text-rose-200">Lost Prompts</p>
                        <p className="mt-1 text-2xl font-bold font-mono text-rose-300 tabular-nums">
                          {gapResult.summary.lostCount}
                        </p>
                        <p className="text-xs text-slate-200">Competitor cited, you missing</p>
                      </div>
                    </div>

                    {/* Per-prompt live AI answers + sources */}
                    <div className="space-y-3">
                      {gapResult.results.map((item) => (
                        <article
                          key={item.prompt}
                          className="rounded-xl border border-white/[0.09] bg-[#090c13] p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold text-white">“{item.prompt}”</h4>
                            {item.verdict === "lost" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-rose-200 ring-1 ring-rose-400/35">
                                <XCircle className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
                                LOST · Competitor Cited
                              </span>
                            ) : item.verdict === "won" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-md bg-teal-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-teal-200 ring-1 ring-teal-400/35">
                                <CheckCircle2 className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                                WON · You Cited
                              </span>
                            ) : item.verdict === "tied" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-md bg-sky-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-sky-200 ring-1 ring-sky-400/35">
                                <CheckCircle2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                                TIED · Both Cited
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-amber-200 ring-1 ring-amber-400/35">
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                                NOT CITED
                              </span>
                            )}
                          </div>

                          <p className="text-[13px] text-slate-200 leading-relaxed">{item.excerpt}</p>

                          {item.sources.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <span className="text-xs font-mono text-slate-300">Sources:</span>
                              {item.sources.map((src) => (
                                <a
                                  key={src.url}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-mono text-sky-200 hover:border-teal-400/40 hover:text-teal-200 transition-colors duration-200 max-w-[240px] truncate"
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

                    <p className="text-xs font-mono text-slate-300">
                      Engine: {gapResult.engine} · Upgrade to Starter for weekly automated tracking across ChatGPT, Perplexity, Claude &amp; Gemini.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Continuous Citation Monitoring Banner with Tangible Blurred Preview (P1-8) */}
            <div className="no-print surface-card rounded-2xl border-teal-400/30 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-teal-300">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Continuous Citation Monitoring
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Track when ChatGPT &amp; Perplexity cite competitors instead of {result.hostname}
                </h3>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Run automated weekly buyer-intent prompts across ChatGPT, Claude, Gemini, and
                  Perplexity. Catch citation drops early and export client-ready PDF audits.
                </p>
                <div className="pt-1">
                  <a
                    href="#pricing"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-slate-200 transition-colors duration-200"
                  >
                    View Plans
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Blurred sample preview of paid weekly prompt tracking */}
              <div className="lg:col-span-5 relative rounded-xl border border-white/12 bg-[#090c13] p-4 overflow-hidden">
                <div className="flex items-center justify-between text-xs font-mono text-slate-300 mb-3">
                  <span>Weekly Prompt Tracker</span>
                  <span className="rounded-full border border-teal-400/35 bg-teal-400/12 px-2 py-0.5 text-xs text-teal-200">
                    Sample Output
                  </span>
                </div>

                <div className="space-y-2.5 select-none blur-[2.5px]" aria-hidden="true">
                  {[
                    {
                      prompt: `"Best enterprise alternative to ${result.hostname}?"`,
                      chip: "Cited: Competitor",
                      tone: "bg-rose-500/15 text-rose-200 ring-1 ring-rose-400/35",
                    },
                    {
                      prompt: `"Top tools for teams evaluating ${result.hostname}"`,
                      chip: "Not cited",
                      tone: "bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/35",
                    },
                    {
                      prompt: `"Compare pricing & API docs for ${result.hostname}"`,
                      chip: "Cited: Competitor",
                      tone: "bg-rose-500/15 text-rose-200 ring-1 ring-rose-400/35",
                    },
                  ].map((item) => (
                    <div
                      key={item.prompt}
                      className="rounded-lg border border-white/[0.08] bg-[#0d111a] p-3 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs text-slate-200 truncate">{item.prompt}</span>
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-mono shrink-0 ${item.tone}`}>
                        {item.chip}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#090c13] via-[#090c13]/80 to-transparent flex items-end justify-center pb-2.5">
                  <span className="rounded-full border border-white/15 bg-[#0d111a]/95 px-3 py-1 text-xs font-mono text-slate-200">
                    Unlocks on Starter &amp; Agency plans
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Pricing Section (P0-4, P1-7, P2-2, P2-3) */}
        <section id="pricing" className="no-print border-t border-white/[0.08] py-16 px-4 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-teal-300">
                  Pricing
                </p>
                <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                  Built for founders &amp; agencies winning{" "}
                  <span className="text-teal-300">AI search share.</span>
                </h2>
              </div>

              {/* Monthly / Annual Billing Switch */}
              <div
                role="group"
                aria-label="Billing interval"
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#0d111a] p-1 text-xs font-medium self-start"
              >
                <button
                  type="button"
                  aria-pressed={!annualBilling}
                  onClick={() => setAnnualBilling(false)}
                  className={`inline-flex min-h-[44px] items-center rounded-lg px-4 py-2 transition-colors duration-200 cursor-pointer ${
                    !annualBilling ? "bg-white/15 text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  aria-pressed={annualBilling}
                  onClick={() => setAnnualBilling(true)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 transition-colors duration-200 cursor-pointer ${
                    annualBilling ? "bg-white/15 text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  Annual
                  <span className="rounded bg-teal-400/15 px-1.5 py-0.5 text-xs font-mono text-teal-200">
                    -20%
                  </span>
                </button>
              </div>
            </div>

            {/* P2-3: Equalized flex-col cards, aligned divider under price, pinned bottom CTAs */}
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {[
                {
                  id: "free",
                  name: "Free Scanner",
                  price: 0,
                  monthlyRef: null as number | null,
                  cadence: "forever",
                  billingSubtext: "no credit card required",
                  desc: "Instant technical AEO audits for any public domain.",
                  featured: false,
                  features: [
                    "Unlimited instant AEO Foundation scans",
                    "AI crawler robots.txt handshake check",
                    "Downloadable llms.txt, robots.txt & JSON-LD",
                  ],
                  cta: "Run Free Scan",
                },
                {
                  id: "starter",
                  name: "Starter",
                  price: starterPrice,
                  monthlyRef: 29,
                  cadence: "/month",
                  billingSubtext: annualBilling ? "billed annually ($276/yr)" : "billed monthly",
                  desc: "For SaaS & DTC brands tracking their own AI visibility.",
                  featured: true,
                  features: [
                    "1 domain + 2 competitors monitored",
                    "15 buyer-intent prompts tested weekly",
                    "ChatGPT, Claude, Gemini & Perplexity",
                    "Lost Prompt reports & Fix Packs",
                  ],
                  cta: "Start 7-Day Trial",
                },
                {
                  id: "agency",
                  name: "Agency",
                  price: agencyPrice,
                  monthlyRef: 79,
                  cadence: "/month",
                  billingSubtext: annualBilling ? "billed annually ($756/yr)" : "billed monthly",
                  desc: "For SEO & growth agencies selling AEO retainers.",
                  featured: false,
                  features: [
                    "5 client domains + unlimited competitors",
                    "75 tracked prompts per week",
                    "White-label PDF client audit reports",
                    "Webhook & Slack visibility alerts",
                  ],
                  cta: "Start Agency Plan",
                },
              ].map((tier) => (
                <div
                  key={tier.name}
                  className={`relative rounded-2xl p-6 sm:p-7 flex flex-col ${
                    tier.featured
                      ? "surface-elevated border-teal-400/45"
                      : "surface-card"
                  }`}
                >
                  {tier.featured && (
                    <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-teal-400 to-transparent" />
                  )}

                  {/* Equalized header height */}
                  <div className="md:min-h-[84px]">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-white">{tier.name}</h3>
                      {tier.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-400/15 px-2.5 py-0.5 text-xs font-mono font-medium text-teal-200 ring-1 ring-teal-400/35">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          Popular
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-[13px] sm:text-sm text-slate-300 leading-relaxed">
                      {tier.desc}
                    </p>
                  </div>

                  {/* P0-4: Equalized price block with strikethrough reference + billing subtext */}
                  <div className="mt-5 pb-6 border-b border-white/[0.09] md:min-h-[86px] flex flex-col justify-end">
                    <div className="flex items-baseline gap-2">
                      {annualBilling && tier.monthlyRef !== null && (
                        <span className="text-lg font-mono text-slate-400 line-through tabular-nums">
                          ${tier.monthlyRef}
                        </span>
                      )}
                      <span className="text-4xl font-bold tracking-tight text-white tabular-nums">
                        {tier.price === 0 ? "$0" : <AnimatedPrice value={tier.price} />}
                      </span>
                      <span className="text-sm font-mono text-slate-300">{tier.cadence}</span>
                    </div>
                    <p className="mt-1.5 text-[13px] font-mono text-slate-300">
                      {tier.billingSubtext}
                    </p>
                  </div>

                  {/* flex-1 pushes all CTAs to identical bottom baseline */}
                  <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-200">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="h-4 w-4 text-teal-300 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {/* P1-7: Free Scanner CTA scrolls to hero and focuses input; paid CTAs open Trial modal */}
                  {tier.id === "free" ? (
                    <button
                      type="button"
                      onClick={focusScannerInput}
                      className="mt-8 inline-flex min-h-[44px] w-full items-center justify-center text-center rounded-xl px-4 py-3 text-sm font-semibold border border-white/15 bg-white/[0.06] text-white hover:bg-white/12 transition-colors duration-200 cursor-pointer"
                    >
                      {tier.cta}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openTrialModal(tier.id === "agency" ? "agency" : "starter")}
                      className={`mt-8 inline-flex min-h-[44px] w-full items-center justify-center text-center rounded-xl px-4 py-3 text-sm font-semibold transition-colors duration-200 cursor-pointer ${
                        tier.featured
                          ? "bg-teal-400 text-slate-950 hover:bg-teal-300"
                          : "border border-white/15 bg-white/[0.06] text-white hover:bg-white/12"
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

        {/* Visible FAQ Section (mirrors FAQPage JSON-LD in layout.tsx) */}
        <section id="faq" className="no-print border-t border-white/[0.08] py-16 px-4 sm:px-6">
          <div className="mx-auto max-w-4xl">
            <div className="max-w-2xl">
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-teal-300">
                FAQ
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                Common questions about Answer Engine Optimization
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {AEO_FAQ_ITEMS.map((item, idx) => (
                <details
                  key={item.question}
                  open={idx === 0}
                  className="group surface-card rounded-2xl overflow-hidden"
                >
                  <summary className="list-none [&::-webkit-details-marker]:hidden flex min-h-[56px] w-full items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left text-sm sm:text-base font-semibold text-white hover:bg-white/[0.03] transition-colors duration-200 cursor-pointer">
                    <span>{item.question}</span>
                    <ChevronDown
                      className="h-4 w-4 text-teal-300 shrink-0 transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="border-t border-white/[0.07] px-5 sm:px-6 py-4 text-sm text-slate-300 leading-relaxed">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* P1-2: Sticky Bottom Fix Pack CTA Bar */}
      {showStickyBar && result && (
        <div
          role="region"
          aria-label="Fix Pack quick access"
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-teal-400/35 bg-[#090c13]/95 backdrop-blur-md shadow-[0_-12px_40px_rgba(0,0,0,0.7)]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <DomainFavicon hostname={result.hostname} />
              <span className="font-mono text-xs sm:text-sm text-white font-semibold truncate">
                {result.hostname}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md bg-teal-500/15 px-2.5 py-0.5 text-xs font-mono text-teal-200 ring-1 ring-teal-400/30 tabular-nums shrink-0">
                {result.overallScore} → up to {projectedScore} with fixes
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href="#fix-pack"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-teal-400 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-teal-300 transition-colors duration-200"
              >
                View Fix Pack
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => setStickyDismissed(true)}
                aria-label="Dismiss Fix Pack bar"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:text-white hover:bg-white/10 transition-colors duration-200 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="no-print border-t border-white/[0.08] py-8 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-slate-300">
          <span>AEO Radar · Precision AI Search Diagnostics</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/methodology" className="inline-flex min-h-[44px] items-center text-teal-300 hover:text-teal-200 underline underline-offset-2 transition-colors duration-200">
              Scoring Methodology
            </Link>
            <span>Press ⌘K to focus scanner</span>
          </div>
        </div>
      </footer>

      {/* Native <dialog> Monitoring & Trial Signup Modal (modern-web-guidance: dialog) */}
      <dialog
        ref={trialDialogRef}
        aria-labelledby={modalTitleId}
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto w-[min(460px,calc(100vw-2rem))] rounded-2xl border border-white/15 bg-[#0d111a] p-0 text-[#f4f6fa] shadow-[0_32px_90px_rgba(0,0,0,0.9)]"
      >
        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-teal-300">
                {selectedPlan === "agency" ? "Agency Plan" : "Starter · 7-Day Free Trial"}
              </p>
              <h1 id={modalTitleId} className="mt-1 text-xl font-bold text-white tracking-tight">
                Start Weekly AI Citation Monitoring
              </h1>
            </div>
            <form method="dialog">
              <button
                type="submit"
                aria-label="Close modal"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:text-white hover:bg-white/10 transition-colors duration-200 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          {leadSuccess ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-teal-400/35 bg-teal-500/10 p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm text-teal-100 leading-relaxed">{leadSuccess}</div>
              </div>
              <form method="dialog">
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-300 transition-colors duration-200 cursor-pointer"
                >
                  Done
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleLeadSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/12 bg-[#06080d] p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setSelectedPlan("starter")}
                  className={`min-h-[44px] rounded-lg py-2 transition-colors duration-200 cursor-pointer ${
                    selectedPlan === "starter"
                      ? "bg-white/15 text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Starter (${starterPrice}/mo)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlan("agency")}
                  className={`min-h-[44px] rounded-lg py-2 transition-colors duration-200 cursor-pointer ${
                    selectedPlan === "agency"
                      ? "bg-white/15 text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Agency (${agencyPrice}/mo)
                </button>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={modalEmailId}
                  className="block text-xs font-mono font-medium uppercase tracking-wider text-slate-200"
                >
                  Work Email
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-teal-300"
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
                    className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#06080d] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/25 transition-colors duration-200"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={modalDomainId}
                  className="block text-xs font-mono font-medium uppercase tracking-wider text-slate-200"
                >
                  Primary Domain to Monitor
                </label>
                <input
                  id={modalDomainId}
                  type="text"
                  placeholder="yoursite.com"
                  value={leadDomain}
                  onChange={(e) => setLeadDomain(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#06080d] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/25 transition-colors duration-200"
                />
              </div>

              {leadError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-400/40 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2"
                >
                  <XCircle className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
                  <span>{leadError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={leadSubmitting}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-400 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-teal-300 disabled:opacity-60 transition-colors duration-200 cursor-pointer"
              >
                {leadSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  <>
                    Request {selectedPlan === "agency" ? "Agency" : "7-Day Trial"} Access
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-300">
                {annualBilling ? "Annual billing (-20%)" : "Monthly billing"} · Cancel anytime
              </p>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
