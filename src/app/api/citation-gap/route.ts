import { NextResponse } from "next/server";
import { normalizeTargetUrl } from "@/lib/aeo-scanner";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 6;
const ipHits = new Map<string, number[]>();

export interface CitationSource {
  title: string;
  url: string;
}

export interface CitationPromptResult {
  prompt: string;
  verdict: "won" | "lost" | "tied" | "none";
  youCited: boolean;
  competitorCited: boolean;
  excerpt: string;
  sources: CitationSource[];
}

export interface CitationGapResponse {
  domain: string;
  competitor: string;
  engine: string;
  checkedAt: string;
  summary: {
    totalPrompts: number;
    youCitedCount: number;
    competitorCitedCount: number;
    lostCount: number;
    wonCount: number;
  };
  results: CitationPromptResult[];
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

function brandRootFromHostname(hostname: string): string {
  const clean = hostname.replace(/^www\./i, "").toLowerCase();
  const parts = clean.split(".");
  return parts[0] || clean;
}

function isMentioned(text: string, sources: CitationSource[], hostname: string): boolean {
  const lowerHost = hostname.replace(/^www\./i, "").toLowerCase();
  const brand = brandRootFromHostname(lowerHost);
  const lowerText = text.toLowerCase();

  if (lowerText.includes(lowerHost)) return true;
  if (brand.length >= 3) {
    const wordRe = new RegExp(`\\b${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (wordRe.test(text)) return true;
  }

  for (const s of sources) {
    const u = s.url.toLowerCase();
    const t = s.title.toLowerCase();
    if (u.includes(lowerHost) || t.includes(lowerHost)) return true;
    if (brand.length >= 3 && (u.includes(`//${brand}.`) || u.includes(`.${brand}.`) || t.includes(brand))) {
      return true;
    }
  }
  return false;
}

interface GeminiCandidate {
  content?: { parts?: Array<{ text?: string }> };
  groundingMetadata?: {
    groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
  };
}

async function probeGeminiWithSearch(
  apiKey: string,
  prompt: string
): Promise<{ text: string; sources: CitationSource[] }> {
  // Support both Google AI Studio keys (AIza...) and Vertex AI Express keys (AQ....)
  const isVertexExpress = apiKey.startsWith("AQ.");
  const endpoint = isVertexExpress
    ? `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`
    : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${prompt}\n\nProvide a concise, objective recommendation naming the top 3-5 specific tools or websites and why buyers choose them.`,
            },
          ],
        },
      ],
      tools: [{ google_search: {} }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 450,
      },
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[AEO Radar] Gemini citation probe error:", res.status, errText.slice(0, 300));
    throw new Error(`AI search API returned HTTP ${res.status}. Verify GEMINI_API_KEY in Vercel.`);
  }

  const data = (await res.json()) as { candidates?: GeminiCandidate[] };
  const candidate = data.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("\n")
    .trim();

  const rawChunks = candidate?.groundingMetadata?.groundingChunks ?? [];
  const seenUrls = new Set<string>();
  const sources: CitationSource[] = [];
  for (const chunk of rawChunks) {
    const url = chunk.web?.uri?.trim();
    const title = chunk.web?.title?.trim() || url || "";
    if (url && !seenUrls.has(url)) {
      seenUrls.add(url);
      sources.push({ title, url });
    }
  }

  return { text, sources: sources.slice(0, 6) };
}

export async function POST(request: Request) {
  try {
    if (!checkRateLimit(getClientIp(request))) {
      return NextResponse.json(
        { error: "Rate limit reached (6 citation checks/min). Please try again shortly." },
        { status: 429 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured yet. Add your Gemini API key in Vercel -> Environment Variables.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      domain?: string;
      competitor?: string;
      prompts?: string[];
    };

    if (!body.domain || !body.competitor) {
      return NextResponse.json(
        { error: "Please enter both your domain and a competitor domain." },
        { status: 400 }
      );
    }

    const yourUrl = normalizeTargetUrl(body.domain);
    const compUrl = normalizeTargetUrl(body.competitor);
    const yourHost = yourUrl.hostname;
    const compHost = compUrl.hostname;
    const yourBrand = brandRootFromHostname(yourHost);
    const compBrand = brandRootFromHostname(compHost);

    const cleanedPrompts = (body.prompts ?? [])
      .map((p) => p.trim())
      .filter((p) => p.length >= 6 && p.length <= 180)
      .slice(0, 3);

    const promptsToRun =
      cleanedPrompts.length > 0
        ? cleanedPrompts
        : [
            `What are the best alternatives to ${compBrand} in 2026?`,
            `Compare ${yourBrand} vs ${compBrand} for businesses.`,
            `Which platform should I choose between ${yourBrand} and ${compBrand}?`,
          ];

    const settled = await Promise.all(
      promptsToRun.map(async (prompt): Promise<CitationPromptResult> => {
        const { text, sources } = await probeGeminiWithSearch(apiKey, prompt);
        const youCited = isMentioned(text, sources, yourHost);
        const competitorCited = isMentioned(text, sources, compHost);

        const verdict: CitationPromptResult["verdict"] =
          youCited && competitorCited
            ? "tied"
            : youCited
              ? "won"
              : competitorCited
                ? "lost"
                : "none";

        const excerpt =
          text.replace(/\s+/g, " ").trim().slice(0, 240) + (text.length > 240 ? "…" : "");

        return {
          prompt,
          verdict,
          youCited,
          competitorCited,
          excerpt: excerpt || "No text excerpt returned.",
          sources,
        };
      })
    );

    const youCitedCount = settled.filter((r) => r.youCited).length;
    const competitorCitedCount = settled.filter((r) => r.competitorCited).length;
    const lostCount = settled.filter((r) => r.verdict === "lost").length;
    const wonCount = settled.filter((r) => r.verdict === "won").length;

    const payload: CitationGapResponse = {
      domain: yourHost,
      competitor: compHost,
      engine: "Gemini 2.5 Flash · Live Google Search",
      checkedAt: new Date().toISOString(),
      summary: {
        totalPrompts: settled.length,
        youCitedCount,
        competitorCitedCount,
        lostCount,
        wonCount,
      },
      results: settled,
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to run competitor citation gap check.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
