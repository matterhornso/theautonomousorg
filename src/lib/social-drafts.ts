/**
 * Social drafts — the prompt contract and the parser for the Marketing
 * agent's "draft this week's posts" job. Pure functions; tested in
 * test/social-drafts.test.ts.
 */

export type SocialChannel = "instagram" | "x" | "linkedin";

export interface SocialDraft {
  channel: SocialChannel;
  text: string;
  hashtags: string[];
}

export interface DraftBatch {
  summary: string;
  posts: SocialDraft[];
}

const CHANNELS: SocialChannel[] = ["instagram", "x", "linkedin"];

/** The job the agent is asked to do, plus the strict output contract. */
export function buildDraftJobPrompt(job: string, count: number): string {
  return [
    job.trim(),
    "",
    `Write ${count} posts. Return ONLY a JSON object, no prose before or after, in exactly this shape:`,
    `{"summary": "<one plain sentence on the angle you took>", "posts": [{"channel": "instagram" | "x", "text": "<the post text>", "hashtags": ["tag", "tag"]}]}`,
    "Rules: keep every claim inside the brand rules you were given; keep each post short; no exclamation marks in body text; Indian English spelling; hashtags without the # sign.",
  ].join("\n");
}

function coerceChannel(v: unknown): SocialChannel {
  const s = String(v ?? "").toLowerCase().trim();
  if (s === "twitter") return "x";
  return (CHANNELS as string[]).includes(s) ? (s as SocialChannel) : "instagram";
}

function coerceHashtags(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((h) => String(h ?? "").replace(/^#/, "").trim())
    .filter((h) => h.length > 0)
    .slice(0, 12);
}

/**
 * Parse the model's reply into a DraftBatch. Tolerates prose around the JSON
 * and markdown code fences. If nothing parseable is found, the whole reply
 * becomes a single Instagram draft so the founder still sees it in the inbox.
 */
export function parseDraftBatch(text: string): DraftBatch {
  const raw = text.trim();
  const candidates: string[] = [];

  // 1) Whole reply, with any ```json fences stripped.
  candidates.push(raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
  // 2) The widest {...} span.
  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first !== -1 && last > first) candidates.push(raw.slice(first, last + 1));

  for (const c of candidates) {
    try {
      const obj = JSON.parse(c) as { summary?: unknown; posts?: unknown };
      if (obj && Array.isArray(obj.posts)) {
        const posts: SocialDraft[] = obj.posts
          .map((p) => {
            const rec = (p ?? {}) as Record<string, unknown>;
            const body = String(rec.text ?? rec.body ?? "").trim();
            return {
              channel: coerceChannel(rec.channel),
              text: body,
              hashtags: coerceHashtags(rec.hashtags),
            };
          })
          .filter((p) => p.text.length > 0);
        if (posts.length > 0) {
          return {
            summary: String(obj.summary ?? "").trim() || `${posts.length} drafts`,
            posts,
          };
        }
      }
    } catch {
      // try the next candidate
    }
  }

  // Fallback: treat the whole reply as one draft so nothing is silently lost.
  return {
    summary: "Model did not return structured posts; captured the raw reply as one draft.",
    posts: raw.length > 0 ? [{ channel: "instagram", text: raw, hashtags: [] }] : [],
  };
}
