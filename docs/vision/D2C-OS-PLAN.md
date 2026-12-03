# The Autonomous: the AI operating system for D2C brands

**Built by running Soma end to end. Then sold to brands like Soma.**

Author: Abhinav Ramesh with Claude. Date: 2 December 2026. Status: draft for founder approval.

---

## 1. The objective, in one paragraph

The Autonomous becomes the single place a direct-to-consumer founder runs their whole company with AI: sales, marketing, finance, supply chain and operations. We do not build it in the abstract. We build it by making it run **Soma** (Getsoma Foods and Beverages Pvt Ltd, non-alcoholic craft beer, Bangalore) end to end, with the founder approving the actions that matter. When Soma's weekly operating work runs through the platform, we have a product with a real customer behind it, and we start selling it to similar D2C brands. Soma is tenant number one and the proof.

Rule for every feature from here: **it must earn its place by running a real Soma workflow.** If it does not move Soma, it waits.

---

## 2. Where we actually are today

### 2a. The Autonomous (the product) as of 2 December 2026

What works end to end:
- **Shopify Editor**: plain-English prompt, AI plans catalogue edits, apply and roll back against a live store, plus competitor insights. Already connected to **Soma's own Shopify store** (`zizrev-ej.myshopify.com`).
- **Telegram timesheet bot** (the JAA vertical).
- The admin shell: overview, agents, approvals, notifications, memory and documents (vault), integrations, billing, provisioning. Clerk auth, Supabase Postgres, Railway, live at www.theautonomous.org.
- Real plumbing that is built but barely used: the agent runner (tool loop, budgets, lessons), the `agent_runs`, `lessons`, `approval_callbacks` and `admin_notifications` tables, scheduled tasks and cron, the WhatsApp and Telegram bridges, the BYOM model router, the inter-agent `@mention` relay, the Vault (pgvector, Cohere embeddings), the Tally accounting ingest, Apollo and Instantly connectors, and a proven database-level tenant isolation mechanism ready to switch on (`CUTOVER.md`).

What is still demo or mock:
- The agent grid and agent run pages show fixture data. "Configure" and "Run now" are stubs.
- The company brain is empty. The knowledge graph tables (migration 007) are not applied and conflict with an older `conversations` table.
- The integrations grid is mock. No embedding key is set, so semantic search is off.
- Positioning is generic: "AI agents for every role in your company, 15 roles".

### 2b. Soma (the business) as of 2 December 2026

- Non-alcoholic craft beer, under 0.5% ABV, "Brewed Bold. No Hangovers." Pivoted from sparkling water in July 2026.
- Five styles: Sundowner (lager), Juice Riot (IPA), Sunday Wit (Belgian wit), Dark Arts (stout), Dark Arts Espresso.
- Right now: the previous batch is sold out. Taking **paid pre-orders for the December 2026 production batch**. First launch is **Sunday Wit in 330 ml bottles**, first batch by end of December, other flavours **February 2027**.
- Price ladder: 200 ml ₹99, 250 ml can ₹119, 330 ml bottle ₹139, 500 ml can ₹199 (pre-order), with MRPs above.
- Stack: Next.js site (getsoma.store), Shopify checkout (shop.getsoma.store), Expo mobile app, SOMA Coins loyalty wallet, Brevo email, Typefully social.
- Supply: contract brewing route (C-Brewmaster, Hanoi) plus a studied Bangalore nano-brewery; glass, cans and ingredient sourcing; FSSAI and label compliance in progress; delivery coverage being set for Bangalore and Chennai.
- Go to market: direct online pre-orders, founder-led Bangalore venue sales, a distributor catalogue and trade terms (25% retail, 10% distributor), a creator programme.
- People: founder on funding, pricing, brand, route to market; draft agreements for product/production (Ferment Formula) and brewing/distribution advice (Pradeep Gidwani).

### 2c. How Soma is run today (this is the spec for the product)

Soma already runs on a hand-built AI workforce in `/Users/abhinavramesh/sparkling_water/`:
- A **CEO coordinator** plus nine department agents: Sales, Marketing, Website and Search, Legal, Sourcing, Brewing and Recipe Development, Factory Design and Safety, Finance, New Product Ideas.
- **Check-ins four times a day** (00:00, 06:00, 12:00, 18:00 India time), ending 20 December. Morning priorities at 06:00, Monday cash review at 06:00, evening consolidation at 18:00.
- A **living company brain**: `SOMA-WORKING-CONTEXT.md` (720 KB), plus `operations/` (mandates, decisions log, task board, runbooks, reporting rules) and over one hundred dated `reports/` folders.
- **Hard action boundaries**: local work is never permission to deploy, publish, send, spend, or change Shopify. The founder approves each of those.
- **Founder rules**: plain English, full sentences, "Done / Next / Blocked / Need from you / By"; athletic, hip, clear brand voice; a top-model policy; confidential plant and partner details kept out of shared context.

Every one of those is a product feature waiting to be built properly. **The job is to move Soma's operating system out of markdown files and chat windows and into The Autonomous.**

---

## 3. What the product is: the AI OS for D2C brands

### 3a. Positioning

"Run your D2C brand with AI. One place for sales, marketing, finance, supply chain and operations. You approve, it executes."

- Buyer: the founder of a consumer brand doing five jobs at once.
- Proof: Soma, a real brand, run on the platform, with real numbers.
- Why now: the D2C tool surface is bounded and known, so the agents can actually do the work, not just talk about it.

### 3b. The six agents (five functions plus the coordinator)

Soma's nine departments fold into the five the founder named, plus the CEO:

| Agent | Soma departments it absorbs | What it owns for a D2C brand |
|---|---|---|
| **CEO (coordinator)** | CEO coordinator | The daily brief, routing, task board, decisions log, approvals, "what needs you" |
| **Marketing** | Marketing, Website and Search, New Product Ideas | Content and social, SEO/AEO/GEO, email journeys, creators and collabs, brand consistency, the storefront's words and images |
| **Sales** | Sales | Online store and pre-orders, B2B and venue outreach, distributor catalogue and trade terms, lead and account tracking, follow-ups |
| **Finance** | Finance | Pricing and margins, landed cost, cash and runway, order and refund reconciliation, GST, the weekly cash review |
| **Supply chain** | Sourcing, Brewing and Recipe Development, Factory Design and Safety | Vendors and materials, contract manufacturing and batches, compliance and labels (FSSAI), inventory, delivery coverage and logistics |
| **Operations** | Legal, the website/app/checkout engineering, the coordinator's admin | Storefront, app, checkout and loyalty running correctly; release gates; legal and licence tracking; the platform's own hygiene |

The generic fifteen-role library stays available as custom agents. It leaves the front page.

### 3c. The four product principles (all taken from how Soma is run)

1. **Propose, then approve.** Agents research, draft, prepare and queue. Anything with a real-world consequence (publish, send, spend, deploy, change the store, sign) lands in the founder's approvals inbox. Nothing external happens without a yes. This is the trust mechanism that makes a founder hand over the company.
2. **One brain.** Every agent reads from and writes to the same company memory: brand, products, prices, decisions, commitments, lessons, documents, recent activity. Confidential material has access tiers.
3. **A cadence the founder can live with.** A short daily brief at set times, in plain English, in the format Done / Next / Blocked / Need from you / By. On the dashboard and on WhatsApp or Telegram.
4. **Real tools, not descriptions of tools.** Each agent is wired to the D2C tool belt and actually operates it.

### 3d. The D2C tool belt (by function)

| Function | Tools | Status in the codebase today |
|---|---|---|
| Marketing | Instagram/X/LinkedIn via Typefully, Brevo and Klaviyo email, Google Search Console and GA4, the brand's own site/CMS | Typefully and Klaviyo connectors exist in the workspace; Brevo used by Soma; GSC/GA4 not wired |
| Sales | Shopify (orders, customers, products), WhatsApp and email outreach, a CRM (HubSpot exists; or in-platform contacts), Apollo for B2B lists | Shopify client built; HubSpot and Apollo connectors exist; contacts table exists |
| Finance | Shopify orders and refunds, Tally accounting, bank and payment feeds (Razorpay, Stripe), a pricing and cost model in the brain | Tally ingest built; Stripe billing exists; reconciliation logic has known gaps |
| Supply chain | Vendor and PO tracking, batch and inventory records, compliance document vault, Shopify shipping zones, courier or 3PL APIs | Vault exists; shipping zones via Shopify; vendor/batch models not built |
| Operations | The storefront and app repos, deploy and release checks, legal/licence tracker, the platform's approvals, scheduler and channels | Approvals, notifications, cron, Telegram and WhatsApp bridges all exist |

---

## 4. "End to end" for Soma, function by function

Each function below lists the jobs, the Soma workflows that prove it, the approval gates, and what "running" means.

### Marketing
- Jobs: weekly content calendar; social queue for Instagram and X in the Sunny Social voice; SEO/AEO/GEO upkeep of the site and `llms-full.txt`; email journeys (welcome, flavour quiz, pre-order updates, batch updates) in Brevo; creator and brand-collab outreach lists; brand-consistency review of every asset against the guidelines.
- Soma proof: the existing social queues get produced, reviewed and published through the platform; the pre-order email journeys go live; a weekly search report.
- Gates: every post, email send and site publish needs approval.
- Running means: a real week of Soma marketing happens in the platform, with the founder only approving.

### Sales
- Jobs: pre-order merchandising and stock status on Shopify; the venue and B2B pipeline (Bangalore list, outreach scripts, follow-ups over WhatsApp and email); the distributor catalogue and trade terms; lead capture into one contacts list; weekly pipeline brief.
- Soma proof: December pre-orders tracked; first venue accounts worked through the pipeline; distributor conversations logged.
- Gates: any outbound message, price change, discount or Shopify write needs approval.
- Running means: pre-orders and the B2B pipeline live in the platform, not in CSVs.

### Finance
- Jobs: the price ladder, margins and landed cost per format held in the brain and kept current; order, refund and SOMA Coins reconciliation (closing the atomicity and refund-reversal gaps); cash and runway; GST; the Monday cash review brief.
- Soma proof: a trusted weekly cash and P&L view; every pre-order reconciled.
- Gates: any payment, refund or spend needs approval; the agent prepares, the founder releases.
- Running means: the founder trusts the numbers on the dashboard.

### Supply chain
- Jobs: vendor and purchase-order tracking (glass, cans, labels, ingredients); contract-brew batch tracking for the December run; FSSAI, label and licence checklist with the documents in the vault; inventory by format; delivery coverage and shipping zones for Bangalore and Chennai, then more cities.
- Soma proof: the December batch, its labels and its delivery coverage are tracked from order to doorstep.
- Gates: any purchase, supplier commitment or regulatory filing needs approval.
- Running means: the founder can see batch, stock and compliance status without asking anyone.

### Operations
- Jobs: storefront, app, checkout and loyalty health checks and release gates; the legal and licence tracker; the task board and decisions log; the daily brief; keeping the brain current; the platform's own uptime.
- Soma proof: the current file-based operating system (check-ins, task board, decisions, reports) is retired because the platform does it.
- Gates: deploys and any customer-facing change need approval.
- Running means: Soma's day runs on the platform's clock, not on a markdown file.

---

## 5. Architecture: how the codebase delivers this

All of this builds on what already exists in `theautonomousorg`.

1. **Soma as a tenant.** A `companies` row for Getsoma, the founder as owner, the brand profile. The proven RLS cutover (`CUTOVER.md`) is switched on before a second tenant arrives.
2. **The brain, for real.** Ingest Soma's context into the Vault and Memory: brand guidelines, `site-config` (products, prices), `llms-full.txt`, `operations/` (mandates, decisions, policies), the working context, recent reports. Requires: an embedding key (Cohere or OpenAI), fixing the migration 007 conflict so persons, decisions and commitments exist, and a folder/file ingest pipeline. Add access tiers so confidential plant and partner details never reach shared context.
3. **Real agent runs.** Wire the existing `AgentRunner` to real tools, persist every run to `agent_runs`, write lessons on completion, and make `/admin/agents` read real data. "Configure" edits an agent's instructions, tools and model; "Run now" starts a real run.
4. **The approvals inbox.** The existing `approval_callbacks` and `admin_notifications` tables become the founder's inbox. Every tool with a real-world effect is flagged `requiresApproval`. Soma's boundary policy becomes product configuration: a default-strict list of gated actions per tenant.
5. **The daily brief.** The existing scheduler and cron run the check-ins. Each run produces the brief in the founder's format and pushes it to the dashboard and to Telegram or WhatsApp (both bridges exist).
6. **The tool belt as integrations.** Each connector is a typed tool bound to an agent, with per-tenant credentials stored encrypted (the `user_api_keys` flow). Order of wiring: Shopify (exists), Brevo, Typefully, Google Search Console and GA4, WhatsApp, Tally, HubSpot or in-platform CRM, courier.
7. **Model policy per agent.** Soma currently mandates a top model (`gpt-6-astra`). The BYOM router already supports per-tenant and per-agent model choice, so Soma can keep its policy while the platform defaults to Claude.
8. **The coordinator as the front door.** The CEO agent receives founder messages on any channel, routes to the right agent via the existing `@mention` relay, and keeps the task board and decisions log in the platform.

---

## 6. The phased plan

Each phase has a clear finish line. Nothing is "done" until Soma uses it.

### Phase 0: Foundation (now to mid December, 1 to 2 weeks)
- Rewrite the positioning: homepage, `llms.txt`, metadata, the agent set shown. "The AI OS for D2C brands." Soma named as the flagship.
- Create the Soma tenant and brand profile.
- Build the brain: set an embedding key, fix migration 007, ingest Soma's context, add access tiers.
- Production hygiene: fix the apex domain, set `ENCRYPTION_KEY` and `NODE_ENV`, apply migrations 011 and 012, rotate the exposed secrets.
- Decide the six-agent set and retire the generic grid from the front page.

Finish line: Soma exists in the platform with a populated, searchable brain, and the website says what we are.

### Phase 1: Real execution, proven on Marketing (mid December to early January, 2 to 3 weeks)
- Real agent runs persisted and shown. Configure and Run now work.
- The approvals inbox, wired to a gated action list.
- The daily brief at Soma's check-in times, pushed to Telegram.
- The Marketing agent end to end on Soma: calendar, social queue through Typefully, pre-order emails through Brevo, brand review, search report. Founder approves, agent publishes.

Finish line: one full week of Soma's marketing runs through the platform with the founder only approving.

### Phase 2: Sales and Finance (January, 3 weeks)
- Sales: Shopify pre-order operations; contacts and pipeline in the platform; venue and distributor outreach with gated sends; weekly pipeline brief.
- Finance: the pricing and cost model in the brain; order, refund and coin reconciliation fixed; cash and runway; GST; the Monday cash review brief.

Finish line: pre-orders and the B2B pipeline are tracked in the platform, and the founder trusts the cash view.

### Phase 3: Supply chain and Operations (February, 3 weeks, aligned to the February flavour launch)
- Supply chain: vendors and purchase orders; batch tracking; compliance checklist and document vault; inventory by format; delivery coverage for Bangalore and Chennai.
- Operations: release gates for site, app and store; the task board and decisions log in the platform; the legal and licence tracker; the coordinator as the front door on WhatsApp and Telegram.
- Retire the file-based operating system. Soma's day runs on the platform.

Finish line: the February launch runs through The Autonomous end to end.

### Phase 4: Harden, productize, second tenant (March, 3 to 4 weeks)
- Switch on the RLS cutover. Security, monitoring, SLOs, billing.
- Self-serve onboarding: "connect your Shopify store" builds the brand brain and lights up the six agents with the Soma playbooks as defaults.
- Package the Soma case study with real numbers.
- Land tenant number two, a similar D2C brand, and get Marketing and Sales running for them inside a week.

Finish line: a second brand is live, and we are selling.

---

## 7. What we deliberately do not build

- The generic "every role, every company" story on the front page. It becomes a custom-agents feature.
- The separate executive Memory product (the rowboat fork). Its ideas fold into the one brain. The fork stays parked.
- A skills marketplace, fine-tuning tooling, multi-region hosting, a native app rewrite.
- New verticals. The timesheet bot stays as is; it is not the focus.

---

## 8. How we measure it

- **North star:** the share of Soma's weekly operating work that runs through The Autonomous. Target 80% by the end of Phase 3.
- Marketing: posts and emails published via the platform per week; organic traffic trend.
- Sales: pre-orders and B2B accounts tracked in the platform; outreach sent and replied.
- Finance: orders reconciled to the rupee; the weekly cash brief delivered on time.
- Supply chain: batch, stock and compliance status visible without asking anyone.
- Operations: the file-based check-ins retired; daily brief delivered at every scheduled time.
- Product: hours of founder time saved per week; approvals turnaround; agent run success rate; days to onboard tenant two.

---

## 9. Risks and the decisions I need from the founder

1. **Repositioning.** Narrowing to D2C is a real bet. The existing blog, SEO and generic copy point the other way. Decision: confirm the D2C focus.
2. **Model policy.** Soma mandates `gpt-6-astra`; the platform defaults to Claude. BYOM supports both. Decision: which model each Soma agent uses.
3. **The approval bottleneck.** The founder is the approver, so the brief and the inbox must be fast and clear or the whole thing stalls. Decision: the gated action list and the brief times.
4. **Migration 007.** The knowledge graph tables conflict with an older `conversations` table. It needs a careful schema fix before the brain has decisions and commitments. Decision: approve the fix on the live database.
5. **Confidentiality.** Plant, partner and private expansion details must stay out of the shared brain. Decision: what goes in the restricted tier.
6. **Production hygiene.** The apex domain, secrets rotation, `ENCRYPTION_KEY`, migrations 011 and 012 are still on the founder's list.
7. **Timing.** The December batch and the 20 December end of the current check-in job set the pace. Phase 1 should land before the current operating system stops.

---

## 10. This week

1. Founder reads this plan and confirms the D2C focus and the six-agent set.
2. Start Phase 0: rewrite the positioning, create the Soma tenant, set the embedding key, fix migration 007, ingest the Soma brain.
3. Clear the production hygiene list so tenant one is on a clean foundation.
