/**
 * POST /api/agents/[agentId]/run
 *
 * The Run button. Loads the agent, confirms the caller owns its company, and
 * hands off to the one run path every role shares (src/lib/run-agent.ts):
 * standard spec + tenant brain → model → reviewable work → approvals.
 * Nothing is published here.
 *
 * Body (all optional): { job?: string; task?: string; count?: number }
 * Gated by proxy.ts ("/api/agents(.*)") plus the ownership check below.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getAgent } from "@/lib/db";
import { assertCompanyOwnership } from "@/lib/auth-helpers";
import { runAgentJob, defaultRunDeps } from "@/lib/run-agent";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ agentId: string }> }
) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { agentId } = await params;
  const agent = await getAgent(agentId);
  if (!agent) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const ownership = await assertCompanyOwnership(userId, agent.company_id);
  if (!ownership.ok) return ownership.response;

  let body: { job?: string; task?: string; count?: number } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    // empty body is fine
  }
  const task = typeof body.task === "string" ? body.task : typeof body.job === "string" ? body.job : undefined;

  const result = await runAgentJob(
    {
      companyId: agent.company_id,
      agent,
      task,
      count: body.count,
      triggeredBy: "user",
      triggerDetail: "Run now from the agent page",
    },
    await defaultRunDeps()
  );

  if (result.status === "failed") {
    console.error("[agents/run] failed:", result.error);
    return NextResponse.json(
      { error: "The run failed. Check that a model API key is configured for this workspace.", runId: result.runId },
      { status: 500 }
    );
  }

  return NextResponse.json({
    runId: result.runId,
    drafts: result.approvals.length,
    findings: result.findings.length,
    summary: result.summary,
    model: result.model,
  });
}
