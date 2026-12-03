"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../../../_components/primitives";
import { PlayIcon } from "../../../_components/icons";
import { useToast } from "../../../_components/toast";

interface RunResponse {
  runId: string | null;
  drafts: number;
  summary: string;
  model: string;
  error?: string;
}

/** Starts a real agent run; drafts land in the approvals inbox. */
export function RunNowButton({ agentId, disabled }: { agentId: string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function run() {
    setBusy(true);
    try {
      const res = await fetch(`/api/agents/${encodeURIComponent(agentId)}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as RunResponse;
      if (!res.ok) {
        toast({ title: "Run failed", body: data.error ?? `HTTP ${res.status}`, tone: "danger" });
        return;
      }
      toast({
        title:
          data.drafts > 0
            ? `${data.drafts} item${data.drafts === 1 ? "" : "s"} sent to Approvals`
            : "Run complete — nothing needs a decision",
        body: data.summary,
        tone: "success",
      });
      router.refresh();
    } catch (err) {
      toast({ title: "Run failed", body: err instanceof Error ? err.message : "Network error", tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button size="sm" onClick={run} disabled={busy || disabled} title="Run this agent now. Drafts go to Approvals; nothing is published.">
      <PlayIcon className="w-4 h-4" />
      {busy ? "Running…" : "Run now"}
    </Button>
  );
}
