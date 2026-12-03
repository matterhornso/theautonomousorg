/**
 * Daily brief — the pure parts: facts rendering, prompt, parser, the
 * deterministic fallback and the Telegram text. No DB, no model.
 */

import { describe, it, expect } from "vitest";
import {
  buildBriefPrompt,
  deterministicBrief,
  humanDate,
  localDate,
  parseBriefSections,
  renderBriefText,
  renderFacts,
  type BriefFacts,
} from "@/lib/daily-brief";

const FACTS: BriefFacts = {
  companyName: "Soma",
  forDate: "2026-12-03",
  since: "2026-12-02T00:30:00.000Z",
  agentsEnabled: 6,
  runs: [
    { role: "Marketing", status: "awaiting_approval", summary: "5 draft posts sent to approvals — pre-order angle", when: "09:12" },
    { role: "Sales", status: "failed", summary: "Model timeout", when: "10:40" },
  ],
  pendingApprovals: [{ role: "Marketing", title: "Instagram post 2 of 5", ageHours: 3 }],
  decided: [
    { role: "Marketing", title: "X post 1 of 5", status: "approved", publish: "saved as a Typefully draft" },
    { role: "Marketing", title: "X post 3 of 5", status: "rejected", note: "Too salesy" },
    { role: "Marketing", title: "X post 4 of 5", status: "approved", publish: "push to Typefully failed (rate limit)" },
  ],
  openAlerts: [{ severity: "P2", subject: "Shopify webhook failing since 08:00" }],
};

describe("localDate / humanDate", () => {
  it("renders the calendar date in the brief timezone", () => {
    // 23:30 UTC on 2 Dec is already 3 Dec in IST.
    expect(localDate(new Date("2026-12-02T23:30:00Z"), "Asia/Kolkata")).toBe("2026-12-03");
    expect(localDate(new Date("2026-12-02T23:30:00Z"), "UTC")).toBe("2026-12-02");
    expect(humanDate("2026-12-03", "Asia/Kolkata")).toMatch(/Thursday.*3 December/);
  });
});

describe("renderFacts + buildBriefPrompt", () => {
  it("lists every fact group and marks empties as none", () => {
    const text = renderFacts({ ...FACTS, runs: [], openAlerts: [] });
    expect(text).toContain("AGENT RUNS (last 24h):\n- none");
    expect(text).toContain("OPEN ALERTS:\n- none");
    expect(text).toContain('rejected: Marketing · X post 3 of 5 — note: "Too salesy"');
    expect(text).toContain("Instagram post 2 of 5 (waiting 3h)");
  });
  it("asks for the Done / Next / Blocked / Need from you / By JSON and forbids invention", () => {
    const p = buildBriefPrompt(FACTS);
    expect(p).toContain('"need_from_you"');
    expect(p).toContain("Do not invent");
    expect(p).toContain("Company: Soma");
  });
});

describe("parseBriefSections", () => {
  it("parses clean JSON, snake or camel case, and caps items at 5", () => {
    const parsed = parseBriefSections(
      JSON.stringify({ headline: "One draft waits.", done: ["a"], next: [], blocked: [], need_from_you: ["x", "y", "z", "w", "v", "u"], by: ["today"] })
    );
    expect(parsed?.headline).toBe("One draft waits.");
    expect(parsed?.sections.needFromYou).toHaveLength(5);
    expect(parseBriefSections('{"needFromYou":["k"]}')?.sections.needFromYou).toEqual(["k"]);
  });
  it("tolerates fences and prose around the JSON", () => {
    const parsed = parseBriefSections('Sure, here it is:\n```json\n{"headline":"Quiet.","done":[],"next":["Run Marketing"],"blocked":[],"need_from_you":[],"by":[]}\n```');
    expect(parsed?.sections.next).toEqual(["Run Marketing"]);
  });
  it("returns null when nothing usable is there", () => {
    expect(parseBriefSections("I cannot do that.")).toBeNull();
    expect(parseBriefSections("{}")).toBeNull();
  });
});

describe("deterministicBrief", () => {
  it("writes a usable brief from facts alone", () => {
    const b = deterministicBrief(FACTS);
    expect(b.headline).toContain("1 draft waiting for your decision");
    expect(b.sections.done.some((d) => d.includes("5 draft posts"))).toBe(true);
    expect(b.sections.done.some((d) => d.includes("saved as a Typefully draft"))).toBe(true);
    expect(b.sections.blocked).toEqual(["Sales run failed: Model timeout"]);
    expect(b.sections.needFromYou).toEqual([
      'Decide on marketing\'s "Instagram post 2 of 5" (waiting 3h).',
      'Retry the Typefully push for "X post 4 of 5".',
      "P2 alert: Shopify webhook failing since 08:00",
    ]);
    expect(b.sections.next[0]).toContain("approved X posts go to Typefully");
  });
  it("says so on a quiet day", () => {
    const b = deterministicBrief({ ...FACTS, runs: [], pendingApprovals: [], decided: [], openAlerts: [] });
    expect(b.headline).toBe("Quiet day: no agent runs and nothing waiting on you.");
    expect(b.sections.blocked).toEqual([]);
    expect(b.sections.next).toEqual(["Run Marketing to draft the next set of posts."]);
  });
});

describe("renderBriefText", () => {
  it("renders the five sections as plain text with bullets, empties as Nothing", () => {
    const text = renderBriefText({
      companyName: "Soma",
      forDate: "2026-12-03",
      headline: "One draft waits.",
      sections: { done: ["Drafted 5 posts."], next: [], blocked: [], needFromYou: ["Decide on post 2."], by: ["Today 18:00"] },
    });
    expect(text.startsWith("Soma · Daily brief · ")).toBe(true);
    expect(text).toContain("DONE\n• Drafted 5 posts.");
    expect(text).toContain("NEXT\n• Nothing.");
    expect(text).toContain("NEED FROM YOU\n• Decide on post 2.");
    expect(text.endsWith("BY\n• Today 18:00")).toBe(true);
    expect(text).not.toContain("*"); // plain text: no Telegram markdown to break on
  });
});
