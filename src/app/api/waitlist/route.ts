import { NextResponse } from "next/server";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface WaitlistPayload {
  email?: string;
  domain?: string;
  plan?: string;
  billing?: string;
  score?: number;
}

export async function POST(request: Request) {
  try {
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

    const record = {
      email,
      domain: domain || null,
      plan,
      billing,
      score,
      createdAt: new Date().toISOString(),
    };

    try {
      const dataDir = path.join(process.cwd(), "data");
      await mkdir(dataDir, { recursive: true });
      await appendFile(
        path.join(dataDir, "waitlist.jsonl"),
        `${JSON.stringify(record)}\n`,
        "utf8"
      );
    } catch {
      // Read-only serverless environments (e.g. Vercel) fall back to structured logging
      console.info("[AEO Radar Lead]", JSON.stringify(record));
    }

    return NextResponse.json(
      {
        ok: true,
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
