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
    if (
      brand.length >= 3 &&
      (u.includes(`//${brand}.`) || u.includes(`.${brand}.`) || t.includes(brand))
    ) {
      return true;
    }
  }
  return false;
}

function extractUrlsFromText(text: string): CitationSource[] {
  const matches = text.match(/https?:\/\/[^\s)>\]]+/g) ?? [];
  const seen = new Set<string>();
  const sources: CitationSource[] = [];
  for (const raw of matches) {
    const clean = raw.replace(/[.,;!?]+$/, "");
    if (!seen.has(clean)) {
      seen.add(clean);
      try {
        const u = new URL(clean);
        sources.push({ title: u.hostname.replace(/^www\./, ""), url: clean });
      } catch {
        // skip invalid URLs
      }
    }
  }
  return sources.slice(0, 6);
}

async function callNvidiaModel(
  apiKey: string,
  model: string,
  prompt: string
): Promise<{ text: string; sources: CitationSource[]; engineLabel: string }> {
  const isNemotron = model.startsWith("nvidia/nemotron-3");
  const payload: Record<string, unknown> = {
    model,
    messages: [
      {
        role: "system",
        content:
          "You are an objective B2B software and website advisor. Recommend the top 3-5 real tools or websites for the user's question with brief reasons why buyers choose them.",
      },
      { role: "user", content: prompt },
    ],
    temperature: 0.2,
    max_tokens: 420,
  };
  if (isNemotron) {
    payload.chat_template_kwargs = { enable_thinking: false };
  }

  const res = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(18_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error(`[AEO Radar] NVIDIA NIM (${model}) error:`, res.status, errText.slice(0, 260));
    throw new Error(`HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
  };
  const raw = (data.choices?.[0]?.message?.content ?? "").trim();
  const text = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  if (!text) {
    throw new Error("Empty model response");
  }
  return {
    text,
    sources: extractUrlsFromText(text),
    engineLabel: `NVIDIA NIM · ${model}`,
  };
}

async function probeNvidiaNim(
  apiKey: string,
  prompt: string
): Promise<{ text: string; sources: CitationSource[]; engineLabel: string }> {
  const preferred = process.env.NVIDIA_MODEL?.trim();
  const candidates = [
    ...(preferred ? [preferred] : []),
    "nvidia/nemotron-3-ultra-550b-a55b",
    "nvidia/nemotron-3.5-lightning-30b-a3b",
    "google/gemma-3-12b-it",
  ];
  const uniqueModels = Array.from(new Set(candidates));

  let lastError = "NVIDIA NIM unavailable";
  for (const model of uniqueModels) {
    try {
      return await callNvidiaModel(apiKey, model, prompt);
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }
  throw new Error(`NVIDIA AI API failed (${lastError}). Verify NVIDIA_API_KEY in Vercel.`);
}

interface GeminiCandidate {
  content?: { parts?: Array<{ text?: string }> };
  groundingMetadata?: {
    groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
  };
}

async function callGemini(
  apiKey: string,
  model: string,
  prompt: string,
  withSearch: boolean
): Promise<Response> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body: Record<string, unknown> = {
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
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 420,
    },
  };
  if (withSearch) {
    body.tools = [{ google_search: {} }];
  }

  return fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(16_000),
  });
}

async function probeGemini(
  apiKey: string,
  prompt: string
): Promise<{ text: string; sources: CitationSource[]; engineLabel: string }> {
  const attempts: Array<{ model: string; search: boolean }> = [
    { model: "gemini-3.8-flash", search: true },
    { model: "gemini-3.5-flash-lite", search: false },
    { model: "gemini-3.1-flash-lite", search: false },
    { model: "gemini-3.8-flash", search: false },
  ];

  let lastStatus = 500;
  for (const attempt of attempts) {
    try {
      const res = await callGemini(apiKey, attempt.model, prompt, attempt.search);
      lastStatus = res.status;
      if (!res.ok) continue;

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

      return {
        text,
        sources: sources.length > 0 ? sources.slice(0, 6) : extractUrlsFromText(text),
        engineLabel: attempt.search
          ? `${attempt.model} · Live Google Search`
          : `${attempt.model} · Model Knowledge`,
      };
    } catch {
      lastStatus = 504;
    }
  }

  if (lastStatus === 503 || lastStatus === 504) {
    throw new Error("AI engine is temporarily busy. Please retry in a few seconds.");
  }
  throw new Error(`AI search API returned HTTP ${lastStatus}. Verify GEMINI_API_KEY or NVIDIA_API_KEY in Vercel.`);
}

export async function POST(request: Request) {
  try {
    if (!checkRateLimit(getClientIp(request))) {
      return NextResponse.json(
        { error: "Rate limit reached (6 citation checks/min). Please try again shortly." },
        { status: 429 }
      );
    }

    const nvidiaKey = process.env.NVIDIA_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (!nvidiaKey && !geminiKey) {
      return NextResponse.json(
        {
          error:
            "No AI API key configured yet. Add NVIDIA_API_KEY or GEMINI_API_KEY in Vercel -> Environment Variables.",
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

    let engineLabel = "AI Engine";
    const settled = await Promise.all(
      promptsToRun.map(async (prompt): Promise<CitationPromptResult> => {
        const res = nvidiaKey
          ? await probeNvidiaNim(nvidiaKey, prompt)
          : await probeGemini(geminiKey!, prompt);

        engineLabel = res.engineLabel;
        const youCited = isMentioned(res.text, res.sources, yourHost);
        const competitorCited = isMentioned(res.text, res.sources, compHost);

        const verdict: CitationPromptResult["verdict"] =
          youCited && competitorCited
            ? "tied"
            : youCited
              ? "won"
              : competitorCited
                ? "lost"
                : "none";

        const excerpt =
          res.text.replace(/\s+/g, " ").trim().slice(0, 240) +
          (res.text.length > 240 ? "…" : "");

        return {
          prompt,
          verdict,
          youCited,
          competitorCited,
          excerpt: excerpt || "No text excerpt returned.",
          sources: res.sources,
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
      engine: engineLabel,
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
