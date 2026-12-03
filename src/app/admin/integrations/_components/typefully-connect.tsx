"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Pill, StatusDot } from "../../_components/primitives";
import { useToast } from "../../_components/toast";

type Mode = "draft" | "next-free-slot" | "now";

export interface TypefullyState {
  connected: boolean;
  socialSetName?: string | null;
  socialSetId?: number | null;
  mode?: Mode;
}

const MODE_LABEL: Record<Mode, { label: string; help: string }> = {
  draft: {
    label: "Save as Typefully draft",
    help: "Approved posts land in your Typefully drafts. You schedule them there.",
  },
  "next-free-slot": {
    label: "Schedule in next free slot",
    help: "Approved posts go straight into your Typefully queue. Needs a key with publish access.",
  },
  now: {
    label: "Publish immediately",
    help: "Approved posts go live the moment you approve them. Needs a key with publish access.",
  },
};

/**
 * Connect the workspace's Typefully account. The key is sent once to our API,
 * verified against Typefully, stored encrypted, and never shown again.
 */
export function TypefullyConnect({ companyId, initial }: { companyId: string; initial: TypefullyState }) {
  const [state, setState] = useState<TypefullyState>(initial);
  const [apiKey, setApiKey] = useState("");
  const [mode, setMode] = useState<Mode>(initial.mode ?? "draft");
  const [choices, setChoices] = useState<Array<{ id: number; name: string }> | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(!initial.connected);
  const { toast } = useToast();
  const router = useRouter();

  async function call(method: "POST" | "PATCH" | "DELETE", body: Record<string, unknown>) {
    const res = await fetch("/api/typefully/connect", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyId, ...body }),
    });
    const data = (await res.json()) as Record<string, unknown> & { error?: string };
    if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
    return data;
  }

  async function connect() {
    if (!apiKey.trim()) return;
    setBusy(true);
    try {
      const data = await call("POST", { apiKey: apiKey.trim(), mode, socialSetId: chosen ?? undefined });
      if (data.needsChoice) {
        setChoices(data.socialSets as Array<{ id: number; name: string }>);
        toast({ title: "Which account?", body: "This Typefully key has several social sets. Pick one.", tone: "info" });
        return;
      }
      setState({
        connected: true,
        socialSetName: data.socialSetName as string,
        socialSetId: data.socialSetId as number,
        mode: data.mode as Mode,
      });
      setApiKey("");
      setChoices(null);
      setEditing(false);
      toast({ title: "Typefully connected", body: `Approved X posts will now go to ${data.socialSetName as string}.`, tone: "success" });
      router.refresh();
    } catch (err) {
      toast({ title: "Could not connect", body: err instanceof Error ? err.message : "Network error", tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  async function changeMode(next: Mode) {
    setMode(next);
    if (!state.connected) return;
    setBusy(true);
    try {
      await call("PATCH", { mode: next });
      setState((s) => ({ ...s, mode: next }));
      toast({ title: "Updated", body: MODE_LABEL[next].label, tone: "success" });
    } catch (err) {
      toast({ title: "Could not update", body: err instanceof Error ? err.message : "Network error", tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    if (!confirm("Disconnect Typefully? Approved posts will need to be posted by hand until you reconnect.")) return;
    setBusy(true);
    try {
      await call("DELETE", {});
      setState({ connected: false });
      setEditing(true);
      toast({ title: "Typefully disconnected", tone: "warning" });
      router.refresh();
    } catch (err) {
      toast({ title: "Could not disconnect", body: err instanceof Error ? err.message : "Network error", tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="flex flex-col gap-5 p-6 rounded-lg border bg-white border-neutral-200/80">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">Publishing · X</span>
          <h3 className="font-[family-name:var(--font-serif)] text-[22px] tracking-tight leading-none text-primary mt-1.5">
            Typefully
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {state.connected ? <Pill tone="success">Connected</Pill> : <Pill tone="neutral">Not connected</Pill>}
          <StatusDot tone={state.connected ? "success" : "neutral"} live={state.connected} />
        </div>
      </div>

      <p className="text-[13px] text-neutral-600 leading-relaxed">
        When you approve an X post, it is pushed to this Typefully account. Instagram has no Typefully channel; those
        approved posts stay in your Decided list as copy to post by hand.
      </p>

      {state.connected && !editing && (
        <div className="flex flex-col gap-3 pt-4 border-t border-neutral-200/60">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">Account</span>
              <span className="text-[14px] text-primary">{state.socialSetName ?? `Set ${state.socialSetId}`}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">On approve</span>
              <select
                value={state.mode ?? "draft"}
                onChange={(e) => changeMode(e.target.value as Mode)}
                disabled={busy}
                className="text-[13px] px-2 py-1.5 rounded-md border border-neutral-300 bg-white text-primary"
              >
                {(Object.keys(MODE_LABEL) as Mode[]).map((m) => (
                  <option key={m} value={m}>
                    {MODE_LABEL[m].label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-[12px] text-neutral-500">{MODE_LABEL[state.mode ?? "draft"].help}</p>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)} disabled={busy}>
              Replace key
            </Button>
            <Button variant="outline" size="sm" onClick={disconnect} disabled={busy}>
              Disconnect
            </Button>
          </div>
        </div>
      )}

      {editing && (
        <div className="flex flex-col gap-3 pt-4 border-t border-neutral-200/60">
          <label className="flex flex-col gap-1.5">
            <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">Typefully API key (v2)</span>
            <input
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Typefully → Settings → API → Create new API key"
              className="text-[13px] px-3 py-2 rounded-md border border-neutral-300 bg-white text-primary placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none font-[family-name:var(--font-mono)]"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">On approve</span>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
              className="text-[13px] px-2 py-1.5 rounded-md border border-neutral-300 bg-white text-primary"
            >
              {(Object.keys(MODE_LABEL) as Mode[]).map((m) => (
                <option key={m} value={m}>
                  {MODE_LABEL[m].label}
                </option>
              ))}
            </select>
            <span className="text-[12px] text-neutral-500">{MODE_LABEL[mode].help}</span>
          </label>
          {choices && (
            <label className="flex flex-col gap-1.5">
              <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">Which account?</span>
              <select
                value={chosen ?? ""}
                onChange={(e) => setChosen(Number(e.target.value))}
                className="text-[13px] px-2 py-1.5 rounded-md border border-neutral-300 bg-white text-primary"
              >
                <option value="" disabled>
                  Pick a social set
                </option>
                {choices.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="flex gap-2 justify-end">
            {state.connected && (
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={busy}>
                Cancel
              </Button>
            )}
            <Button size="sm" onClick={connect} disabled={busy || !apiKey.trim() || (choices !== null && chosen === null)}>
              {busy ? "Checking…" : state.connected ? "Save new key" : "Connect"}
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}
