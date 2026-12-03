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
- MVP+2: the daily brief, on the dashboard and Telegram.
- MVP+3: homepage repositioning to "the AI OS for D2C brands."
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
