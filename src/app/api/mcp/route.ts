/**
 * /api/mcp — The Autonomous as an MCP server (Streamable HTTP, stateless).
 *
 * Connect from Claude Code:
 *   claude mcp add --transport http autonomous https://www.theautonomous.org/api/mcp \
 *     --header "Authorization: Bearer ta_live_..."
 * or Codex (~/.codex/config.toml):
 *   [mcp_servers.autonomous]
 *   url = "https://www.theautonomous.org/api/mcp"
 *   bearer_token_env_var = "AUTONOMOUS_API_KEY"
 *
 * Auth: the workspace API key (api_keys table, sha256-hashed). One key scopes
 * every tool to one tenant. Not gated by Clerk in proxy.ts — the key is the
 * session. Each request builds a fresh server + transport (stateless), so no
 * session store is needed and the route scales horizontally.
 */

import { NextResponse } from "next/server";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { getApiKeyByHash } from "@/lib/db";
import { hashApiKey } from "@/lib/api-keys";
import { checkRateLimit } from "@/lib/rate-limit";
import { createAutonomousMcpServer } from "@/lib/mcp-server";
import { defaultMcpDeps } from "@/lib/mcp-deps";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MCP_RATE = { maxRequests: 120, windowMs: 60_000 };

function unauthorized(message: string): Response {
  return NextResponse.json(
    { error: message },
    { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="autonomous", error="invalid_token"' } }
  );
}

async function authenticate(req: Request): Promise<{ companyId: string; keyName: string; keyHash: string } | Response> {
  const header = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(ta_live_[A-Za-z0-9]+)$/.exec(header.trim());
  if (!match) return unauthorized("Missing or invalid API key. Send: Authorization: Bearer ta_live_...");
  const keyHash = hashApiKey(match[1]!);
  const record = await getApiKeyByHash(keyHash).catch(() => undefined);
  if (!record) return unauthorized("Invalid API key.");
  return { companyId: record.company_id, keyName: record.name ?? "api-key", keyHash };
}

async function handle(req: Request): Promise<Response> {
  const auth = await authenticate(req);
  if (auth instanceof Response) return auth;

  const rl = checkRateLimit(`mcp:${auth.keyHash}`, MCP_RATE);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetIn / 1000)) } }
    );
  }

  const server = createAutonomousMcpServer({ companyId: auth.companyId, keyName: auth.keyName }, await defaultMcpDeps());
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless: every request stands alone
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    // JSON response mode: the body is complete by the time handleRequest
    // resolves, so the per-request server can be released.
    server.close().catch(() => {});
  }
}

export { handle as GET, handle as POST, handle as DELETE };
