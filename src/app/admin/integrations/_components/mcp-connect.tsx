"use client";

import { useState } from "react";
import { Button, Pill } from "../../_components/primitives";
import { useToast } from "../../_components/toast";

export interface McpKeyRow {
  id: string;
  name: string;
  suffix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

const TOOLS = [
  "list_agents",
  "get_agent_context",
  "run_agent",
  "list_approvals",
  "decide_approval",
  "submit_for_approval",
  "log_run",
  "search_memory",
  "remember",
  "record_lesson",
  "get_daily_brief",
  "write_daily_brief",
];

function claudeCommand(url: string, key: string): string {
  return `claude mcp add --transport http autonomous ${url} --header "Authorization: Bearer ${key}"`;
}

function codexBlock(url: string): string {
  return `[mcp_servers.autonomous]\nurl = "${url}"\nbearer_token_env_var = "AUTONOMOUS_API_KEY"`;
}

function Snippet({ label, text }: { label: string; text: string }) {
  const { toast } = useToast();
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied", body: label, tone: "success" });
    } catch {
      toast({ title: "Could not copy", body: "Select the text and copy it by hand.", tone: "warning" });
    }
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">{label}</span>
        <button type="button" onClick={copy} className="text-[12px] text-neutral-500 hover:text-primary transition-colors">
          Copy
        </button>
      </div>
      <pre className="text-[12px] leading-relaxed font-[family-name:var(--font-mono)] bg-neutral-50 border border-neutral-200/80 rounded-md px-3 py-2.5 overflow-x-auto whitespace-pre-wrap break-all text-neutral-800">
        {text}
      </pre>
    </div>
  );
}

/**
 * "Claude Code & Codex": create the workspace key and show the two exact
 * snippets to connect. The key is shown once; after that only its suffix.
 */
export function McpConnect({ companyId, mcpUrl, initialKeys }: { companyId: string; mcpUrl: string; initialKeys: McpKeyRow[] }) {
  const [keys, setKeys] = useState<McpKeyRow[]>(initialKeys);
  const [name, setName] = useState("Claude Code");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  async function refresh() {
    const res = await fetch(`/api/keys?companyId=${encodeURIComponent(companyId)}`);
    if (!res.ok) return;
    const rows = (await res.json()) as Array<{ id: string; name: string; key_prefix: string; last_used_at: string | null; created_at: string }>;
    setKeys(rows.map((r) => ({ id: r.id, name: r.name, suffix: r.key_prefix.slice(-6), lastUsedAt: r.last_used_at, createdAt: r.created_at })));
  }

  async function create() {
    setBusy(true);
    try {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, name: name.trim() || "Claude Code" }),
      });
      const data = (await res.json()) as { key?: string; error?: string };
      if (!res.ok || !data.key) {
        toast({ title: "Could not create the key", body: data.error ?? `HTTP ${res.status}`, tone: "danger" });
        return;
      }
      setNewKey(data.key);
      await refresh();
    } catch (err) {
      toast({ title: "Could not create the key", body: err instanceof Error ? err.message : "Network error", tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  async function revoke(keyId: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/keys", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, keyId }),
      });
      if (!res.ok) {
        toast({ title: "Could not revoke", body: `HTTP ${res.status}`, tone: "danger" });
        return;
      }
      toast({ title: "Key revoked", body: "Any client using it is disconnected.", tone: "info" });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="flex flex-col gap-6 p-6 rounded-lg border bg-white border-neutral-200/80">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">MCP server</span>
          <h3 className="font-[family-name:var(--font-serif)] text-[22px] tracking-tight leading-none text-primary mt-1.5">Claude Code &amp; Codex</h3>
        </div>
        {keys.length > 0 ? <Pill tone="success">{keys.length} key{keys.length === 1 ? "" : "s"}</Pill> : <Pill tone="neutral">Not connected</Pill>}
      </div>

      <p className="text-[13px] text-neutral-600 leading-relaxed">
        Connect once and the agents are available inside Claude Code or Codex with their own context, memory and connectors. Type{" "}
        <code className="font-[family-name:var(--font-mono)] text-[12px]">/mcp__autonomous__act_as marketing</code> in Claude Code to work as the
        Marketing agent, or ask it to <code className="font-[family-name:var(--font-mono)] text-[12px]">run_agent</code> for several roles at once.
        Everything still lands in Approvals.
      </p>

      {newKey ? (
        <div className="flex flex-col gap-4 p-4 rounded-md border border-accent/40 bg-[rgba(212,168,83,0.06)]">
          <p className="text-[13px] text-neutral-800">
            <strong>Save this key now.</strong> It is shown once. Anyone holding it can act in this workspace, so treat it like a password.
          </p>
          <Snippet label="Your key" text={newKey} />
          <Snippet label="Claude Code · run in a terminal" text={claudeCommand(mcpUrl, newKey)} />
          <Snippet label="Codex · add to ~/.codex/config.toml" text={codexBlock(mcpUrl)} />
          <Snippet label="Codex · in the shell that starts Codex" text={`export AUTONOMOUS_API_KEY="${newKey}"`} />
          <div>
            <Button size="sm" variant="outline" onClick={() => setNewKey(null)}>
              I have saved it
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">Key name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Claude Code on my laptop"
              className="text-[13.5px] px-3 py-2 rounded-md border border-neutral-200/80 bg-white focus:outline-none focus:border-accent"
            />
          </label>
          <div>
            <Button size="sm" onClick={create} disabled={busy}>
              {busy ? "Creating…" : keys.length ? "Create another key" : "Create key and connect"}
            </Button>
          </div>
        </div>
      )}

      {keys.length > 0 && (
        <ul className="divide-y divide-neutral-200/60 border-t border-neutral-200/60">
          {keys.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-3 py-3">
              <div className="flex flex-col min-w-0">
                <span className="text-[13.5px] text-primary truncate">{k.name}</span>
                <span className="text-[11.5px] text-neutral-500 font-[family-name:var(--font-mono)]">
                  ta_live_…{k.suffix}
                  {k.lastUsedAt ? ` · last used ${new Date(k.lastUsedAt).toLocaleDateString("en-IN")}` : " · never used"}
                </span>
              </div>
              <Button size="sm" variant="ghost" onClick={() => revoke(k.id)} disabled={busy}>
                Revoke
              </Button>
            </li>
          ))}
        </ul>
      )}

      <details className="text-[12.5px] text-neutral-600">
        <summary className="cursor-pointer text-neutral-700">What the server exposes</summary>
        <div className="mt-3 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            {TOOLS.map((t) => (
              <code key={t} className="font-[family-name:var(--font-mono)] text-[11.5px] px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700">
                {t}
              </code>
            ))}
          </div>
          <p>
            Prompt <code className="font-[family-name:var(--font-mono)]">act_as(role)</code> loads a role's context pack. Resources{" "}
            <code className="font-[family-name:var(--font-mono)]">autonomous://agents</code>,{" "}
            <code className="font-[family-name:var(--font-mono)]">autonomous://agents/&#123;role&#125;/context</code> and{" "}
            <code className="font-[family-name:var(--font-mono)]">autonomous://brief/latest</code>. Endpoint{" "}
            <code className="font-[family-name:var(--font-mono)]">{mcpUrl}</code>.
          </p>
        </div>
      </details>
    </article>
  );
}
