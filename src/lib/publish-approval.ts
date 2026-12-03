/**
 * Execute an approved item — MVP+1, the first real external action.
 *
 * The founder's approval IS the permission (Soma rule: nothing external
 * without a yes; after the yes, do it). Today the only executor is
 * social_post → Typefully. Every other kind is left alone (no publish state).
 *
 * Outcomes (recorded on the approval row, never thrown to the caller):
 *   published — Typefully accepted it; publishRef has the draft id and URL
 *   manual    — approved, but Typefully can't post this channel (Instagram)
 *               or Typefully isn't connected; the founder posts the copy by hand
 *   failed    — Typefully call failed; publishError explains; retryable
 */

import type { Approval, PublishStatus } from "./approvals";
import { recordPublishResult } from "./approvals";
import {
  composePostText,
  createDraft,
  getTypefullyConfigForCompany,
  isTypefullyPlatform,
  touchTypefully,
  TypefullyError,
  type TypefullyConfig,
} from "./typefully";

export interface PublishOutcome {
  status: PublishStatus;
  message: string;
  ref?: Record<string, unknown>;
}

/** Kinds that have an executor. Everything else is decision-only. */
export function hasExecutor(kind: string): boolean {
  return kind === "social_post";
}

/**
 * Decide what to do with an approved social post given the tenant's Typefully
 * connection. Pure; tested. `null` config means "not connected".
 */
export function planSocialPublish(
  approval: Pick<Approval, "payload" | "kind">,
  cfg: TypefullyConfig | null
): { action: "typefully"; platform: string } | { action: "manual"; message: string } {
  const channel = String(approval.payload?.channel ?? "instagram").toLowerCase();
  if (!cfg) {
    return {
      action: "manual",
      message: "Approved. Typefully is not connected yet, so post this copy by hand (connect it under Integrations).",
    };
  }
  if (!isTypefullyPlatform(channel)) {
    return {
      action: "manual",
      message: `Approved. Typefully has no ${channel === "instagram" ? "Instagram" : channel} channel, so post this copy by hand.`,
    };
  }
  return { action: "typefully", platform: channel };
}

export async function publishApproval(approval: Approval): Promise<PublishOutcome | null> {
  if (approval.status !== "approved" || !hasExecutor(approval.kind)) return null;

  const cfg = await getTypefullyConfigForCompany(approval.companyId);
  const plan = planSocialPublish(approval, cfg);

  let outcome: PublishOutcome;
  if (plan.action === "manual") {
    outcome = { status: "manual", message: plan.message };
  } else {
    try {
      const hashtags = Array.isArray(approval.payload?.hashtags)
        ? (approval.payload!.hashtags as unknown[]).map(String)
        : [];
      const draft = await createDraft(cfg!, {
        platform: plan.platform as Parameters<typeof createDraft>[1]["platform"],
        posts: [composePostText(approval.body, hashtags)],
        title: approval.title,
      });
      await touchTypefully(approval.companyId);
      const verb =
        cfg!.mode === "now" ? "Publishing now via Typefully" : cfg!.mode === "next-free-slot" ? "Scheduled in Typefully's next free slot" : "Saved as a Typefully draft";
      outcome = {
        status: "published",
        message: verb,
        ref: {
          provider: "typefully",
          draftId: draft.id,
          status: draft.status,
          publishState: draft.publishState,
          privateUrl: draft.privateUrl,
          scheduledDate: draft.scheduledDate,
          mode: cfg!.mode,
          socialSetId: cfg!.socialSetId,
        },
      };
    } catch (err) {
      const message = err instanceof TypefullyError ? err.message : err instanceof Error ? err.message : "Unknown error";
      outcome = { status: "failed", message: `Typefully push failed: ${message}` };
    }
  }

  try {
    await recordPublishResult({
      id: approval.id,
      companyId: approval.companyId,
      status: outcome.status,
      ref: outcome.ref,
      error: outcome.status === "failed" ? outcome.message : undefined,
    });
  } catch (err) {
    console.warn("[publish-approval] could not record publish result:", err);
  }
  return outcome;
}
