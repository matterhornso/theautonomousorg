# MVP: The Autonomous runs one real Soma workflow

Date: 2 December 2026. Companion to `THE-AUTONOMOUS-D2C-OS-PLAN.md` (the full plan). This is the smallest slice we build first.

## The MVP in one sentence

**Soma's Marketing agent drafts the week's social posts from Soma's own brand brain, the founder approves or rejects each one in an inbox, and every run is recorded and visible.**

That single loop exercises all four product principles (propose then approve, one brain, real runs, visible results) on a real tenant with real brand context. Nothing else is in scope until this works end to end.

## Why this and not something bigger

- It is the loop the whole product is built on. If the founder will not trust and use this inbox, nothing larger matters.
- It needs no new external integration to be real. The drafting is real AI work on real brand context; the approval is a real founder decision; the run record is real.
- Every piece of plumbing it touches already exists in the codebase and is currently mock or unused. The MVP turns it on.

## What is in, what is out

In:
1. Soma as the tenant, with a brand brain the agent actually reads.
2. One agent: Marketing, loaded with Soma's voice, products, prices and current campaign.
3. One job: "draft this week's social posts." Started from the agent page with Run now.
4. Real runs: persisted to `agent_runs`, lessons written, shown on the agent page (no more fixtures).
5. The approvals inbox: each draft post is an approval item. Approve or reject, with the decision recorded.

Out (the next increments, in order):
- MVP+1 (built, see below): approved posts are pushed to Typefully (first real external execution).
- MVP+2 (built, see below): the daily brief, on the dashboard and Telegram.
- MVP+3 (built, see below): the agents as an MCP server for Claude Code and Codex.
- MVP+4 (built, see below): homepage repositioning to "the AI OS for D2C brands."
- Everything else in the full plan.

## Build plan, in order

Each step is small, verified (`tsc`, tests, build) and committed before the next.

### Step 1: Soma brain seed
- Rename the existing workspace company to Soma and give the Marketing agent real `company_context` built from `SOMA_BRAND_GUIDELINES.md`, the product and price ladder, the brand voice rules, and the current campaign (December batch pre-orders, Sunday Wit 330 ml first, other flavours February 2027).
- Seed agent memory entries the agent can read (voice, products, prices, campaign, claim rules such as "non-alcoholic, under 0.5% ABV, never alcohol-free").
- Done when: the Marketing agent's context contains Soma and the Memory page shows it.

### Step 2: Real agent runs
- Wire the agent page's Run now button to a real run through the existing `AgentRunner`: load the agent, build the prompt from its context and memory, call the model, persist to `agent_runs`, write a lesson.
- Make the agents grid and the agent page read real agents and real runs instead of `mock.ts`.
- Done when: pressing Run now on Soma Marketing produces a run you can open, with real output and a lesson.

### Step 3: Drafts become approval items
- The run's output is parsed into individual posts. Each becomes an `approval_callbacks` row with the post text, the channel, and the run it came from.
- Done when: after a run, the approvals inbox shows one item per draft post.

### Step 4: Approve and reject
- Approve and Reject buttons on each inbox item, backed by an API that resolves the callback and records the decision (and a lesson on reject, so the agent learns).
- Done when: the founder can clear the inbox and the decisions persist and show on the run.

### Step 5: Verify the loop on Soma
- Run it for real: seed, run, approve. Fix what breaks. Record what the founder actually said about the drafts as lessons.
- Done when: one full cycle completes on the live site with the founder's own decisions.

## What I need from the founder
- A yes to rename the current workspace to Soma (it is the only company in the database today).
- To actually use the inbox on the first run and tell me what is wrong with the drafts. That feedback is the product.

## MVP+1: approved posts go to Typefully (built)

The founder's yes is the permission; after the yes, the platform acts. First executor: an approved X post is pushed to the tenant's Typefully account.

- `migrations/014_approvals_publish.sql` adds `publish_status` (pending, published, manual, failed), `publish_ref`, `publish_error`, `published_at` to `approvals`. Execution is recorded separately from the decision, so a failed push never un-approves anything and can be retried.
- `src/lib/typefully.ts`: Typefully API v2 client (Bearer auth, `GET /v2/social-sets`, `POST /v2/social-sets/{id}/drafts`). Per-tenant connection stored encrypted in `user_api_keys` as one JSON blob (key, social set, mode). Modes: save as Typefully draft (default), schedule in next free slot, publish now.
- `src/lib/publish-approval.ts`: decides what to do with an approved social post. X goes to Typefully. Instagram has no Typefully channel, so it is marked "post by hand" and the approved copy is shown in the Decided list. Not connected also means "post by hand".
- `POST /api/approvals/[id]/decide` now executes on approve and returns the outcome. `POST /api/approvals/[id]/publish` retries. `/api/typefully/connect` (GET, POST, PATCH, DELETE) connects the account; the key is verified against Typefully and never echoed back.
- Integrations page: a Publishing section with the Typefully card (connect, pick the social set if the key has several, choose the mode, disconnect). Approvals page: the Decided list shows Typefully draft / Scheduled / Published with a link, Post by hand with the copy, or Push failed with Retry.

Founder steps to turn it on: apply migration 014, create a Typefully v2 API key (Settings → API), paste it under Integrations → Publishing, approve a draft.

## MVP+2: the daily brief (built)

Once a day the CEO agent reads what the workforce did and writes the founder a short plain-English brief in Soma's reporting shape: Done / Next / Blocked / Need from you / By. It shows at the top of the dashboard and is sent to the founder's Telegram.

- `migrations/015_briefs.sql`: one brief per company per local day (`for_date`, default timezone Asia/Kolkata), with headline, the five sections, the plain-text body that went to Telegram, a snapshot of the facts it was written from, and delivery stamps. Regenerating replaces the day's brief.
- `src/lib/daily-brief.ts`: gathers facts from the platform's own records (agent runs in the last 24 hours, pending approvals and their age, decisions and their publish results, open alerts). The model only words the facts and is told not to invent anything. If the model fails, a deterministic brief is written from the same facts, so the founder always gets one. Each brief is also an `agent_runs` row for the CEO agent.
- Delivery: every Telegram chat enrolled as a broadcast admin for the company (`/register <code>` in the bot) receives the plain-text brief through the tenant's bot.
- `POST /api/brief/run`: write today's brief now and send it. `GET|POST /api/cron/daily-brief` (CRON_SECRET): writes and delivers for every workspace with agents, once per local day, `?force=1` rewrites.
- Dashboard: the brief card at the top of Overview with the five sections, "Sent to Telegram" or "Dashboard only", and a Write / Rewrite button.

Founder steps to turn it on: apply migration 015; schedule `GET /api/cron/daily-brief` with the CRON_SECRET header at 06:00 IST (`30 0 * * *` UTC) on Railway; send `/register <BROADCAST_ADMIN_CODE>` to the workspace Telegram bot once so the brief has somewhere to go.

## MVP+3: the agents as an MCP server (built)

The founder's real workflow today is to open Claude Code or Codex and type "act as Soma's marketing" or "do the finance reconciliation", then paste in the context by hand. MVP+3 removes that step. The Autonomous becomes an MCP server: connect it once, and the six standard agents are available inside Claude Code and Codex with their own context, memory, connectors and approval queue. Work can run in parallel in several terminals, and everything still lands in the one place the founder decides from.

The USP, stated plainly: the agents are standard, the brain is yours. The roles (CEO, Marketing, Sales, Finance, Supply chain, Operations) are defined once for every D2C brand, with a mandate, what they own and produce, which connectors they use and which guardrails they never cross. What makes them *Soma's* agents is the tenant's brain: the brand rules, memory, lessons, approvals and connected tools the platform already holds. The context pack an agent gets is standard spec + tenant brain, the same whether the platform runs it or Claude Code does.

What was built:

- `src/lib/standard-agents.ts`: the six standard D2C roles, brand-agnostic. Role lookup accepts the label or a slug ("supply chain", "supply", "ops").
- `src/lib/agent-context.ts`: the context pack for a role: standard spec, the tenant's brand brain (system prompt, company context, memory, lessons), what is pending for that role, recent runs, connected services, and how to hand work back. Rendered as one Markdown document.
- `src/lib/run-agent.ts`: one run path for every role, used by the Run button and by MCP. Marketing drafts social posts (as before); every other role returns reviewable work items, and the ones that need a decision become approvals.
- `src/lib/mcp-server.ts` and `POST /api/mcp`: a Streamable HTTP MCP server. Auth is the workspace API key (`Authorization: Bearer ta_live_...`), so one token scopes everything to one tenant. Tools: `list_agents`, `get_agent_context`, `run_agent`, `get_run`, `list_runs`, `list_approvals`, `decide_approval`, `submit_for_approval`, `log_run`, `search_memory`, `remember`, `record_lesson`, `get_daily_brief`, `write_daily_brief`. Prompt: `act_as` (in Claude Code: `/mcp__autonomous__act_as marketing`) loads the role's full context into the session. Resources: `autonomous://agents`, `autonomous://agents/{role}/context`, `autonomous://brief/latest`.
- Integrations page: a "Claude Code & Codex" section that creates the key, shows it once, and gives the exact `claude mcp add` command and the Codex `config.toml` block. `docs/MCP.md` has the full reference.

Two ways to work, both end in the same approval queue:

1. **Run inside the platform.** `run_agent({role:"marketing", task:"..."})` runs the agent on the workspace's model and returns the approvals it created. Several calls at once run in parallel.
2. **Work in Claude Code or Codex as the agent.** `act_as marketing` loads the context; the local model does the work with the files, repos and tools it has there; `submit_for_approval` files the result, `log_run` records what was done, `remember` and `record_lesson` update the agent's brain. The daily brief picks all of it up.

Founder steps: merge, redeploy, open Integrations → Claude Code & Codex, create a key, run the `claude mcp add` command it shows (or paste the Codex block), then in Claude Code type `/mcp__autonomous__act_as marketing`.

## MVP+4: the homepage says what the product is (built)

Until now the public site still sold "AI agents for every role in your company, 15 roles". MVP+4 makes the front door match the product: the AI operating system for D2C brands, six standard agents, your brand's brain, one approval queue, callable from Claude Code and Codex, built by running Soma.

What changed:

- `src/app/page.tsx`: rewritten around the positioning line from the plan ("Run your D2C brand with AI. You approve, it executes."). Sections: hero with the store-URL form; why a brand needs an operating system; tenant one (Soma, public facts only); the six agents (interactive, from the standard specs); how it works in four steps (connect, propose, approve, execute and report); the four principles with an example daily brief; Claude Code & Codex with the real `claude mcp add` command; the D2C tool belt by function; model choice; pricing (same prices, feature lines now describe what exists); a D2C FAQ; resources. The invented case studies and the mock WhatsApp sales chat are gone.
- `src/app/data.ts`: `d2cAgents`, the homepage view of `STANDARD_AGENTS` (one source of truth) with connector labels and example asks. The legacy fifteen-role `agentRoles` list stays for custom agents and is no longer shown on the front page.
- `src/app/components/agent-showcase.tsx`: shows mandate, owns, connectors, what it hands back, and the role's "never without your approval" line. `agent-icons.tsx` gains Supply chain and Operations.
- The sign-up funnel speaks the same language: `src/lib/analyze-prompt.ts` makes `POST /api/analyze` recommend from the six standard roles; `POST /api/provision` takes skills and connectors from the standard spec; `buildSystemPrompt` adds the standard mandate and guardrails to every provisioned agent.
- `src/app/layout.tsx` metadata, Open Graph, Twitter card and JSON-LD (WebSite, Organization, SoftwareApplication feature list, FAQPage) repositioned. `src/app/about/page.tsx`, `public/llms.txt`, `public/llms-full.txt` section 1, `public/robots.txt` header and the sitemap date updated to match.
- Navbar: a "Claude Code" link to the MCP section.

Not changed on purpose: prices and credit amounts (a founder decision), the Memory page, the blog posts, the OG image file.
