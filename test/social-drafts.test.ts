import { describe, it, expect } from "vitest";
import { parseDraftBatch, buildDraftJobPrompt } from "@/lib/social-drafts";

describe("parseDraftBatch", () => {
  it("parses a clean JSON object", () => {
    const out = parseDraftBatch(
      JSON.stringify({
        summary: "Pre-order angle",
        posts: [
          { channel: "instagram", text: "Sunday Wit, 330 ml. Pre-orders open.", hashtags: ["#SOMA", "soma"] },
          { channel: "x", text: "Brewed bold. No hangovers.", hashtags: [] },
        ],
      })
    );
    expect(out.summary).toBe("Pre-order angle");
    expect(out.posts).toHaveLength(2);
    expect(out.posts[0].hashtags).toEqual(["SOMA", "soma"]);
    expect(out.posts[1].channel).toBe("x");
  });

  it("tolerates prose and markdown fences around the JSON", () => {
    const out = parseDraftBatch(
      'Here you go:\n```json\n{"summary":"s","posts":[{"channel":"twitter","text":"hi"}]}\n```\nThanks.'
    );
    expect(out.posts).toHaveLength(1);
    expect(out.posts[0].channel).toBe("x"); // twitter → x
  });

  it("drops empty posts and defaults unknown channels to instagram", () => {
    const out = parseDraftBatch(
      JSON.stringify({ posts: [{ channel: "tiktok", text: "a" }, { channel: "x", text: "" }] })
    );
    expect(out.posts).toHaveLength(1);
    expect(out.posts[0].channel).toBe("instagram");
  });

  it("falls back to one raw draft when nothing is parseable", () => {
    const out = parseDraftBatch("Just some words, no JSON.");
    expect(out.posts).toHaveLength(1);
    expect(out.posts[0].text).toBe("Just some words, no JSON.");
  });

  it("returns zero posts for an empty reply", () => {
    expect(parseDraftBatch("   ").posts).toHaveLength(0);
  });
});

describe("buildDraftJobPrompt", () => {
  it("embeds the job and the post count and demands JSON", () => {
    const p = buildDraftJobPrompt("Draft this week's posts", 5);
    expect(p).toContain("Draft this week's posts");
    expect(p).toContain("Write 5 posts");
    expect(p).toContain('"posts"');
  });
});
