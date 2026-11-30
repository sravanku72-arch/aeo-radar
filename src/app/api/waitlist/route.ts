import { NextResponse } from "next/server";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 5;
const ipHits = new Map<string, number[]>();

interface WaitlistPayload {
  email?: string;
  domain?: string;
  plan?: string;
  billing?: string;
  score?: number;
}

interface LeadRecord {
  email: string;
  domain: string | null;
  plan: "starter" | "agency";
  billing: "annual" | "monthly";
  score: number | null;
  source: string;
  createdAt: string;
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((ts) => ts > now - RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return true;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function saveToSupabase(record: LeadRecord): Promise<boolean> {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return false;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: serviceKey,
    Prefer: "return=minimal",
  };
  // Legacy service_role JWTs require Authorization: Bearer; new sb_secret_ keys use apikey only
  if (serviceKey.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }

  const res = await fetch(`${url}/rest/v1/aeo_leads`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      email: record.email,
      domain: record.domain,
      plan: record.plan,
      billing: record.billing,
      score: record.score,
      source: record.source,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[AEO Radar] Supabase insert failed:", res.status, errText);
    return false;
  }
  return true;
}

async function sendResendAlerts(record: LeadRecord): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const notifyEmail = process.env.NOTIFY_EMAIL?.trim();
  if (!apiKey || !notifyEmail) return false;

  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "AEO Radar <onboarding@resend.dev>";
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://aeo-radar-beta.vercel.app").replace(/\/$/, "");
  const planLabel = record.plan === "agency" ? "Agency" : "Starter (7-Day Trial)";
  const reportLink = record.domain
    ? `${siteUrl}/?url=${encodeURIComponent(record.domain)}`
    : siteUrl;

  const ownerHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; line-height: 1.6;">
      <h2 style="margin: 0 0 12px;">New AEO Radar Lead</h2>
      <table style="border-collapse: collapse; width: 100%; max-width: 520px;">
        <tr><td style="padding: 6px 12px 6px 0; color: #64748b;">Work Email</td><td style="padding: 6px 0; font-weight: 600;">${escapeHtml(record.email)}</td></tr>
        <tr><td style="padding: 6px 12px 6px 0; color: #64748b;">Plan</td><td style="padding: 6px 0; font-weight: 600;">${escapeHtml(planLabel)} · ${escapeHtml(record.billing)}</td></tr>
        <tr><td style="padding: 6px 12px 6px 0; color: #64748b;">Domain</td><td style="padding: 6px 0;">${record.domain ? `<a href="${escapeHtml(reportLink)}">${escapeHtml(record.domain)}</a>` : "Not provided"}</td></tr>
        <tr><td style="padding: 6px 12px 6px 0; color: #64748b;">AEO Score</td><td style="padding: 6px 0;">${record.score !== null ? `${record.score}/100` : "N/A"}</td></tr>
      </table>
      ${record.domain ? `<p style="margin-top: 16px;"><a href="${escapeHtml(reportLink)}" style="display: inline-block; background: #0d9488; color: #fff; text-decoration: none; padding: 10px 16px; border-radius: 8px; font-weight: 600;">View Live Report</a></p>` : ""}
    </div>
  `;

  const ownerRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [notifyEmail],
      reply_to: record.email,
      subject: `[AEO Radar] New ${planLabel} lead: ${record.email}${record.domain ? ` (${record.domain})` : ""}`,
      html: ownerHtml,
      text: `New AEO Radar Lead\nEmail: ${record.email}\nPlan: ${planLabel} (${record.billing})\nDomain: ${record.domain ?? "Not provided"}\nScore: ${record.score ?? "N/A"}\nReport: ${reportLink}`,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!ownerRes.ok) {
    const errText = await ownerRes.text().catch(() => "");
    console.error("[AEO Radar] Resend notification failed:", ownerRes.status, errText);
    return false;
  }

  // Send user confirmation email only when using a verified custom sender domain (not Resend sandbox)
  if (!fromEmail.toLowerCase().includes("onboarding@resend.dev")) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [record.email],
        subject: "You're on the AEO Radar early-access list",
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; line-height: 1.6;">
            <h2 style="margin: 0 0 12px;">Thanks for requesting ${escapeHtml(planLabel)} access</h2>
            <p>We received your request${record.domain ? ` for <strong>${escapeHtml(record.domain)}</strong>` : ""} and will reach out shortly with your onboarding link.</p>
            <p><a href="${escapeHtml(reportLink)}" style="color: #0d9488; font-weight: 600;">Re-open your live AEO Radar audit →</a></p>
          </div>
        `,
        text: `Thanks for requesting ${planLabel} access on AEO Radar. We'll reach out shortly.\nLive audit: ${reportLink}`,
      }),
      signal: AbortSignal.timeout(8000),
    }).catch(() => {
      // Non-blocking if user auto-reply fails
    });
  }

  return true;
}

async function saveLocalFallback(record: LeadRecord) {
  try {
    const dataDir = path.join(process.cwd(), "data");
    await mkdir(dataDir, { recursive: true });
    await appendFile(
      path.join(dataDir, "waitlist.jsonl"),
      `${JSON.stringify(record)}\n`,
      "utf8"
    );
  } catch {
    console.info("[AEO Radar Lead]", JSON.stringify(record));
  }
}

export async function POST(request: Request) {
  try {
    if (!checkRateLimit(getClientIp(request))) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as WaitlistPayload;
    const email = (body.email ?? "").trim().toLowerCase();
    const domain = (body.domain ?? "").trim().slice(0, 200);
    const plan = body.plan === "agency" ? "agency" : "starter";
    const billing = body.billing === "monthly" ? "monthly" : "annual";
    const score = typeof body.score === "number" ? body.score : null;

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid work email address." },
        { status: 400 }
      );
    }

    const record: LeadRecord = {
      email,
      domain: domain || null,
      plan,
      billing,
      score,
      source: "trial_modal",
      createdAt: new Date().toISOString(),
    };

    const [savedDb, sentEmail] = await Promise.all([
      saveToSupabase(record),
      sendResendAlerts(record),
    ]);

    if (!savedDb) {
      await saveLocalFallback(record);
    }

    return NextResponse.json(
      {
        ok: true,
        stored: savedDb ? "supabase" : "fallback",
        notified: sentEmail,
        message: `You're on the ${plan === "agency" ? "Agency" : "Starter"} early-access list. We'll reach out to ${email} shortly.`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not save your request. Please try again." },
      { status: 500 }
    );
  }
}
