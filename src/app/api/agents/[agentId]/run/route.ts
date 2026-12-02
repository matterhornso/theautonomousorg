/**
 * POST /api/agents/[agentId]/run
 *
 * The MVP loop, step 2 + 3: run an agent for real.
 *   1. Load the agent and confirm the caller owns its company.
 *   2. Build the prompt from the agent's own brain: system prompt, company
 *      context, key/value memory, and the founder's recent lessons.
 *   3. Call the model (BYOM-aware via llm-router), persist the run to
 *      agent_runs, and turn each drafted post into a PENDING approval the
 *      founder decides in /admin/approvals. Nothing is published here.
 *
 * Body (all optional): { job?: string; count?: number }
 * Gated by proxy.ts ("/api/agents(.*)") plus the ownership check below.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getAgent, getMemory } from "@/lib/db";
import { assertCompanyOwnership } from "@/lib/auth-helpers";
import { createCompletion } from "@/lib/llm-router";
import { createAgentRun, completeAgentRun } from "@/lib/agent-runs";
import { createApprovals } from "@/lib/approvals";
import { buildLessonsHelper } from "@/lib/lessons";
import { buildDraftJobPrompt, parseDraftBatch } from "@/lib/social-drafts";

const DEFAULT_JOB =
  "Draft this week's social posts for the brand. Mix the channels. Lead with what is true right now (the current campaign) and keep every claim inside the brand rules.";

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
  const companyId = agent.company_id;

  let body: { job?: string; count?: number } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    // empty body is fine
  }
  const job = (body.job ?? DEFAULT_JOB).toString().slice(0, 2000);
  const count = Math.min(Math.max(Number(body.count) || 5, 1), 10);

  // ── The agent's brain ──────────────────────────────────────────────────
  const memory = await getMemory(agentId).catch(() => []);
  const lessons = await buildLessonsHelper({ firmId: companyId, agentId })
    .readRecent({ limit: 8 })
    .catch(() => []);

  const memoryBlock =
    memory.length > 0
      ? memory.map((m) => `- ${m.key}: ${m.value}`).join("\n")
      : "(no memory entries yet)";
  const lessonsBlock =
    lessons.length > 0
      ? lessons
          .map((l) => {
            const note = [l.modificationDetail, l.selfCritique].filter(Boolean).join(" · ");
            return `- [${l.outputAccepted}] ${l.taskDescription}${note ? ` — ${note}` : ""}`;
          })
          .join("\n")
      : "(no founder feedback yet)";

  const system = [
    agent.system_prompt,
    "",
    "## Company context",
    agent.company_context ?? "(none)",
    "",
    "## What you remember",
    memoryBlock,
    "",
    "## What the founder has told you about past work (lessons)",
    lessonsBlock,
    "",
    "You draft. A human approves before anything is published. Never claim something was sent or live.",
  ].join("\n");

  // ── Persist the run, then call the model ───────────────────────────────
  const run = await createAgentRun({
    companyId,
    agentRole: agent.role,
    agentId,
    triggeredBy: "user",
    triggerDetail: "Run now from the agent page",
    input: { job, count },
  });

  try {
    const completion = await createCompletion(companyId, {
      system,
      messages: [{ role: "user", content: buildDraftJobPrompt(job, count) }],
      maxTokens: 2000,
    });

    const batch = parseDraftBatch(completion.text);

    const approvals = await createApprovals(
      batch.posts.map((p, i) => ({
        companyId,
        agentId,
        agentRole: agent.role,
        runId: run?.id,
        kind: "social_post",
        title: `${p.channel === "x" ? "X" : p.channel === "linkedin" ? "LinkedIn" : "Instagram"} post ${i + 1} of ${batch.posts.length}`,
        body: p.text,
        payload: { channel: p.channel, hashtags: p.hashtags },
      }))
    );

    if (run) {
      await completeAgentRun(run.id, {
        status: approvals.length > 0 ? "awaiting_approval" : "completed",
        output: { summary: batch.summary, posts: batch.posts, raw: completion.text },
        modelUsed: completion.model,
        provider: completion.provider,
        tokensIn: completion.usage.input_tokens,
        tokensOut: completion.usage.output_tokens,
        summary: `${batch.posts.length} draft post${batch.posts.length === 1 ? "" : "s"} sent to approvals — ${batch.summary}`,
      });
    }

    return NextResponse.json({
      runId: run?.id ?? null,
      drafts: approvals.length,
      summary: batch.summary,
      model: completion.model,
    });
  } catch (err) {
    console.error("[agents/run] failed:", err);
    if (run) {
      await completeAgentRun(run.id, {
        status: "failed",
        errorDetail: err instanceof Error ? err.message : "unknown error",
        summary: "Run failed before producing drafts",
      }).catch(() => {});
    }
    return NextResponse.json(
      { error: "The run failed. Check that a model API key is configured for this workspace." },
      { status: 500 }
    );
  }
}
