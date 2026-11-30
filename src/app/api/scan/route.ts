import { NextResponse } from "next/server";
import { normalizeTargetUrl, runAeoScan, type AeoScanResult } from "@/lib/aeo-scanner";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 12;
const CACHE_TTL_MS = 5 * 60_000;
const CACHE_MAX_ENTRIES = 200;

const ipHits = new Map<string, number[]>();
const scanCache = new Map<string, { result: AeoScanResult; expiresAt: number }>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (ipHits.get(ip) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    ipHits.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  ipHits.set(ip, recent);
  return { allowed: true, retryAfterSec: 0 };
}

function setCachedResult(key: string, result: AeoScanResult) {
  if (scanCache.size >= CACHE_MAX_ENTRIES) {
    const firstKey = scanCache.keys().next().value;
    if (firstKey) scanCache.delete(firstKey);
  }
  scanCache.set(key, { result, expiresAt: Date.now() + CACHE_TTL_MS });
}

function getSupabaseHeaders(serviceKey: string, extra?: Record<string, string>) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: serviceKey,
    ...extra,
  };
  if (serviceKey.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }
  return headers;
}

async function recordAndFetchHistory(result: AeoScanResult): Promise<AeoScanResult["history"]> {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return undefined;

  try {
    // 1. Fetch previous scans for this hostname (most recent first)
    const prevRes = await fetch(
      `${url}/rest/v1/aeo_scans?hostname=eq.${encodeURIComponent(result.hostname)}&select=overall_score,grade,created_at&order=created_at.desc&limit=20`,
      {
        headers: getSupabaseHeaders(serviceKey),
        signal: AbortSignal.timeout(4000),
      }
    );

    let history: AeoScanResult["history"] = undefined;
    if (prevRes.ok) {
      const rows = (await prevRes.json()) as Array<{
        overall_score: number;
        grade: string;
        created_at: string;
      }>;
      if (rows.length > 0) {
        const prev = rows[0];
        history = {
          previousScore: prev.overall_score,
          previousGrade: prev.grade,
          previousScannedAt: prev.created_at,
          delta: result.overallScore - prev.overall_score,
          totalScans: rows.length + 1,
        };
      }
    }

    // 2. Insert current scan snapshot
    await fetch(`${url}/rest/v1/aeo_scans`, {
      method: "POST",
      headers: getSupabaseHeaders(serviceKey, { Prefer: "return=minimal" }),
      body: JSON.stringify({
        hostname: result.hostname,
        overall_score: result.overallScore,
        grade: result.grade,
        discovery_score: result.layerScores.discovery.score,
        parsability_score: result.layerScores.parsability.score,
        capability_score: result.layerScores.capability.score,
      }),
      signal: AbortSignal.timeout(4000),
    }).catch(() => {
      // Non-blocking if table isn't created yet
    });

    return history;
  } catch {
    return undefined;
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit reached (${RATE_LIMIT_MAX} scans/min). Please try again in ${rate.retryAfterSec}s.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const body = (await request.json().catch(() => ({}))) as { url?: string; fresh?: boolean };
    if (!body.url || typeof body.url !== "string") {
      return NextResponse.json(
        { error: "Please provide a website URL to scan." },
        { status: 400 }
      );
    }

    const normalized = normalizeTargetUrl(body.url);
    const cacheKey = normalized.toString().toLowerCase();

    if (!body.fresh) {
      const cached = scanCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return NextResponse.json(cached.result, {
          status: 200,
          headers: { "X-AEO-Cache": "HIT" },
        });
      }
    }

    const result = await runAeoScan(normalized.toString());
    const history = await recordAndFetchHistory(result);
    const enriched: AeoScanResult = history ? { ...result, history } : result;

    setCachedResult(cacheKey, enriched);

    return NextResponse.json(enriched, {
      status: 200,
      headers: { "X-AEO-Cache": "MISS" },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to complete AEO scan.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
