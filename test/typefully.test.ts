/**
 * Typefully client + publish planning. No live calls: fetch is mocked.
 */

import { describe, it, expect, vi, afterEach } from "vitest";
import {
  buildTypefullyDraftBody,
  composePostText,
  parseTypefullyConfig,
  createDraft,
  listSocialSets,
  TypefullyError,
  isTypefullyPlatform,
} from "@/lib/typefully";
import { planSocialPublish, hasExecutor } from "@/lib/publish-approval";

const CFG = { apiKey: "tf_test_key", socialSetId: 42, socialSetName: "SOMA", mode: "draft" as const };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("buildTypefullyDraftBody", () => {
  it("targets the platform with posts[].text and no publish_at in draft mode", () => {
    const body = buildTypefullyDraftBody({ platform: "x", posts: ["Hello"], mode: "draft", title: "X post 1 of 3" });
    expect(body).toEqual({
      platforms: { x: { enabled: true, posts: [{ text: "Hello" }] } },
      draft_title: "X post 1 of 3",
    });
  });

  it("sets publish_at for scheduling and immediate publishing", () => {
    expect(buildTypefullyDraftBody({ platform: "x", posts: ["a"], mode: "next-free-slot" }).publish_at).toBe("next-free-slot");
    expect(buildTypefullyDraftBody({ platform: "x", posts: ["a"], mode: "now" }).publish_at).toBe("now");
  });

  it("drops blank posts and refuses an empty draft", () => {
    const body = buildTypefullyDraftBody({ platform: "linkedin", posts: ["  ", "Real post"], mode: "draft" });
    expect((body.platforms as Record<string, { posts: unknown[] }>).linkedin.posts).toEqual([{ text: "Real post" }]);
    expect(() => buildTypefullyDraftBody({ platform: "x", posts: ["   "], mode: "draft" })).toThrow(TypefullyError);
  });
});

describe("composePostText", () => {
  it("appends hashtags with # on their own paragraph", () => {
    expect(composePostText("Brewed bold.", ["soma", "#nonalcoholic", ""])).toBe("Brewed bold.\n\n#soma #nonalcoholic");
  });
  it("returns the body alone without hashtags", () => {
    expect(composePostText("  Brewed bold. ", [])).toBe("Brewed bold.");
  });
});

describe("parseTypefullyConfig", () => {
  it("parses the stored blob and defaults mode to draft", () => {
    expect(parseTypefullyConfig(JSON.stringify({ apiKey: "k", socialSetId: "7" }))).toEqual({
      apiKey: "k",
      socialSetId: 7,
      socialSetName: undefined,
      mode: "draft",
    });
  });
  it("rejects unusable blobs", () => {
    expect(parseTypefullyConfig(undefined)).toBeNull();
    expect(parseTypefullyConfig("not json")).toBeNull();
    expect(parseTypefullyConfig(JSON.stringify({ apiKey: "k" }))).toBeNull();
    expect(parseTypefullyConfig(JSON.stringify({ socialSetId: 1 }))).toBeNull();
  });
  it("ignores an unknown mode", () => {
    expect(parseTypefullyConfig(JSON.stringify({ apiKey: "k", socialSetId: 1, mode: "yolo" }))?.mode).toBe("draft");
  });
});

describe("createDraft", () => {
  it("POSTs to the social set with a Bearer header and maps the response", async () => {
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toBe("https://api.typefully.com/v2/social-sets/42/drafts");
      expect(init.method).toBe("POST");
      expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tf_test_key");
      const body = JSON.parse(init.body as string);
      expect(body.platforms.x.posts[0].text).toContain("Sunday Wit");
      return new Response(
        JSON.stringify({ id: 9001, status: "draft", publish_state: null, private_url: "https://typefully.com/?d=9001", share_url: null }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await createDraft(CFG, { platform: "x", posts: ["Sunday Wit lands in December."], title: "X post 1 of 1" });
    expect(res).toMatchObject({ id: 9001, status: "draft", publishState: null, privateUrl: "https://typefully.com/?d=9001" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("turns API errors into TypefullyError with a friendly message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ error: { code: "UNAUTHORIZED", message: "bad key" } }), { status: 401 }))
    );
    await expect(createDraft(CFG, { platform: "x", posts: ["x"] })).rejects.toMatchObject({
      name: "TypefullyError",
      status: 401,
      code: "UNAUTHORIZED",
      message: expect.stringContaining("rejected the API key"),
    });
  });

  it("passes through the API's own message for other errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ error: { code: "VALIDATION_ERROR", message: "Validation failed" } }), { status: 422 }))
    );
    await expect(createDraft(CFG, { platform: "x", posts: ["x"] })).rejects.toThrow("Validation failed");
  });
});

describe("listSocialSets", () => {
  it("maps results to id/name", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ results: [{ id: 1, name: "SOMA", username: "getsoma" }, { id: 2, username: "other" }] }), { status: 200 }))
    );
    expect(await listSocialSets("k")).toEqual([
      { id: 1, name: "SOMA", username: "getsoma" },
      { id: 2, name: "other", username: "other" },
    ]);
  });
});

describe("planSocialPublish", () => {
  it("pushes X posts to Typefully when connected", () => {
    expect(planSocialPublish({ kind: "social_post", payload: { channel: "x" } }, CFG)).toEqual({ action: "typefully", platform: "x" });
  });
  it("falls back to manual for Instagram (no Typefully channel)", () => {
    const plan = planSocialPublish({ kind: "social_post", payload: { channel: "instagram" } }, CFG);
    expect(plan.action).toBe("manual");
    expect((plan as { message: string }).message).toContain("Instagram");
  });
  it("falls back to manual when Typefully is not connected", () => {
    const plan = planSocialPublish({ kind: "social_post", payload: { channel: "x" } }, null);
    expect(plan.action).toBe("manual");
    expect((plan as { message: string }).message).toContain("not connected");
  });
  it("treats a missing channel as Instagram", () => {
    expect(planSocialPublish({ kind: "social_post", payload: undefined }, CFG).action).toBe("manual");
  });
  it("only social_post has an executor for now", () => {
    expect(hasExecutor("social_post")).toBe(true);
    expect(hasExecutor("email")).toBe(false);
    expect(isTypefullyPlatform("x")).toBe(true);
    expect(isTypefullyPlatform("instagram")).toBe(false);
  });
});
