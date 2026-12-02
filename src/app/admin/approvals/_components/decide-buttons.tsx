"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../../_components/primitives";
import { CheckIcon, XIcon } from "../../_components/icons";
import { useToast } from "../../_components/toast";

/**
 * Approve / Reject for one inbox item. Reject asks for a short note first;
 * the note becomes a lesson the agent reads before its next run.
 */
export function DecideButtons({ id, size = "sm" }: { id: string; size?: "sm" | "md" }) {
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const { toast } = useToast();
  const router = useRouter();

  async function decide(decision: "approved" | "rejected") {
    setBusy(true);
    try {
      const res = await fetch(`/api/approvals/${encodeURIComponent(id)}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: decision === "rejected" ? note : undefined }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({ title: "Could not record decision", body: data.error ?? `HTTP ${res.status}`, tone: "danger" });
        return;
      }
      toast({
        title: decision === "approved" ? "Approved" : "Rejected",
        body: decision === "approved" ? "Recorded. The agent will keep this angle." : "Recorded as a lesson for the agent.",
        tone: decision === "approved" ? "success" : "warning",
      });
      setRejecting(false);
      setNote("");
      router.refresh();
    } catch (err) {
      toast({ title: "Could not record decision", body: err instanceof Error ? err.message : "Network error", tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  if (rejecting) {
    return (
      <div className="flex flex-col gap-2 w-full">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What's wrong with it? (optional, becomes a lesson)"
          rows={2}
          className="w-full text-[13px] px-3 py-2 rounded-md border border-neutral-300 bg-white text-primary placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none"
        />
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={() => setRejecting(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="outline" size="sm" onClick={() => decide("rejected")} disabled={busy}>
            <XIcon className="w-3.5 h-3.5" />
            {busy ? "Saving…" : "Confirm reject"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <Button variant="outline" size={size} onClick={() => setRejecting(true)} disabled={busy} title="Reject with a note">
        <XIcon className={size === "md" ? "w-4 h-4" : "w-3.5 h-3.5"} />
        Reject
      </Button>
      <Button size={size} onClick={() => decide("approved")} disabled={busy} title="Approve this draft">
        <CheckIcon className={size === "md" ? "w-4 h-4" : "w-3.5 h-3.5"} />
        {busy ? "Saving…" : "Approve"}
      </Button>
    </div>
  );
}
