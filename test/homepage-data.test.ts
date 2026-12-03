/**
 * MVP+4: the homepage and the sign-up funnel speak the same language as the
 * platform — the six standard D2C agents.
 */

import { describe, it, expect } from "vitest";
import { d2cAgents } from "@/app/data";
import { agentIcons } from "@/app/components/agent-icons";
import { analyzeRoleEnum, buildAnalyzeSystemPrompt } from "@/lib/analyze-prompt";
import { STANDARD_AGENTS } from "@/lib/standard-agents";
import { buildSystemPrompt } from "@/lib/prompts";
import type { Analysis } from "@/lib/types";

describe("d2cAgents (homepage display data)", () => {
  it("mirrors the six standard agents in order", () => {
    expect(d2cAgents.map((a) => a.slug)).toEqual(STANDARD_AGENTS.map((s) => s.slug));
    expect(d2cAgents.map((a) => a.title)).toEqual(["CEO", "Marketing", "Sales", "Finance", "Supply chain", "Operations"]);
  });

  it("has an icon, connectors with labels, a guardrail and example asks for each", () => {
    for (const a of d2cAgents) {
      expect(agentIcons[a.title], `icon for ${a.title}`).toBeDefined();
      expect(a.connectors.length).toBeGreaterThan(0);
      for (const c of a.connectors) expect(c).toMatch(/^[A-Z]/);
      expect(a.neverWithoutApproval).toMatch(/approval|never|founder/i);
      expect(a.starters.length).toBeGreaterThanOrEqual(3);
    }
    expect(d2cAgents.find((a) => a.slug === "marketing")!.connectors).toEqual(["Typefully", "Brevo", "Shopify"]);
  });
});

describe("analyze prompt", () => {
  it("recommends only the six standard roles", () => {
    const p = buildAnalyzeSystemPrompt();
    for (const s of STANDARD_AGENTS) expect(p).toContain(`${s.role} — ${s.mandate}`);
    expect(analyzeRoleEnum()).toBe("CEO | Marketing | Sales | Finance | Supply chain | Operations");
    expect(p).toContain(`"role": "${analyzeRoleEnum()}"`);
    expect(p).not.toContain("Front-End Engineering");
    expect(p).toContain("founder approves before anything is published, sent or spent");
  });
});

describe("provisioned system prompt for a standard role", () => {
  const analysis: Analysis = {
    company: { name: "Soma", industry: "Beverages", description: "Non-alcoholic craft beer", stage: "startup" },
    recommendations: [{ role: "Supply chain", impact: "high", reason: "A batch is in production", example: "Track the batch" }],
    summary: "x",
  };

  it("includes the standard mandate and guardrails for roles without legacy instructions", async () => {
    const prompt = await buildSystemPrompt("Supply chain", analysis, [{ role: "Supply chain", id: "a1" }, { role: "Finance", id: "a2" }]);
    expect(prompt).toContain("You are the Supply chain agent for a direct-to-consumer brand.");
    expect(prompt).toContain("## Standard mandate (the same for every D2C brand)");
    expect(prompt).toContain("No purchase, supplier commitment or regulatory filing without approval.");
    expect(prompt).toContain("- vendors and purchase orders");
    expect(prompt).toContain("@Finance");
  });

  it("keeps legacy role instructions and adds the standard mandate for Marketing", async () => {
    const prompt = await buildSystemPrompt("Marketing", analysis, []);
    expect(prompt).toContain("You are an expert Marketing agent");
    expect(prompt).toContain("## Standard mandate");
    expect(prompt).toContain("Drafts go to the approval queue");
  });
});
