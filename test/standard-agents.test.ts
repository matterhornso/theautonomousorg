/**
 * Standard agents + the context pack: pure, no DB.
 */

import { describe, it, expect } from "vitest";
import { STANDARD_AGENTS, findStandardAgent, listStandardRoles, specForAgentRole } from "@/lib/standard-agents";
import { buildContextPack, systemPromptFromPack, type ContextPackInput } from "@/lib/agent-context";

describe("standard agents", () => {
  it("defines the six D2C roles with guardrails", () => {
    expect(STANDARD_AGENTS.map((s) => s.slug)).toEqual(["ceo", "marketing", "sales", "finance", "supply", "ops"]);
    for (const s of STANDARD_AGENTS) {
      expect(s.guardrails.some((g) => /approval/i.test(g))).toBe(true);
      expect(s.owns.length).toBeGreaterThan(0);
      expect(s.produces.length).toBeGreaterThan(0);
    }
    expect(listStandardRoles()).toHaveLength(6);
  });

  it("resolves labels, slugs and aliases case-insensitively", () => {
    expect(findStandardAgent("Marketing")?.slug).toBe("marketing");
    expect(findStandardAgent("supply chain")?.slug).toBe("supply");
    expect(findStandardAgent("Supply-Chain")?.slug).toBe("supply");
    expect(findStandardAgent("ops")?.slug).toBe("ops");
    expect(findStandardAgent("Operations")?.slug).toBe("ops");
    expect(findStandardAgent("CFO")?.slug).toBe("finance");
    expect(findStandardAgent("  ceo ")?.slug).toBe("ceo");
    expect(findStandardAgent("legal")).toBeUndefined();
    expect(specForAgentRole("Supply chain")?.role).toBe("Supply chain");
  });
});

const INPUT: ContextPackInput = {
  company: { id: "co_1", name: "Soma", url: "https://getsoma.store", industry: "Beverages" },
  agent: {
    id: "ag_soma_marketing",
    role: "Marketing",
    systemPrompt: "You are the Marketing agent for SOMA.",
    companyContext: "SOMA is a non-alcoholic craft beer (under 0.5% ABV).",
  },
  spec: findStandardAgent("marketing"),
  memory: [{ key: "claim_rule", value: "Never say alcohol-free." }],
  lessons: [{ taskDescription: "social_post: X post 3 of 5", outputAccepted: "rejected", modificationDetail: "Too salesy" }],
  pendingApprovals: [{ id: "apr_1", kind: "social_post", title: "Instagram post 2 of 5", ageHours: 3 }],
  recentRuns: [{ id: "run_1", status: "awaiting_approval", summary: "5 draft posts", startedAt: new Date("2026-12-03T06:00:00Z") }],
  connectedServices: ["anthropic", "typefully"],
  teammates: [{ role: "CEO" }, { role: "Marketing" }, { role: "Finance" }],
  now: new Date("2026-12-03T09:00:00Z"),
};

describe("buildContextPack", () => {
  it("merges the standard spec with the tenant's brain into one document", () => {
    const pack = buildContextPack(INPUT);
    expect(pack.slug).toBe("marketing");
    expect(pack.pendingCount).toBe(1);
    expect(pack.connectors).toEqual({ available: ["typefully", "brevo", "shopify"], connected: ["typefully"], missing: ["brevo", "shopify"] });
    const md = pack.markdown;
    expect(md).toContain("# You are the Marketing agent for Soma");
    expect(md).toContain("## Mandate (standard for every D2C brand)");
    expect(md).toContain("### Guardrails");
    expect(md).toContain("You are the Marketing agent for SOMA.");
    expect(md).toContain("under 0.5% ABV");
    expect(md).toContain("- claim_rule: Never say alcohol-free.");
    expect(md).toContain("[rejected] social_post: X post 3 of 5 — Too salesy");
    expect(md).toContain('social_post · "Instagram post 2 of 5" (waiting 3h) · id apr_1');
    expect(md).toContain("3h ago · awaiting_approval · 5 draft posts · id run_1");
    expect(md).toContain("typefully: connected");
    expect(md).toContain("brevo: not connected");
    expect(md).toContain("- CEO agent");
    expect(md).not.toContain("- Marketing agent");
    expect(md).toContain("`submit_for_approval(");
  });

  it("marks empties and copes without a standard spec", () => {
    const pack = buildContextPack({ ...INPUT, spec: undefined, memory: [], lessons: [], pendingApprovals: [], recentRuns: [], connectedServices: [], teammates: [] });
    expect(pack.slug).toBeUndefined();
    expect(pack.markdown).toContain("(No standard spec for this role");
    expect(pack.markdown).toContain("- no memory entries yet");
    expect(pack.markdown).toContain("- no founder feedback yet");
    expect(pack.markdown).toContain("- nothing waiting");
    expect(pack.markdown).toContain("- none defined for this role");
  });

  it("system prompt adds the never-claim-it-is-live rule", () => {
    const sp = systemPromptFromPack(buildContextPack(INPUT));
    expect(sp.startsWith("# You are the Marketing agent for Soma")).toBe(true);
    expect(sp).toContain("Never claim something was sent or is live.");
  });
});
