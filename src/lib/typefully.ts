/**
 * Typefully API v2 client — the first real external execution in the MVP loop.
 *
 * When the founder approves a social post, the post is pushed to the tenant's
 * Typefully social set. Per-tenant credentials live in `user_api_keys`
 * (service 'typefully', encrypted at rest); the config blob holds which
 * social set to post to and how far to go (draft / schedule / publish now).
 *
 * API: https://typefully.com/docs/api
 *   Auth      Authorization: Bearer <key>          (v1's x-api-key is retired)
 *   Sets      GET  /v2/social-sets
 *   Drafts    POST /v2/social-sets/{social_set_id}/drafts
 *             body { platforms: { x: { enabled, posts: [{ text }] } }, publish_at?, draft_title? }
 *
 * Typefully has no Instagram channel; see `TYPEFULLY_PLATFORMS`.
 */

import { getUserApiKey, storeUserApiKey, deleteUserApiKey, updateUserApiKeyLastUsed } from "./db";

export const TYPEFULLY_SERVICE = "typefully";
export const TYPEFULLY_BASE_URL = "https://api.typefully.com";

/** Channels Typefully can post to, keyed by our SocialChannel names. */
export const TYPEFULLY_PLATFORMS = {
  x: "x",
  linkedin: "linkedin",
  threads: "threads",
  bluesky: "bluesky",
  mastodon: "mastodon",
} as const;
export type TypefullyPlatform = keyof typeof TYPEFULLY_PLATFORMS;

/**
 * How far an approval goes once pushed:
 *   draft           — appears in Typefully as a draft; founder schedules there
 *   next-free-slot  — scheduled into the next free queue slot (needs PUBLISH access)
 *   now             — published immediately (needs PUBLISH access)
 */
export type TypefullyMode = "draft" | "next-free-slot" | "now";
export const TYPEFULLY_MODES: TypefullyMode[] = ["draft", "next-free-slot", "now"];

export interface TypefullyConfig {
  apiKey: string;
  socialSetId: number;
  socialSetName?: string;
  mode: TypefullyMode;
}

export interface TypefullySocialSet {
  id: number;
  name: string;
  username?: string;
}

export interface TypefullyDraftResult {
  id: number;
  status: string;
  publishState: string | null;
  privateUrl?: string;
  shareUrl?: string;
  scheduledDate?: string;
  preview?: string;
}

export class TypefullyError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly body?: unknown
  ) {
    super(message);
    this.name = "TypefullyError";
  }
}

export function isTypefullyPlatform(channel: string): channel is TypefullyPlatform {
  return Object.prototype.hasOwnProperty.call(TYPEFULLY_PLATFORMS, channel);
}

/** Build the v2 draft body. Pure; tested. */
export function buildTypefullyDraftBody(input: {
  platform: TypefullyPlatform;
  posts: string[];
  mode: TypefullyMode;
  title?: string;
}): Record<string, unknown> {
  const posts = input.posts.map((t) => t.trim()).filter((t) => t.length > 0);
  if (posts.length === 0) throw new TypefullyError("A draft needs at least one post with text", 400);
  const body: Record<string, unknown> = {
    platforms: {
      [TYPEFULLY_PLATFORMS[input.platform]]: {
        enabled: true,
        posts: posts.map((text) => ({ text })),
      },
    },
  };
  if (input.title) body.draft_title = input.title.slice(0, 120);
  if (input.mode === "next-free-slot") body.publish_at = "next-free-slot";
  if (input.mode === "now") body.publish_at = "now";
  return body;
}

/** Post text as it should appear on the channel: body, blank line, hashtags. */
export function composePostText(body: string, hashtags: string[] = []): string {
  const tags = hashtags
    .map((h) => h.replace(/^#/, "").trim())
    .filter((h) => h.length > 0)
    .map((h) => `#${h}`)
    .join(" ");
  return tags ? `${body.trim()}\n\n${tags}` : body.trim();
}

async function typefullyFetch<T>(apiKey: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${TYPEFULLY_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
  });
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    // non-JSON body
  }
  if (!res.ok) {
    const err = (json as { error?: { code?: string; message?: string } } | null)?.error;
    const friendly =
      res.status === 401
        ? "Typefully rejected the API key. Create a v2 key in Typefully → Settings → API."
        : res.status === 402
          ? "Typefully says this account is paused or needs a paid plan before creating drafts."
          : res.status === 403
            ? "This Typefully key lacks permission (scheduling or publishing needs PUBLISH access)."
            : res.status === 429
              ? "Typefully rate limit hit. Try again in a minute."
              : err?.message ?? `Typefully returned HTTP ${res.status}`;
    throw new TypefullyError(friendly, res.status, err?.code, json);
  }
  return json as T;
}

export async function listSocialSets(apiKey: string): Promise<TypefullySocialSet[]> {
  const data = await typefullyFetch<{ results?: Array<{ id: number; name?: string; username?: string }> }>(
    apiKey,
    "/v2/social-sets?limit=50"
  );
  return (data.results ?? []).map((s) => ({ id: s.id, name: s.name ?? s.username ?? `Set ${s.id}`, username: s.username }));
}

export async function createDraft(
  cfg: TypefullyConfig,
  input: { platform: TypefullyPlatform; posts: string[]; title?: string }
): Promise<TypefullyDraftResult> {
  const body = buildTypefullyDraftBody({ ...input, mode: cfg.mode });
  const data = await typefullyFetch<{
    id: number;
    status: string;
    publish_state: string | null;
    private_url?: string;
    share_url?: string | null;
    scheduled_date?: string | null;
    preview?: string;
  }>(cfg.apiKey, `/v2/social-sets/${cfg.socialSetId}/drafts`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  return {
    id: data.id,
    status: data.status,
    publishState: data.publish_state ?? null,
    privateUrl: data.private_url ?? undefined,
    shareUrl: data.share_url ?? undefined,
    scheduledDate: data.scheduled_date ?? undefined,
    preview: data.preview,
  };
}

// ─── Per-tenant config (user_api_keys) ────────────────────────────────────
// Same pattern as shopify_credentials: the encrypted value is a JSON blob
// { apiKey, socialSetId, socialSetName, mode }, so the whole connection is
// one encrypted row and nothing about it is stored in plaintext.

/** Parse the stored blob. Pure; tested. Returns null if unusable. */
export function parseTypefullyConfig(raw: string | undefined | null): TypefullyConfig | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as Partial<TypefullyConfig> & { socialSetId?: number | string };
    const socialSetId = Number(obj.socialSetId);
    if (!obj.apiKey || !Number.isInteger(socialSetId) || socialSetId <= 0) return null;
    return {
      apiKey: obj.apiKey,
      socialSetId,
      socialSetName: obj.socialSetName,
      mode: obj.mode && TYPEFULLY_MODES.includes(obj.mode) ? obj.mode : "draft",
    };
  } catch {
    return null;
  }
}

export async function getTypefullyConfigForCompany(companyId: string): Promise<TypefullyConfig | null> {
  try {
    return parseTypefullyConfig(await getUserApiKey(companyId, TYPEFULLY_SERVICE));
  } catch {
    return null;
  }
}

export async function saveTypefullyConnection(
  companyId: string,
  input: { apiKey: string; socialSetId: number; socialSetName?: string; mode: TypefullyMode }
): Promise<void> {
  await storeUserApiKey(
    companyId,
    TYPEFULLY_SERVICE,
    `Typefully · ${input.socialSetName ?? input.socialSetId}`,
    JSON.stringify({
      apiKey: input.apiKey,
      socialSetId: input.socialSetId,
      socialSetName: input.socialSetName,
      mode: input.mode,
    })
  );
}

export async function removeTypefullyConnection(companyId: string): Promise<void> {
  await deleteUserApiKey(companyId, TYPEFULLY_SERVICE);
}

export async function touchTypefully(companyId: string): Promise<void> {
  try {
    await updateUserApiKeyLastUsed(companyId, TYPEFULLY_SERVICE);
  } catch {
    // best effort
  }
}
