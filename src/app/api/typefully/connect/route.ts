/**
 * /api/typefully/connect — connect, inspect or disconnect the workspace's
 * Typefully account (per tenant, encrypted in user_api_keys).
 *
 *   GET    ?companyId=…                       → { connected, socialSetName, socialSetId, mode }
 *   POST   { companyId, apiKey, socialSetId?, mode? }
 *          Verifies the key by listing social sets. If the account has exactly
 *          one set (or socialSetId is given) the connection is saved; otherwise
 *          returns { needsChoice: true, socialSets } so the UI can ask.
 *   PATCH  { companyId, mode }                → change draft / next-free-slot / now
 *   DELETE { companyId }                      → disconnect
 *
 * Gated by proxy.ts ("/api/typefully(.*)") plus ownership. The key is never
 * echoed back.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { assertCompanyOwnership } from "@/lib/auth-helpers";
import {
  getTypefullyConfigForCompany,
  listSocialSets,
  removeTypefullyConnection,
  saveTypefullyConnection,
  TYPEFULLY_MODES,
  TypefullyError,
  type TypefullyMode,
} from "@/lib/typefully";

function coerceMode(v: unknown): TypefullyMode | null {
  return typeof v === "string" && (TYPEFULLY_MODES as string[]).includes(v) ? (v as TypefullyMode) : null;
}

async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  try {
    const b = (await request.json()) as unknown;
    return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const companyId = request.nextUrl.searchParams.get("companyId");
  if (!companyId) return NextResponse.json({ error: "companyId required" }, { status: 400 });
  const ownership = await assertCompanyOwnership(userId, companyId);
  if (!ownership.ok) return ownership.response;

  const cfg = await getTypefullyConfigForCompany(companyId);
  if (!cfg) return NextResponse.json({ connected: false });
  return NextResponse.json({
    connected: true,
    socialSetId: cfg.socialSetId,
    socialSetName: cfg.socialSetName ?? null,
    mode: cfg.mode,
  });
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await readBody(request);
  const companyId = typeof body.companyId === "string" ? body.companyId : null;
  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  if (!companyId || !apiKey) {
    return NextResponse.json({ error: "companyId and apiKey are required" }, { status: 400 });
  }
  const ownership = await assertCompanyOwnership(userId, companyId);
  if (!ownership.ok) return ownership.response;

  const mode = coerceMode(body.mode) ?? "draft";

  let sets;
  try {
    sets = await listSocialSets(apiKey);
  } catch (err) {
    const status = err instanceof TypefullyError && err.status === 401 ? 400 : 502;
    const message = err instanceof Error ? err.message : "Could not reach Typefully";
    return NextResponse.json({ error: message }, { status });
  }
  if (sets.length === 0) {
    return NextResponse.json(
      { error: "This Typefully key has no social sets. Connect an X account in Typefully first." },
      { status: 400 }
    );
  }

  const requested = body.socialSetId !== undefined ? Number(body.socialSetId) : null;
  const chosen =
    requested !== null ? sets.find((s) => s.id === requested) : sets.length === 1 ? sets[0] : undefined;
  if (!chosen) {
    if (requested !== null) {
      return NextResponse.json({ error: "That social set is not on this Typefully account" }, { status: 400 });
    }
    return NextResponse.json({ needsChoice: true, socialSets: sets });
  }

  await saveTypefullyConnection(companyId, {
    apiKey,
    socialSetId: chosen.id,
    socialSetName: chosen.name,
    mode,
  });
  return NextResponse.json({ connected: true, socialSetId: chosen.id, socialSetName: chosen.name, mode });
}

export async function PATCH(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await readBody(request);
  const companyId = typeof body.companyId === "string" ? body.companyId : null;
  const mode = coerceMode(body.mode);
  if (!companyId || !mode) {
    return NextResponse.json({ error: "companyId and a valid mode are required" }, { status: 400 });
  }
  const ownership = await assertCompanyOwnership(userId, companyId);
  if (!ownership.ok) return ownership.response;

  const cfg = await getTypefullyConfigForCompany(companyId);
  if (!cfg) return NextResponse.json({ error: "Typefully is not connected" }, { status: 404 });
  await saveTypefullyConnection(companyId, { ...cfg, mode });
  return NextResponse.json({ connected: true, socialSetId: cfg.socialSetId, socialSetName: cfg.socialSetName ?? null, mode });
}

export async function DELETE(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await readBody(request);
  const companyId = typeof body.companyId === "string" ? body.companyId : null;
  if (!companyId) return NextResponse.json({ error: "companyId required" }, { status: 400 });
  const ownership = await assertCompanyOwnership(userId, companyId);
  if (!ownership.ok) return ownership.response;

  await removeTypefullyConnection(companyId);
  return NextResponse.json({ connected: false });
}
