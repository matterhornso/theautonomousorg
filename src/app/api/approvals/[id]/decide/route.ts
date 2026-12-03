/**
 * POST /api/approvals/[id]/decide
 *
 * The MVP loop, step 4: the founder's yes or no. Records the decision on the
 * approval (scoped to the caller's company so a guessed id can't cross
 * tenants) and writes a lesson so the agent learns from it next run.
 *
 * Body: { decision: "approved" | "rejected"; note?: string }
 * Gated by proxy.ts ("/api/approvals(.*)") plus the ownership check below.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { assertCompanyOwnership } from "@/lib/auth-helpers";
import { getApproval, decideApproval } from "@/lib/approvals";
import { buildLessonsHelper } from "@/lib/lessons";
import { hasExecutor, publishApproval } from "@/lib/publish-approval";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const approval = await getApproval(id);
  if (!approval) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const ownership = await assertCompanyOwnership(userId, approval.companyId);
  if (!ownership.ok) return ownership.response;

  let body: { decision?: string; note?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    // handled below
  }
  const decision = body.decision === "approved" || body.decision === "rejected" ? body.decision : null;
  if (!decision) {
    return NextResponse.json({ error: "decision must be 'approved' or 'rejected'" }, { status: 400 });
  }
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : undefined;

  const updated = await decideApproval({
    id,
    companyId: approval.companyId,
    decision,
    note,
    decidedBy: userId,
    executable: hasExecutor(approval.kind),
  });
  if (!updated) {
    return NextResponse.json({ error: "Already decided" }, { status: 409 });
  }

  // MVP+1: the yes is the permission. Execute it (today: social_post →
  // Typefully). Failures are recorded on the row and retryable; they never
  // undo the decision.
  const publish = decision === "approved" ? await publishApproval(updated) : null;

  // The closed loop: every founder decision becomes a lesson the agent reads
  // before its next run.
  if (approval.agentId) {
    try {
      await buildLessonsHelper({ firmId: approval.companyId, agentId: approval.agentId }).write({
        agentId: approval.agentId,
        runId: approval.runId ?? `apr_${id}`,
        taskDescription: `${approval.kind}: ${approval.title}`,
        outputAccepted: decision,
        modificationDetail: decision === "rejected" ? note ?? "Rejected by the founder" : note,
        selfCritique:
          decision === "approved"
            ? "The founder approved this as drafted. Keep this angle and tone."
            : "The founder rejected this. Avoid this angle or wording next time.",
      });
    } catch (err) {
      console.warn("[approvals/decide] lesson write failed:", err);
    }
  }

  return NextResponse.json({ ok: true, approval: updated, publish });
}
