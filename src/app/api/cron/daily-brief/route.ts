/**
 * GET|POST /api/cron/daily-brief
 *   Authorization: Bearer $CRON_SECRET   (or x-cron-secret: $CRON_SECRET)
 *   (x-internal-secret: $INTERNAL_SECRET also accepted)
 *
 * Writes today's brief for every workspace that has agents and sends it to
 * the founder's Telegram. Idempotent per local day: a workspace that already
 * has today's brief is skipped unless ?force=1 (then it is rewritten). A brief
 * that exists but was never delivered is delivered.
 *
 * Schedule: once a day at the founder's morning, e.g. 06:00 IST = 00:30 UTC
 * (`30 0 * * *`) via Railway cron. Query: ?dryRun=1 to compute without saving
 * is not offered — generation is cheap and the record is the point.
 */

import { NextRequest, NextResponse } from "next/server";
import { safeEqual } from "@/lib/secure-compare";
import { deliverBriefTelegram, generateDailyBrief, getBriefForDate, localDate } from "@/lib/daily-brief";

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const bearer = auth?.startsWith("Bearer ") ? auth.slice("Bearer ".length) : null;
  const cronHeader = bearer ?? req.headers.get("x-cron-secret");
  if (cronHeader && process.env.CRON_SECRET && safeEqual(cronHeader, process.env.CRON_SECRET)) return true;
  const internal = req.headers.get("x-internal-secret");
  if (internal && process.env.INTERNAL_SECRET && safeEqual(internal, process.env.INTERNAL_SECRET)) return true;
  return false;
}

async function companiesWithAgents(): Promise<Array<{ id: string; name: string }>> {
  if (!process.env.DATABASE_URL) return [];
  const { sql } = await import("@/lib/db-postgres");
  return (await sql`
    SELECT DISTINCT c.id, c.name FROM companies c
    JOIN agents a ON a.company_id = c.id
    ORDER BY c.name
  `) as Array<{ id: string; name: string }>;
}

async function run(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const force = req.nextUrl.searchParams.get("force") === "1";
  const today = localDate(new Date());

  const companies = await companiesWithAgents();
  const result = {
    forDate: today,
    scanned: companies.length,
    written: 0,
    delivered: 0,
    skipped: [] as Array<{ companyId: string; reason: string }>,
    details: [] as Array<{ companyId: string; name: string; written: boolean; sent: number; reason?: string }>,
  };

  for (const c of companies) {
    try {
      let brief = force ? null : await getBriefForDate(c.id, today);
      let written = false;
      if (!brief) {
        brief = await generateDailyBrief(c.id, { triggeredBy: "cron" });
        written = Boolean(brief);
        if (written) result.written++;
      }
      if (!brief) {
        result.skipped.push({ companyId: c.id, reason: "brief could not be written" });
        continue;
      }
      let sent = 0;
      let reason: string | undefined;
      if (!brief.telegramSentAt) {
        const d = await deliverBriefTelegram(brief);
        sent = d.sent;
        reason = d.reason;
        if (sent > 0) result.delivered++;
      } else {
        reason = "already delivered";
      }
      result.details.push({ companyId: c.id, name: c.name, written, sent, reason });
    } catch (err) {
      result.skipped.push({ companyId: c.id, reason: err instanceof Error ? err.message : String(err) });
    }
  }

  return NextResponse.json(result);
}

export async function GET(request: NextRequest) {
  return run(request);
}
export async function POST(request: NextRequest) {
  return run(request);
}
