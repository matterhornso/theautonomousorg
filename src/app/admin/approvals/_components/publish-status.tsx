"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Pill } from "../../_components/primitives";
import { ResetIcon } from "../../_components/icons";
import { useToast } from "../../_components/toast";

type PublishStatus = "pending" | "published" | "manual" | "failed";

/**
 * What happened after the founder's yes, shown in the Decided log.
 * Failed / not-yet-attempted items get a Retry that calls the publish route.
 */
export function PublishStatusCell({
  id,
  status,
  url,
  error,
  mode,
}: {
  id: string;
  status?: PublishStatus;
  url?: string;
  error?: string;
  mode?: string;
}) {
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  if (!status) return null;

  async function retry() {
    setBusy(true);
    try {
      const res = await fetch(`/api/approvals/${encodeURIComponent(id)}/publish`, { method: "POST" });
      const data = (await res.json()) as { error?: string; publish?: { status: PublishStatus; message: string } };
      if (!res.ok) {
        toast({ title: "Could not publish", body: data.error ?? `HTTP ${res.status}`, tone: "danger" });
        return;
      }
      toast({
        title: data.publish?.status === "published" ? "Pushed to Typefully" : data.publish?.status === "failed" ? "Still failing" : "Post by hand",
        body: data.publish?.message,
        tone: data.publish?.status === "published" ? "success" : data.publish?.status === "failed" ? "danger" : "info",
      });
      router.refresh();
    } catch (err) {
      toast({ title: "Could not publish", body: err instanceof Error ? err.message : "Network error", tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  if (status === "published") {
    const label = mode === "now" ? "Published via Typefully" : mode === "next-free-slot" ? "Scheduled in Typefully" : "Typefully draft";
    return url ? (
      <a href={url} target="_blank" rel="noreferrer" className="inline-flex" title="Open in Typefully">
        <Pill tone="success">{label} ↗</Pill>
      </a>
    ) : (
      <Pill tone="success">{label}</Pill>
    );
  }
  if (status === "manual") {
    return (
      <span className="inline-flex items-center gap-2">
        <Pill tone="neutral">Post by hand</Pill>
        <Button variant="ghost" size="sm" onClick={retry} disabled={busy} title="Try pushing to Typefully again">
          <ResetIcon className="w-3.5 h-3.5" />
        </Button>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2" title={error}>
      <Pill tone={status === "failed" ? "danger" : "warning"}>{status === "failed" ? "Push failed" : "Not pushed yet"}</Pill>
      <Button variant="outline" size="sm" onClick={retry} disabled={busy}>
        <ResetIcon className="w-3.5 h-3.5" />
        {busy ? "Retrying…" : "Retry"}
      </Button>
    </span>
  );
}
