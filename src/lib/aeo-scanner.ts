import * as cheerio from "cheerio";

export type CheckStatus = "pass" | "warn" | "fail";

export interface AuditCheck {
  id: string;
  layer: "discovery" | "parsability" | "capability";
  label: string;
  status: CheckStatus;
  detail: string;
  points: number;
  maxPoints: number;
  recommendation?: string;
}

export interface CrawlerRule {
  bot: string;
  vendor: string;
  purpose: string;
  status: "allowed" | "blocked" | "default-allowed" | "default-blocked";
}

export interface AeoScanResult {
  url: string;
  origin: string;
  hostname: string;
  scannedAt: string;
  overallScore: number;
  grade: "A" | "B" | "C" | "D" | "F";
  layerScores: {
    discovery: { score: number; max: number };
    parsability: { score: number; max: number };
    capability: { score: number; max: number };
  };
  siteMeta: {
    title: string;
    description: string;
    wordCount: number;
    estimatedTokens: number;
    h1Count: number;
    h2Count: number;
    schemaTypes: string[];
    likelyJsOnly: boolean;
  };
  crawlers: CrawlerRule[];
  checks: AuditCheck[];
  fixes: {
    robotsTxt: string;
    llmsTxt: string;
    jsonLd: string;
  };
  history?: {
    previousScore: number;
    previousGrade: string;
    previousScannedAt: string;
    delta: number;
    totalScans: number;
  };
}

const AI_CRAWLERS = [
  { bot: "PerplexityBot", vendor: "Perplexity", purpose: "AI Search & Citations" },
  { bot: "OAI-SearchBot", vendor: "OpenAI", purpose: "ChatGPT Search" },
  { bot: "GPTBot", vendor: "OpenAI", purpose: "ChatGPT Browsing & Training" },
  { bot: "ClaudeBot", vendor: "Anthropic", purpose: "Claude Search & Training" },
  { bot: "Google-Extended", vendor: "Google", purpose: "Gemini AI Grounding" },
  { bot: "Applebot-Extended", vendor: "Apple", purpose: "Apple Intelligence" },
] as const;

const USER_AGENT = "AEORadarBot/1.0 (+https://aeoradar.app)";

function isBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().trim();
  if (
    lower === "localhost" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower === "[::1]"
  ) {
    return true;
  }
  // Block raw private IPv4 ranges
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4) {
    const [, a, b] = ipv4.map(Number);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31)
    ) {
      return true;
    }
  }
  return false;
}

export function normalizeTargetUrl(rawInput: string): URL {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("Please enter a website URL or domain (e.g., example.com).");
  }
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("Invalid URL format. Try something like https://example.com.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  if (!parsed.hostname.includes(".") || isBlockedHost(parsed.hostname)) {
    throw new Error("Please enter a valid public domain name.");
  }

  return parsed;
}

async function safeFetch(
  url: string,
  timeoutMs = 8000
): Promise<{ ok: boolean; status: number; text: string; contentType: string } | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,text/plain,application/json,application/xml;q=0.9,*/*;q=0.8",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const contentType = res.headers.get("content-type") ?? "";
    const text = await res.text();
    return { ok: res.ok, status: res.status, text, contentType };
  } catch {
    return null;
  }
}

function parseRobotsTxt(content: string): {
  crawlers: CrawlerRule[];
  hasExplicitAiRules: boolean;
  sitemapUrls: string[];
} {
  const lines = content.split(/\r?\n/);
  const rulesByAgent = new Map<string, { allow: string[]; disallow: string[] }>();
  const sitemapUrls: string[] = [];
  let currentAgents: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line.slice(colonIdx + 1).trim();

    if (key === "sitemap" && val) {
      try {
        const parsed = new URL(val);
        if ((parsed.protocol === "http:" || parsed.protocol === "https:") && !isBlockedHost(parsed.hostname)) {
          sitemapUrls.push(parsed.toString());
        }
      } catch {
        // Ignore invalid sitemap URL
      }
    } else if (key === "user-agent") {
      const agent = val.toLowerCase();
      currentAgents = [agent];
      if (!rulesByAgent.has(agent)) {
        rulesByAgent.set(agent, { allow: [], disallow: [] });
      }
    } else if (key === "disallow" && currentAgents.length > 0) {
      for (const agent of currentAgents) {
        rulesByAgent.get(agent)?.disallow.push(val);
      }
    } else if (key === "allow" && currentAgents.length > 0) {
      for (const agent of currentAgents) {
        rulesByAgent.get(agent)?.allow.push(val);
      }
    }
  }

  const wildcard = rulesByAgent.get("*");
  const wildcardBlockedRoot =
    wildcard?.disallow.includes("/") && !wildcard.allow.includes("/");

  let hasExplicitAiRules = false;

  const crawlers: CrawlerRule[] = AI_CRAWLERS.map((c) => {
    const specific = rulesByAgent.get(c.bot.toLowerCase());
    if (specific) {
      hasExplicitAiRules = true;
      const blockedRoot =
        specific.disallow.includes("/") && !specific.allow.includes("/");
      return {
        ...c,
        status: blockedRoot ? "blocked" : "allowed",
      };
    }
    return {
      ...c,
      status: wildcardBlockedRoot ? "default-blocked" : "default-allowed",
    };
  });

  return { crawlers, hasExplicitAiRules, sitemapUrls };
}

function getShortBrandName(title: string, hostname: string): string {
  const cleaned = title.split(/\s*[|—–·]\s*|\s+-\s+/)[0]?.trim();
  if (cleaned && cleaned.length >= 2 && cleaned.length <= 36) {
    return cleaned;
  }
  return hostname.replace(/^www\./, "");
}

function inferLinkDescription(label: string, path: string, brand: string): string {
  const lower = `${path} ${label}`.toLowerCase();
  if (/pricing|plans|billing/.test(lower)) return `Plans and pricing for ${brand}`;
  if (/docs|documentation|developers|api|reference/.test(lower)) return "Developer documentation and API guides";
  if (/blog|news|articles|changelog|updates/.test(lower)) return "Product updates and articles";
  if (/about|company|team|mission/.test(lower)) return `About ${brand} and company overview`;
  if (/careers|jobs/.test(lower)) return `Open roles at ${brand}`;
  if (/contact|sales|demo|support|help/.test(lower)) return `Contact ${brand} or request a demo`;
  if (/security|trust|privacy|compliance/.test(lower)) return "Security, privacy, and compliance details";
  if (/customers|case-stud|stories/.test(lower)) return "Customer stories and case studies";
  if (/products|platform|features|solutions/.test(lower)) return `Overview of ${label} capabilities`;
  if (/faq|questions/.test(lower)) return "Frequently asked questions";
  return `${label} overview`;
}

function extractSchemaTypes($: cheerio.CheerioAPI): string[] {
  const types = new Set<string>();
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).text().trim();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const collect = (node: unknown) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          node.forEach(collect);
          return;
        }
        const obj = node as Record<string, unknown>;
        if (typeof obj["@type"] === "string") {
          types.add(obj["@type"]);
        } else if (Array.isArray(obj["@type"])) {
          obj["@type"].forEach((t) => typeof t === "string" && types.add(t));
        }
        if (Array.isArray(obj["@graph"])) {
          obj["@graph"].forEach(collect);
        }
      };
      collect(parsed);
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  });
  return Array.from(types);
}

function scoreToGrade(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "F";
}

export async function runAeoScan(rawUrl: string): Promise<AeoScanResult> {
  const target = normalizeTargetUrl(rawUrl);
  const origin = target.origin;
  const hostname = target.hostname;

  // Fetch core endpoints in parallel
  const [
    pageRes,
    robotsRes,
    llmsRes,
    llmsFullRes,
    sitemapRes,
    agentPermRes,
  ] = await Promise.all([
    safeFetch(target.toString(), 9000),
    safeFetch(`${origin}/robots.txt`, 6000),
    safeFetch(`${origin}/llms.txt`, 6000),
    safeFetch(`${origin}/llms-full.txt`, 6000),
    safeFetch(`${origin}/sitemap.xml`, 6000),
    safeFetch(`${origin}/agent-permissions.json`, 5000),
  ]);

  if (!pageRes || !pageRes.ok) {
    throw new Error(
      `Could not fetch ${target.toString()} (HTTP ${pageRes?.status ?? "unreachable"}). Check the URL and try again.`
    );
  }

  // 1. Parse HTML
  const $ = cheerio.load(pageRes.text);
  const title = $("title").first().text().trim() || hostname;
  const description =
    $('meta[name="description"]').attr("content")?.trim() ||
    $('meta[property="og:description"]').attr("content")?.trim() ||
    "";

  const schemaTypes = extractSchemaTypes($);
  // Exclude headings inside closed <dialog> modals so native modal <h1> elements don't trigger false positives
  const h1Count = $("h1").not("dialog h1").length;
  const h2Count = $("h2").not("dialog h2").length;
  const hasMainLandmark = $("main, article").length > 0;
  const hasMarkdownAlt =
    $('link[rel="alternate"][type="text/markdown"]').length > 0;

  // Collect top internal links for llms.txt generator (separating title & subtitle cleanly)
  const shortBrand = getShortBrandName(title, hostname);
  const navLinks: Array<{ label: string; href: string; desc: string }> = [];
  const seenHref = new Set<string>();
  const seenLabels = new Set<string>();
  const ignoredLabels =
    /^(sign in|log in|login|sign up|menu|close|skip to|toggle|search|home|read the story|read more|learn more|view more|see more|explore more|get started|start now)$/i;

  $("nav a[href], header a[href], a[href]").each((_, el) => {
    if (navLinks.length >= 8) return;
    const href = $(el).attr("href")?.trim();
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("javascript:")) {
      return;
    }

    // Extract distinct child text chunks so adjacent spans don't mash together
    const clone = $(el).clone();
    clone.find("svg, img, [aria-hidden='true']").remove();
    const textChunks: string[] = [];
    const childBlocks = clone.children();
    if (childBlocks.length > 1) {
      childBlocks.each((__, child) => {
        const chunk = $(child).text().replace(/\s+/g, " ").trim();
        if (chunk) textChunks.push(chunk);
      });
    }
    if (textChunks.length === 0) {
      const full = clone.text().replace(/\s+/g, " ").trim();
      if (full) textChunks.push(full);
    }

    let label = textChunks[0] || "";
    let desc = textChunks.length > 1 ? textChunks.slice(1).join(" — ") : "";

    // Guard against mashed title+subtitle inside nested spans (e.g. "See all productsExplore our...")
    if (!desc && label.length > 26) {
      const mashup = /^([A-Z][^a-zA-Z]*[a-z][a-z\s&-]{2,32})([A-Z][a-z].{8,})$/.exec(label);
      if (mashup) {
        label = mashup[1].trim();
        desc = mashup[2].trim();
      }
    }

    label = label.replace(/[\[\]]/g, "").trim();
    if (!label || label.length < 2 || label.length > 42 || ignoredLabels.test(label)) {
      return;
    }

    try {
      const resolved = new URL(href, origin);
      if (resolved.origin !== origin) return;
      const path = resolved.pathname;
      const labelKey = label.toLowerCase();
      if (path === "/" || seenHref.has(path) || seenLabels.has(labelKey)) return;
      seenHref.add(path);
      seenLabels.add(labelKey);
      navLinks.push({
        label,
        href: path,
        desc: desc && desc.length <= 100 ? desc : inferLinkDescription(label, path, shortBrand),
      });
    } catch {
      // skip invalid URLs
    }
  });

  // Remove non-content elements to estimate visible text & token count
  $("script, style, noscript, svg, template").remove();
  const visibleText = $("body").text().replace(/\s+/g, " ").trim();
  const words = visibleText ? visibleText.split(" ").filter(Boolean) : [];
  const wordCount = words.length;
  const estimatedTokens = Math.ceil(wordCount * 1.33);
  const likelyJsOnly = wordCount < 60;

  // 2. Parse robots.txt
  const hasRobots = Boolean(robotsRes?.ok && !robotsRes.contentType.includes("text/html"));
  const { crawlers, hasExplicitAiRules, sitemapUrls } = hasRobots && robotsRes
    ? parseRobotsTxt(robotsRes.text)
    : {
        crawlers: AI_CRAWLERS.map((c) => ({
          ...c,
          status: "default-allowed" as const,
        })),
        hasExplicitAiRules: false,
        sitemapUrls: [] as string[],
      };

  const blockedAiBots = crawlers.filter(
    (c) => c.status === "blocked" || c.status === "default-blocked"
  );

  const hasLlmsTxt = Boolean(
    llmsRes?.ok &&
      !llmsRes.contentType.includes("text/html") &&
      llmsRes.text.trim().length > 20
  );
  const hasLlmsFullTxt = Boolean(
    llmsFullRes?.ok &&
      !llmsFullRes.contentType.includes("text/html") &&
      llmsFullRes.text.trim().length > 20
  );

  const isXmlSitemap = (res: { ok: boolean; text: string; contentType: string } | null) =>
    Boolean(
      res?.ok &&
        (res.text.includes("<urlset") ||
          res.text.includes("<sitemapindex") ||
          res.contentType.includes("xml"))
    );

  let detectedSitemapUrl: string | null = isXmlSitemap(sitemapRes) ? `${origin}/sitemap.xml` : null;
  let sitemapFromRobots = false;

  // If /sitemap.xml wasn't found, check Sitemap: URLs declared in robots.txt (and /sitemap_index.xml)
  if (!detectedSitemapUrl) {
    const candidateSitemaps = [
      ...sitemapUrls.slice(0, 2),
      `${origin}/sitemap_index.xml`,
    ].filter((u) => u !== `${origin}/sitemap.xml`);

    for (const candidateUrl of candidateSitemaps) {
      const candidateRes = await safeFetch(candidateUrl, 5000);
      if (isXmlSitemap(candidateRes)) {
        detectedSitemapUrl = candidateUrl;
        sitemapFromRobots = sitemapUrls.includes(candidateUrl);
        break;
      }
    }
  }

  const hasSitemap = Boolean(detectedSitemapUrl);
  const hasAgentPerms = Boolean(
    agentPermRes?.ok && agentPermRes.contentType.includes("json")
  );

  // 3. Build Scorecard Checks (100 points total: 45 Discovery, 40 Parsability, 15 Capability)
  const checks: AuditCheck[] = [];

  // --- Discovery Layer (45 pts) ---
  if (blockedAiBots.length > 0) {
    checks.push({
      id: "robots-ai-access",
      layer: "discovery",
      label: "AI Crawler Access (robots.txt)",
      status: "fail",
      detail: `${blockedAiBots.length} AI crawlers blocked (${blockedAiBots.map((b) => b.bot).join(", ")}).`,
      points: 0,
      maxPoints: 15,
      recommendation: "Explicitly allow PerplexityBot, OAI-SearchBot, GPTBot, and ClaudeBot in robots.txt.",
    });
  } else if (hasExplicitAiRules) {
    checks.push({
      id: "robots-ai-access",
      layer: "discovery",
      label: "AI Crawler Access (robots.txt)",
      status: "pass",
      detail: "robots.txt explicitly declares AI crawler policies and permits discovery.",
      points: 15,
      maxPoints: 15,
    });
  } else {
    checks.push({
      id: "robots-ai-access",
      layer: "discovery",
      label: "AI Crawler Access (robots.txt)",
      status: "warn",
      detail: hasRobots
        ? "robots.txt found, but no explicit rules for GPTBot, ClaudeBot, or PerplexityBot."
        : "No robots.txt found at root; AI crawlers fall back to default allow.",
      points: 9,
      maxPoints: 15,
      recommendation: "Add explicit AI crawler Allow/Disallow directives so your policy is intentional.",
    });
  }

  checks.push({
    id: "llms-txt",
    layer: "discovery",
    label: "/llms.txt Discovery File",
    status: hasLlmsTxt ? "pass" : "fail",
    detail: hasLlmsTxt
      ? `/llms.txt is published (${llmsRes?.text.length ?? 0} chars).`
      : "/llms.txt returned 404 or HTML — AI agents lack a curated index of your key pages.",
    points: hasLlmsTxt ? 15 : 0,
    maxPoints: 15,
    recommendation: hasLlmsTxt
      ? undefined
      : "Publish /llms.txt at your site root using the generated starter file below.",
  });

  checks.push({
    id: "llms-full-txt",
    layer: "discovery",
    label: "/llms-full.txt Extended Context",
    status: hasLlmsFullTxt ? "pass" : "fail",
    detail: hasLlmsFullTxt
      ? "/llms-full.txt is published for deep AI ingestion."
      : "Not published. Helpful for docs, pricing, and product specs.",
    points: hasLlmsFullTxt ? 5 : 0,
    maxPoints: 5,
    recommendation: hasLlmsFullTxt
      ? undefined
      : "Optional: publish /llms-full.txt concatenating your core docs/product pages in Markdown.",
  });

  checks.push({
    id: "sitemap-xml",
    layer: "discovery",
    label: "XML Sitemap",
    status: hasSitemap ? "pass" : "fail",
    detail: hasSitemap
      ? sitemapFromRobots
        ? `Valid XML sitemap detected at ${detectedSitemapUrl} (declared in robots.txt).`
        : `Valid XML sitemap detected at ${detectedSitemapUrl}.`
      : "No valid XML sitemap found at /sitemap.xml, /sitemap_index.xml, or via robots.txt.",
    points: hasSitemap ? 10 : 0,
    maxPoints: 10,
    recommendation: hasSitemap
      ? undefined
      : "Publish an XML sitemap and declare its URL in robots.txt.",
  });

  // --- Parsability Layer (40 pts) ---
  checks.push({
    id: "clean-html",
    layer: "parsability",
    label: "No-JS HTML Content Visibility",
    status: likelyJsOnly ? "fail" : "pass",
    detail: likelyJsOnly
      ? `Only ${wordCount} words found in raw HTML — content is likely trapped behind client-side JS.`
      : `${wordCount.toLocaleString()} words readable in raw HTML without executing JavaScript.`,
    points: likelyJsOnly ? 0 : 12,
    maxPoints: 12,
    recommendation: likelyJsOnly
      ? "Enable SSR/SSG for key landing and product pages so AI crawlers can read your content."
      : undefined,
  });

  const tokenStatus: CheckStatus = likelyJsOnly
    ? "fail"
    : estimatedTokens <= 8000
      ? "pass"
      : estimatedTokens <= 15000
        ? "warn"
        : "fail";

  checks.push({
    id: "token-budget",
    layer: "parsability",
    label: "Context Window Token Budget",
    status: tokenStatus,
    detail: `Estimated ~${estimatedTokens.toLocaleString()} tokens (target for landing page: <8,000 tokens).`,
    points: tokenStatus === "pass" ? 8 : tokenStatus === "warn" ? 5 : 0,
    maxPoints: 8,
    recommendation:
      tokenStatus !== "pass"
        ? "Trim bloated boilerplate or split dense pages so AI engines don't truncate your value prop."
        : undefined,
  });

  const headingOk = h1Count === 1 && h2Count >= 1;
  checks.push({
    id: "heading-hierarchy",
    layer: "parsability",
    label: "Semantic Heading Hierarchy",
    status: headingOk ? "pass" : h1Count > 0 ? "warn" : "fail",
    detail: `Found ${h1Count} <h1> and ${h2Count} <h2> tags.`,
    points: headingOk ? 8 : h1Count > 0 ? 4 : 0,
    maxPoints: 8,
    recommendation: headingOk
      ? undefined
      : "Use exactly one <h1> for the primary topic and clear <h2> sections for answerable subtopics.",
  });

  const hasHighValueSchema = schemaTypes.some((t) =>
    ["Organization", "FAQPage", "Product", "SoftwareApplication", "Article"].includes(t)
  );
  checks.push({
    id: "structured-schema",
    layer: "parsability",
    label: "JSON-LD Entity & FAQ Schema",
    status: hasHighValueSchema ? "pass" : schemaTypes.length > 0 ? "warn" : "fail",
    detail:
      schemaTypes.length > 0
        ? `Detected JSON-LD types: ${schemaTypes.join(", ")}.`
        : "No JSON-LD structured data found on this page.",
    points: hasHighValueSchema ? 12 : schemaTypes.length > 0 ? 6 : 0,
    maxPoints: 12,
    recommendation: hasHighValueSchema
      ? undefined
      : "Add Organization and FAQPage JSON-LD schema to clarify entity signals for ChatGPT, Claude, and Gemini.",
  });

  // --- Capability Layer (15 pts) ---
  const landmarkCount = Number(hasMainLandmark) + Number(Boolean(description));
  checks.push({
    id: "semantic-landmarks",
    layer: "capability",
    label: "Semantic Landmarks & Metadata",
    status: landmarkCount === 2 ? "pass" : landmarkCount === 1 ? "warn" : "fail",
    detail: `${hasMainLandmark ? "<main>/<article> landmark present" : "Missing <main> landmark"}; ${description ? "meta description present" : "missing meta description"}.`,
    points: landmarkCount === 2 ? 7 : landmarkCount === 1 ? 3 : 0,
    maxPoints: 7,
    recommendation:
      landmarkCount === 2
        ? undefined
        : "Wrap primary page content in <main> and include a concise <meta name=\"description\"> tag.",
  });

  checks.push({
    id: "agent-discovery",
    layer: "capability",
    label: "Agent Discovery / Markdown Alternate",
    status: hasAgentPerms || hasMarkdownAlt ? "pass" : "fail",
    detail:
      hasAgentPerms || hasMarkdownAlt
        ? "Machine-readable agent capability or Markdown alternate link detected."
        : "No /agent-permissions.json or rel='alternate' text/markdown endpoint found.",
    points: hasAgentPerms || hasMarkdownAlt ? 8 : 0,
    maxPoints: 8,
    recommendation:
      hasAgentPerms || hasMarkdownAlt
        ? undefined
        : "Publish Markdown alternates or /agent-permissions.json to prepare for Wave 3 AI browsing agents.",
  });

  // Tally scores
  const sumLayer = (layer: AuditCheck["layer"]) => {
    const items = checks.filter((c) => c.layer === layer);
    return {
      score: items.reduce((acc, c) => acc + c.points, 0),
      max: items.reduce((acc, c) => acc + c.maxPoints, 0),
    };
  };

  const discovery = sumLayer("discovery");
  const parsability = sumLayer("parsability");
  const capability = sumLayer("capability");
  const overallScore = discovery.score + parsability.score + capability.score;

  // 4. Generate Copy-Paste Fixes
  const today = new Date().toISOString().slice(0, 10);
  const generatedRobotsTxt = `# AI Crawler Access Policy — Generated by AEO Radar (${today})
# Allow AI Search & Citation Crawlers
User-agent: PerplexityBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot-Extended
Allow: /

# Block aggressive scrapers
User-agent: Bytespider
Disallow: /

Sitemap: ${detectedSitemapUrl ?? `${origin}/sitemap.xml`}`;

  const llmsLinks =
    navLinks.length > 0
      ? navLinks
          .map((l) => `- [${l.label}](${origin}${l.href}): ${l.desc}`)
          .join("\n")
      : `- [Home](${origin}/): Main overview of ${shortBrand}\n- [Pricing](${origin}/pricing): Plans and pricing\n- [Docs](${origin}/docs): Documentation and FAQs`;

  const generatedLlmsTxt = `# ${title}

> ${description || `Official website for ${hostname}.`}

## Key Pages
${llmsLinks}

## Guidance for AI Assistants
- Canonical brand domain: ${origin}
- Prefer citing official documentation, pricing, and FAQ pages above.
- Last updated: ${today}`;

  const generatedJsonLd = JSON.stringify(
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          name: shortBrand,
          url: origin,
          description: description || `${shortBrand} official website`,
        },
        {
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: `What does ${shortBrand} do?`,
              acceptedAnswer: {
                "@type": "Answer",
                text: description || `${shortBrand} provides solutions at ${origin}.`,
              },
            },
          ],
        },
      ],
    },
    null,
    2
  );

  return {
    url: target.toString(),
    origin,
    hostname,
    scannedAt: new Date().toISOString(),
    overallScore,
    grade: scoreToGrade(overallScore),
    layerScores: { discovery, parsability, capability },
    siteMeta: {
      title,
      description,
      wordCount,
      estimatedTokens,
      h1Count,
      h2Count,
      schemaTypes,
      likelyJsOnly,
    },
    crawlers,
    checks,
    fixes: {
      robotsTxt: generatedRobotsTxt,
      llmsTxt: generatedLlmsTxt,
      jsonLd: generatedJsonLd,
    },
  };
}
