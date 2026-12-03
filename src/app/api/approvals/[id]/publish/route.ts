/**
 * POST /api/approvals/[id]/publish
 *
 * Retry executing an already-approved item whose push failed (or was never
 * attempted, or was left 'manual' before Typefully got connected). The
 * decision itself is not touched. Gated by proxy.ts plus ownership.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { assertCompanyOwnership } from "@/lib/auth-helpers";
import { getApproval } from "@/lib/approvals";
import { hasExecutor, publishApproval } from "@/lib/publish-approval";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const approval = await getApproval(id);
  if (!approval) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const ownership = await assertCompanyOwnership(userId, approval.companyId);
  if (!ownership.ok) return ownership.response;

  if (approval.status !== "approved") {
    return NextResponse.json({ error: "Only approved items can be published" }, { status: 409 });
  }
  if (!hasExecutor(approval.kind)) {
    return NextResponse.json({ error: `Nothing executes '${approval.kind}' yet` }, { status: 409 });
  }
  if (approval.publishStatus === "published") {
    return NextResponse.json({ error: "Already published" }, { status: 409 });
  }

  const publish = await publishApproval(approval);
  return NextResponse.json({ ok: publish?.status !== "failed", publish });
}
