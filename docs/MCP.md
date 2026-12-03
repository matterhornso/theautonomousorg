# The Autonomous as an MCP server

The workspace's agents are available to any MCP client over Streamable HTTP at
`https://www.theautonomous.org/api/mcp`. One workspace API key scopes
everything to one tenant. Standard agents, your brand's brain: the roles are the
same for every D2C brand; the context each one gets is yours.

## Connect

Create a key in the dashboard: Integrations → Claude Code & Codex → Create key.
The key is shown once.

**Claude Code**

```bash
claude mcp add --transport http autonomous https://www.theautonomous.org/api/mcp --header "Authorization: Bearer ta_live_..."
```

Then in a session: `/mcp__autonomous__act_as marketing` loads the Marketing
agent's context pack and you work as that agent. Open two terminals and run
`act_as finance` in the other; both hand results back to the same queue.

**Codex** (`~/.codex/config.toml`, then export the variable in the shell that
starts Codex)

```toml
[mcp_servers.autonomous]
url = "https://www.theautonomous.org/api/mcp"
bearer_token_env_var = "AUTONOMOUS_API_KEY"
```

```bash
export AUTONOMOUS_API_KEY="ta_live_..."
```

## Two ways to work

1. **Run inside the platform.** `run_agent({ role, task })` runs the agent on
   the workspace's model with its full context and returns the run id and the
   approvals it created. Call it for several roles at once to run them in
   parallel.
2. **Work here as the agent.** `act_as` (or `get_agent_context`) gives the local
   model the role's mandate, guardrails, brand brief, memory, lessons and what
   is pending. It does the work with whatever it has locally (repos, files,
   other MCP servers), then hands it back: `submit_for_approval` for anything
   that needs the founder's yes, `log_run` for what it completed, `remember`
   and `record_lesson` to update the agent's brain.

Either way nothing is published, sent, spent or changed until the founder
approves it in the dashboard (or via `decide_approval`). Approved social posts
go to Typefully when connected; everything else is decision-only.

## Tools

| Tool | What it does |
|---|---|
| `list_agents` | Roster with mandate, owns, produces, connectors, pending count. |
| `get_agent_context({role})` | The role's context pack as Markdown. |
| `run_agent({role, task?, count?})` | Run the agent inside the platform. Returns run id, summary, approvals created, findings. |
| `get_run({runId})` / `list_runs({role?, limit?})` | Run status, summary, output. |
| `list_approvals({status?, role?, limit?})` | Pending by default; includes publish results. |
| `decide_approval({id, decision, note?})` | The founder's yes or no. Publishes if an executor exists; writes a lesson. |
| `submit_for_approval({role, kind, title, body, channel?, hashtags?, runId?})` | File local work into the queue. `kind`: proposal, draft, question, social_post. |
| `log_run({role, task, summary, status?, details?})` | Record work done outside the platform. Returns a run id. |
| `search_memory({query, types?, limit?})` | Memory, lessons, documents, activity, graph. |
| `remember({role, key, value})` | Durable fact for the agent. |
| `record_lesson({role, task, outcome, detail?, runId?})` | approved / rejected / modified. |
| `get_daily_brief({date?})` / `write_daily_brief({deliver?})` | The CEO agent's Done / Next / Blocked / Need from you / By. |

`role` accepts the label, slug or alias: `ceo`, `marketing`, `sales`,
`finance`, `supply` (supply chain), `ops` (operations), or an agent id.

## Prompt and resources

- Prompt `act_as(role)`: the context pack plus "acknowledge who you are and wait for the task".
- `autonomous://agents`: roster as JSON.
- `autonomous://agents/{role}/context`: the context pack as Markdown.
- `autonomous://brief/latest`: the latest brief as plain text.

## Security

- Auth is `Authorization: Bearer ta_live_...`, sha256-hashed and looked up in
  `api_keys`; the key's company is the only tenant the session can touch. Runs
  and approvals from other workspaces are refused by id.
- Every write records the actor as `mcp:<key name>` (`decided_by`, approval
  payload `source`, run `trigger_detail`).
- 120 requests per minute per key. Revoke a key from the Integrations page to
  disconnect every client using it.
- The server is stateless: each request builds a fresh server and transport,
  so it needs no session store and runs on any number of instances.
- Not gated by Clerk in `src/proxy.ts`: the key is the session.
