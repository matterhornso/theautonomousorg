"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./primitives";
import { SparkleIcon } from "./icons";
import { useToast } from "./toast";

/** Write today's brief now (CEO agent) and send it to Telegram. */
export function BriefButton({ companyId, hasBrief }: { companyId: string; hasBrief: boolean }) {
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function run() {
    setBusy(true);
    try {
      const res = await fetch("/api/brief/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId }),
      });
      const data = (await res.json()) as {
        error?: string;
        brief?: { headline: string; llmRan: boolean };
        delivery?: { sent: number; reason?: string } | null;
      };
      if (!res.ok) {
        toast({ title: "Could not write the brief", body: data.error ?? `HTTP ${res.status}`, tone: "danger" });
        return;
      }
      const sent = data.delivery?.sent ?? 0;
      toast({
        title: sent > 0 ? `Brief written and sent to Telegram` : "Brief written",
        body: sent > 0 ? data.brief?.headline : data.delivery?.reason ?? data.brief?.headline,
        tone: sent > 0 ? "success" : "info",
      });
      router.refresh();
    } catch (err) {
      toast({ title: "Could not write the brief", body: err instanceof Error ? err.message : "Network error", tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button size="sm" variant={hasBrief ? "outline" : "primary"} onClick={run} disabled={busy}>
      <SparkleIcon className="w-4 h-4" />
      {busy ? "Writing…" : hasBrief ? "Rewrite today's brief" : "Write today's brief"}
    </Button>
  );
}
