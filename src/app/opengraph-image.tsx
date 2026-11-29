import { ImageResponse } from "next/og";

export const alt = "AEO Radar — Precision AI Search & Citation Diagnostics";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#06080d",
          backgroundImage:
            "radial-gradient(circle at 50% 0%, rgba(45, 212, 191, 0.22), transparent 60%)",
          padding: "64px 72px",
          color: "#f4f6fa",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                backgroundColor: "rgba(45, 212, 191, 0.14)",
                border: "1px solid rgba(45, 212, 191, 0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#2dd4bf",
              }}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#2dd4bf" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="4" />
                <path d="M12 12 L19 5" />
              </svg>
            </div>
            <span style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              AEO Radar
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "10px 20px",
              borderRadius: "999px",
              border: "1px solid rgba(45, 212, 191, 0.35)",
              backgroundColor: "rgba(13, 17, 26, 0.9)",
              color: "#99f6e4",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            Live Technical AEO Audit
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>See what AI search sees</span>
            <span style={{ color: "#2dd4bf" }}>before it cites your rival.</span>
          </div>
          <div style={{ fontSize: "26px", color: "#cbd5e1", lineHeight: 1.4 }}>
            Audit robots.txt AI crawlers, /llms.txt, no-JS HTML, token budget, and download
            ready-to-deploy Fix Packs in 4 seconds.
          </div>
        </div>

        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
          {[
            "ChatGPT · OAI-SearchBot",
            "Perplexity · PerplexityBot",
            "Claude · ClaudeBot",
            "Gemini · Google-Extended",
          ].map((label) => (
            <div
              key={label}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                backgroundColor: "#0d111a",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#e2e8f0",
                fontSize: "18px",
                fontWeight: 600,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
