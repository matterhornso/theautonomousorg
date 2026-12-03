/**
 * The context pack: everything an agent needs to act as itself.
 *
 *   standard spec (standard-agents.ts)  +  the tenant's brain  =  context pack
 *
 * The same pack is used whether the platform runs the agent (run-agent.ts)
 * or Claude Code / Codex does the work locally after `act_as` (mcp-server.ts).
 * That is the point: one definition of "the marketing agent", wherever it runs.
 *
 * Pure: takes already-loaded data, returns a structure and its Markdown.
 */

import type { StandardAgentSpec } from "./standard-agents";

export interface ContextPackInput {
  company: { id: string; name: string; url?: string | null; industry?: string | null; description?: string | null };
  agent: { id: string; role: string; systemPrompt: string; companyContext?: string | null; status?: string };
  spec: StandardAgentSpec | undefined;
  memory: Array<{ key: string; value: string }>;
  lessons: Array<{ taskDescription: string; outputAccepted: string; modificationDetail?: string; selfCritique?: string }>;
  pendingApprovals: Array<{ id: string; kind: string; title: string; ageHours: number }>;
  recentRuns: Array<{ id: string; status: string; summary?: string; startedAt: Date }>;
  /** Service names connected for this tenant (typefully, shopify, anthropic...). */
  connectedServices: string[];
  /** Other agents in the workspace, so the agent knows who to hand off to. */
  teammates: Array<{ role: string; status?: string }>;
  now?: Date;
}

export interface ContextPack {
  companyId: string;
  companyName: string;
  agentId: string;
  role: string;
  slug?: string;
  mandate?: string;
  connectors: { available: string[]; connected: string[]; missing: string[] };
  pendingCount: number;
  markdown: string;
}

function list(items: string[], empty = "(none)"): string {
  return items.length ? items.map((i) => `- ${i}`).join("\n") : `- ${empty}`;
}

function ago(from: Date, now: Date): string {
  const h = Math.max(0, Math.round((now.getTime() - from.getTime()) / 36e5));
  if (h < 1) return "under an hour ago";
  if (h < 48) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function buildContextPack(input: ContextPackInput): ContextPack {
  const now = input.now ?? new Date();
  const { company, agent, spec } = input;
  const available = spec?.connectors ?? [];
  const connectedSet = new Set(input.connectedServices.map((s) => s.toLowerCase()));
  const connected = available.filter((c) => connectedSet.has(c));
  const missing = available.filter((c) => !connectedSet.has(c));

  const md: string[] = [];
  md.push(`# You are the ${agent.role} agent for ${company.name}`);
  md.push("");
  if (spec) {
    md.push("## Mandate (standard for every D2C brand)");
    md.push(spec.mandate);
    md.push("");
    md.push("### You own");
    md.push(list(spec.owns));
    md.push("");
    md.push("### You produce");
    md.push(list(spec.produces));
    md.push("");
    md.push("### Guardrails");
    md.push(list(spec.guardrails));
    md.push("");
  } else {
    md.push("## Mandate");
    md.push("(No standard spec for this role; follow the brand brief below.)");
    md.push("");
  }

  md.push(`## ${company.name}: the brand brief`);
  md.push(agent.systemPrompt.trim());
  if (agent.companyContext?.trim()) {
    md.push("");
    md.push(agent.companyContext.trim());
  }
  if (company.url || company.industry) {
    md.push("");
    md.push(`Company: ${company.name}${company.industry ? ` · ${company.industry}` : ""}${company.url ? ` · ${company.url}` : ""}`);
  }
  md.push("");

  md.push("## What you remember");
  md.push(list(input.memory.map((m) => `${m.key}: ${m.value}`), "no memory entries yet"));
  md.push("");

  md.push("## What the founder has told you about past work (lessons, newest first)");
  md.push(
    list(
      input.lessons.map((l) => {
        const note = [l.modificationDetail, l.selfCritique].filter(Boolean).join(" · ");
        return `[${l.outputAccepted}] ${l.taskDescription}${note ? ` — ${note}` : ""}`;
      }),
      "no founder feedback yet"
    )
  );
  md.push("");

  md.push("## Right now");
  md.push(`Pending your founder's decision (${input.pendingApprovals.length}):`);
  md.push(
    list(
      input.pendingApprovals.map((a) => `${a.kind} · "${a.title}" (waiting ${a.ageHours}h) · id ${a.id}`),
      "nothing waiting"
    )
  );
  md.push("");
  md.push("Your recent runs:");
  md.push(
    list(
      input.recentRuns.map((r) => `${ago(r.startedAt, now)} · ${r.status}${r.summary ? ` · ${r.summary}` : ""} · id ${r.id}`),
      "no runs yet"
    )
  );
  md.push("");
  md.push("Connectors:");
  md.push(
    list(
      [
        ...connected.map((c) => `${c}: connected (the platform executes through it after approval)`),
        ...missing.map((c) => `${c}: not connected (results for this channel will be marked "do by hand")`),
      ],
      "none defined for this role"
    )
  );
  md.push("");
  md.push("Teammates in this workspace:");
  md.push(list(input.teammates.filter((t) => t.role !== agent.role).map((t) => `${t.role} agent`), "none"));
  md.push("");

  md.push("## How to hand work back (MCP tools on the `autonomous` server)");
  md.push(
    list([
      "`submit_for_approval({ role, kind, title, body, payload? })` — anything that needs the founder's yes: a post, a proposal, a price, a purchase, a message. It appears in the approval queue and the daily brief.",
      "`log_run({ role, task, summary, status? })` — record work you completed here so it shows in Recent runs and the brief. Returns a runId you can attach to approvals.",
      "`remember({ role, key, value })` — a durable fact this agent should know next time.",
      "`record_lesson({ role, task, outcome, detail? })` — what the founder accepted, rejected or changed, so the next run is better.",
      "`search_memory({ query })` — read the company's memory, lessons, documents and activity before you assume.",
      "`run_agent({ role, task })` — hand a task to another agent to run inside the platform.",
    ])
  );
  md.push("");
  md.push("Work in the brand's voice, with the brand's facts. When unsure, ask a short question through `submit_for_approval` with kind `question` rather than guessing.");

  return {
    companyId: company.id,
    companyName: company.name,
    agentId: agent.id,
    role: agent.role,
    slug: spec?.slug,
    mandate: spec?.mandate,
    connectors: { available, connected, missing },
    pendingCount: input.pendingApprovals.length,
    markdown: md.join("\n"),
  };
}

/** The system prompt the platform uses when it runs the agent itself. */
export function systemPromptFromPack(pack: ContextPack): string {
  return [
    pack.markdown,
    "",
    "You are running inside The Autonomous. You draft and prepare. A human approves before anything is published, sent, spent or changed. Never claim something was sent or is live.",
  ].join("\n");
}
