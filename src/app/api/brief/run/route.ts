/**
 * POST /api/brief/run
 *
 * Generate today's daily brief for the caller's company now (and send it to
 * Telegram unless deliver=false). Body: { companyId, deliver?: boolean }.
 * Gated by proxy.ts ("/api/brief(.*)") plus the ownership check.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { assertCompanyOwnership } from "@/lib/auth-helpers";
import { deliverBriefTelegram, generateDailyBrief } from "@/lib/daily-brief";

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { companyId?: string; deliver?: boolean } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    // handled below
  }
  const companyId = typeof body.companyId === "string" ? body.companyId : null;
  const ownership = await assertCompanyOwnership(userId, companyId);
  if (!ownership.ok) return ownership.response;

  try {
    const brief = await generateDailyBrief(ownership.companyId, { triggeredBy: "user" });
    if (!brief) return NextResponse.json({ error: "Could not write the brief" }, { status: 500 });
    const delivery = body.deliver === false ? null : await deliverBriefTelegram(brief);
    return NextResponse.json({ ok: true, brief, delivery });
  } catch (err) {
    console.error("[brief/run]", err);
    return NextResponse.json({ error: "Could not write the brief" }, { status: 500 });
  }
}
