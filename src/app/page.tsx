import { Reveal } from "./components/reveal";
import { Navbar } from "./components/navbar";
import { AgentShowcase } from "./components/agent-showcase";
import { d2cAgents } from "./data";
import { WebsiteForm } from "./components/website-form";
import { PricingSignUpButton } from "./components/pricing-cta-button";
import { AgentIcon } from "./components/agent-icons";
import { NewsletterForm } from "./components/newsletter-form";
import { Logo } from "./components/logo";

const steps = [
  {
    number: "01",
    title: "Connect your brand",
    description:
      "Enter your store URL. We read what you sell, how you sound and what stage you are at, and set up the six agents with your brand brain. Connect Shopify, Typefully and Telegram when you are ready.",
  },
  {
    number: "02",
    title: "The agents propose",
    description:
      "Marketing drafts the week's posts. Finance reconciles orders and refunds. Supply chain reports the batch and what needs ordering. Anything that needs a decision lands in one inbox.",
  },
  {
    number: "03",
    title: "You approve",
    description:
      "Approve, reject or edit from the dashboard, from Telegram, or from Claude Code. Every decision becomes a lesson the agent keeps, so next week's drafts need fewer edits.",
  },
  {
    number: "04",
    title: "It executes and reports",
    description:
      "Approved posts go to Typefully. Every morning the CEO agent sends you a short brief: Done, Next, Blocked, Need from you, By. Nothing external happens without your yes.",
  },
];

const principles = [
  {
    title: "Propose, then approve",
    desc: "Agents research, draft, prepare and queue. Anything with a real-world consequence (publish, send, spend, deploy, change the store) waits for your approval. Nothing external happens without a yes.",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
      </svg>
    ),
  },
  {
    title: "One brain",
    desc: "Every agent reads from and writes to the same company memory: brand, products, prices, decisions, commitments, lessons, documents. Finance already knows what Marketing promised in the pre-order post.",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
      </svg>
    ),
  },
  {
    title: "A cadence you can live with",
    desc: "One short brief a day, in plain English, in a fixed shape: Done / Next / Blocked / Need from you / By. On the dashboard and on Telegram. No feed to keep up with.",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    title: "Real tools, not descriptions of tools",
    desc: "The D2C tool surface is bounded and known, so the agents can operate it: Shopify for orders and catalogue, Typefully for social, Telegram and WhatsApp for you, Tally and Stripe for the money.",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
      </svg>
    ),
  },
];

const toolBelt = [
  { fn: "Marketing", tools: ["Typefully (X, Instagram, LinkedIn)", "Brevo", "Klaviyo", "Shopify"] },
  { fn: "Sales", tools: ["Shopify orders and customers", "WhatsApp", "HubSpot", "Apollo"] },
  { fn: "Finance", tools: ["Shopify orders and refunds", "Tally", "Stripe", "Razorpay"] },
  { fn: "Supply chain", tools: ["Vendor and batch records", "Compliance vault", "Shopify shipping zones"] },
  { fn: "Operations", tools: ["Storefront and app health", "Release checks", "Telegram", "WhatsApp"] },
  { fn: "CEO", tools: ["The daily brief", "Approvals inbox", "Task board and decisions log"] },
];

const faqs = [
  {
    q: "What is The Autonomous?",
    a: "The AI operating system for direct-to-consumer brands. One place to run sales, marketing, finance, supply chain and operations with six standard AI agents that share your brand's brain. The agents propose the work; you approve it from one inbox; the platform executes and remembers.",
  },
  {
    q: "Who is it for?",
    a: "The founder of a consumer brand doing five jobs at once: the person who writes the posts, chases the batch, reconciles the refunds and answers the venue on WhatsApp. If you sell a physical product directly to consumers and your week disappears into operating work, this is for you.",
  },
  {
    q: "What are the six agents?",
    a: "CEO (the daily brief, routing, the task board and decisions log), Marketing (social, email, campaigns, brand voice), Sales (pre-orders, store conversion, B2B and venue pipeline, trade terms), Finance (pricing and margins, reconciliation, cash and runway, GST), Supply chain (vendors, purchase orders, batches, compliance and labels, inventory, delivery) and Operations (storefront, app, checkout and loyalty health, release gates, legal and licences). They are the same six for every brand; your brand brain makes them yours.",
  },
  {
    q: "Does anything happen without my approval?",
    a: "No. Agents draft, prepare and queue. Publishing a post, sending a message, spending money, changing a price, deploying, changing the store, committing to a supplier or filing anything all wait for your yes in the approvals inbox. A draft, a plan or a local file is never permission to execute.",
  },
  {
    q: "Can I use the agents from Claude Code or Codex?",
    a: "Yes. The Autonomous is an MCP server. Connect it once with your workspace key and the six agents are available inside Claude Code or Codex with their mandate, brand rules, memory, lessons, pending approvals and connectors already loaded. Type /mcp__autonomous__act_as marketing and the session works as your Marketing agent. Open a second terminal for Finance. Everything they produce lands in the same approval queue.",
  },
  {
    q: "What tools does it connect to?",
    a: "Shopify (orders, customers, catalogue, shipping zones), Typefully for X, Instagram and LinkedIn, Telegram and WhatsApp for you and your customers, Tally and Stripe for the money, HubSpot and Apollo for B2B pipeline, Klaviyo for email. Brevo, Razorpay, Google Search Console, GA4 and courier APIs are next.",
  },
  {
    q: "Is it built on a real brand?",
    a: "Yes. Tenant one is Soma, a non-alcoholic craft beer brand from Bangalore. The platform drafts Soma's posts from Soma's own brand rules, prepares its cash review, tracks its production batch and sends its founder the daily brief. Every feature has to earn its place by running a real Soma workflow before it ships to other brands.",
  },
  {
    q: "Which AI model does it use?",
    a: "Claude Sonnet 4.6 by default. You can bring your own model (GPT, Gemini, Llama, Mistral or any OpenAI-compatible endpoint) and the agents, memory and approval queue stay the same. When you work from Claude Code or Codex, their model does the work and hands the result back.",
  },
  {
    q: "Is my data secure?",
    a: "Each brand runs in an isolated tenant with row-level security on every database read. One workspace key scopes everything, including the MCP server, to one brand. Secrets such as your Typefully key are encrypted at rest and never shown again after you save them. Your data is not used to train models.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* ─── Hero ─────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center grain overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-accent/[0.03] rounded-full blur-[128px] pointer-events-none" />

        <div className="relative z-10 max-w-[1280px] mx-auto px-6 lg:px-8 pt-28 pb-20">
          <div className="max-w-3xl mx-auto text-center">
            <Reveal>
              <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-5">
                The AI operating system for D2C brands
              </p>
            </Reveal>
            <Reveal delay={50}>
              <h1 className="font-[family-name:var(--font-serif)] text-4xl sm:text-5xl lg:text-6xl leading-[1.08] tracking-tight mb-6">
                Run your D2C brand with AI.{" "}
                <span className="italic text-accent">You approve, it executes.</span>
              </h1>
            </Reveal>

            <Reveal delay={100}>
              <p className="text-lg sm:text-xl text-neutral-600 leading-relaxed mb-4 max-w-2xl mx-auto">
                One place for sales, marketing, finance, supply chain and
                operations. Six standard agents, loaded with your brand&apos;s
                brain, propose the week&apos;s work. Nothing is published, sent
                or spent until you say yes.
              </p>
            </Reveal>

            <Reveal delay={150}>
              <p className="text-base sm:text-lg text-neutral-500 leading-relaxed mb-10 max-w-2xl mx-auto">
                Enter your store. We&apos;ll read what you sell and show you which
                agents would do the most for you this week.
              </p>
            </Reveal>

            <Reveal delay={225}>
              <div className="max-w-xl mx-auto">
                <WebsiteForm variant="light" />
              </div>
            </Reveal>

            <Reveal delay={300}>
              <p className="text-sm text-neutral-400 mt-4">
                Free to start &middot; No credit card &middot; Built by running a
                real brand
              </p>
              <p className="text-sm mt-3">
                <a href="#claude-code" className="text-accent-ink font-medium hover:underline">
                  Already work in Claude Code or Codex? Connect the agents &rarr;
                </a>
              </p>
            </Reveal>
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-neutral-400">
          <span className="text-xs tracking-wide uppercase">Learn more</span>
          <svg className="w-4 h-4 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7" />
          </svg>
        </div>
      </section>

      {/* ─── Why this, why now ────────────────────────────── */}
      <section className="py-16 lg:py-24 border-t border-neutral-200">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="min-w-0">
              <Reveal>
                <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-3">
                  Why a D2C brand needs an operating system
                </p>
              </Reveal>
              <Reveal delay={75}>
                <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-6">
                  You are doing five jobs.
                  <br />
                  <span className="text-neutral-400">The AI should do the operating work.</span>
                </h2>
              </Reveal>
              <Reveal delay={150}>
                <p className="text-neutral-500 text-lg leading-relaxed mb-6">
                  A consumer brand runs on a known set of tools: a Shopify
                  store, a social scheduler, an email tool, a ledger, WhatsApp.
                  Because the surface is bounded, AI agents can actually
                  operate it instead of describing it. The founder&apos;s job
                  becomes deciding, not doing.
                </p>
              </Reveal>
              <Reveal delay={225}>
                <p className="text-neutral-500 text-lg leading-relaxed">
                  The Autonomous is built by running one brand end to end
                  first. Every feature has to earn its place by doing real work
                  for that brand before it ships to yours.
                </p>
              </Reveal>
            </div>

            <div className="min-w-0">
              <Reveal delay={150}>
                <div className="space-y-2">
                  {d2cAgents.map((a) => (
                    <div
                      key={a.slug}
                      className="flex items-center gap-3 p-3 bg-white border border-neutral-200/60 rounded-lg hover:shadow-md hover:shadow-neutral-900/[0.04] hover:-translate-y-px transition-all duration-300"
                    >
                      <AgentIcon role={a.title} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{a.title}</p>
                        <p className="text-xs text-neutral-500 truncate">{a.owns.join(" · ")}</p>
                      </div>
                      <div className="w-2 h-2 bg-secondary rounded-full shrink-0" />
                    </div>
                  ))}
                </div>
                <p className="text-xs text-neutral-400 mt-3 text-center">
                  Six standard agents &middot; the same for every brand &middot; your brain makes them yours
                </p>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Proof: Soma ──────────────────────────────────── */}
      <section className="py-16 lg:py-20 bg-surface-mid border-t border-neutral-200">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <Reveal>
              <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-3">
                Tenant one
              </p>
            </Reveal>
            <Reveal delay={75}>
              <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl tracking-tight mb-5">
                Built by running Soma.
              </h2>
            </Reveal>
            <Reveal delay={150}>
              <p className="text-neutral-600 text-lg leading-relaxed">
                <a href="https://getsoma.store" target="_blank" rel="noopener noreferrer" className="text-primary font-medium hover:underline">
                  Soma
                </a>{" "}
                is a non-alcoholic craft beer brand from Bangalore. Its
                Marketing agent drafts the week&apos;s posts from Soma&apos;s own
                brand rules. Finance prepares the cash review. Supply chain
                tracks the batch. The founder approves everything from one
                inbox and gets one brief a day. When it runs Soma end to end,
                it is ready for your brand.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ─── Agents (interactive) ─────────────────────────── */}
      <section id="agents" className="py-24 lg:py-32 bg-primary text-surface relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[600px] bg-accent/[0.04] rounded-full blur-[160px] pointer-events-none" />
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-secondary/[0.03] rounded-full blur-[120px] pointer-events-none" />
        <div className="relative z-10 max-w-[1280px] mx-auto px-6 lg:px-8">
          <AgentShowcase />
        </div>
      </section>

      {/* ─── How it works ─────────────────────────────────── */}
      <section id="how-it-works" className="py-20 lg:py-28 bg-surface-mid">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <Reveal>
            <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-3">
              How it works
            </p>
          </Reveal>
          <Reveal delay={75}>
            <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-16 max-w-2xl">
              From store URL to a workforce
              <br />
              <span className="text-neutral-400">you approve, in four steps.</span>
            </h2>
          </Reveal>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, i) => (
              <Reveal key={step.number} delay={i * 75}>
                <div className="group">
                  <span className="font-[family-name:var(--font-serif)] text-4xl text-accent/20 font-normal group-hover:text-accent/40 transition-colors duration-500">
                    {step.number}
                  </span>
                  <div className="w-full h-px bg-neutral-300 my-4 group-hover:bg-accent transition-colors duration-300" />
                  <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
                  <p className="text-neutral-500 text-sm leading-relaxed">{step.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Principles + the brief ───────────────────────── */}
      <section className="py-24 lg:py-32">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <Reveal>
              <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-3">
                Four rules, taken from how a real brand is run
              </p>
            </Reveal>
            <Reveal delay={75}>
              <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-4">
                Not chatbots.
                <br />
                <span className="text-neutral-400">An operating system with a yes button.</span>
              </h2>
            </Reveal>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-20">
            {principles.map((p, i) => (
              <Reveal key={p.title} delay={i * 50}>
                <div className="p-5 rounded-xl border border-neutral-200/80 bg-white h-full shadow-sm shadow-neutral-900/[0.02] hover-lift">
                  <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center text-surface mb-3">
                    {p.icon}
                  </div>
                  <h3 className="font-semibold text-sm mb-1.5">{p.title}</h3>
                  <p className="text-neutral-500 text-sm leading-relaxed">{p.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <Reveal>
              <div className="bg-white border border-neutral-200 rounded-2xl shadow-xl overflow-hidden max-w-md mx-auto lg:mx-0">
                <div className="bg-[#229ED9] px-4 py-3 flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    CEO
                  </div>
                  <div>
                    <p className="text-white font-medium text-sm">The Autonomous · CEO agent</p>
                    <p className="text-white/70 text-xs">Daily brief · 06:00 · example</p>
                  </div>
                </div>
                <div className="p-5 bg-[#F4F7FA] font-[family-name:var(--font-mono)] text-[13px] leading-relaxed text-neutral-700 space-y-3">
                  <p className="font-semibold text-primary">Wednesday: 3 posts live, cash review ready, one decision needed.</p>
                  <p><span className="font-semibold">Done.</span> Three approved posts scheduled on Typefully. Last week&apos;s orders and refunds reconciled: two exceptions, both explained.</p>
                  <p><span className="font-semibold">Next.</span> Marketing drafts the pre-order reminder email. Supply chain confirms the label proof.</p>
                  <p><span className="font-semibold">Blocked.</span> Nothing.</p>
                  <p><span className="font-semibold">Need from you.</span> Approve or reject the distributor price list (waiting 26h).</p>
                  <p><span className="font-semibold">By.</span> Today, 18:00.</p>
                </div>
              </div>
            </Reveal>

            <div>
              <Reveal>
                <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-3">
                  The daily brief
                </p>
              </Reveal>
              <Reveal delay={75}>
                <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-6">
                  One message a day.
                  <br />
                  <span className="text-neutral-400">Written from the record, not from memory.</span>
                </h2>
              </Reveal>
              <Reveal delay={150}>
                <p className="text-neutral-500 text-lg leading-relaxed mb-8 max-w-lg">
                  The CEO agent reads what the workforce actually did (runs,
                  approvals, publish results, open alerts) and words it in
                  plain English. It is told not to invent anything. If the
                  model fails, you still get a brief written straight from the
                  facts.
                </p>
              </Reveal>
              <Reveal delay={225}>
                <div className="space-y-4">
                  {[
                    "On the dashboard and sent to your Telegram",
                    "Always the same five sections, so you can skim it",
                    "Every pending decision has an age, so nothing quietly waits",
                    "Rewrite it on demand after a busy morning",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-3">
                      <div className="w-5 h-5 bg-secondary/10 rounded-full flex items-center justify-center mt-0.5 shrink-0">
                        <svg className="w-3 h-3 text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <p className="text-neutral-600">{item}</p>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Claude Code & Codex ──────────────────────────── */}
      <section id="claude-code" className="py-24 lg:py-32 bg-primary text-surface relative overflow-hidden">
        <div className="absolute bottom-0 left-0 w-[600px] h-[400px] bg-accent/[0.04] rounded-full blur-[140px] pointer-events-none" />
        <div className="relative z-10 max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <Reveal>
                <p className="text-sm text-accent font-medium tracking-wide uppercase mb-3">
                  Claude Code &amp; Codex
                </p>
              </Reveal>
              <Reveal delay={75}>
                <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-6">
                  Your agents, inside the tools
                  <br />
                  <span className="text-neutral-400">you already work in.</span>
                </h2>
              </Reveal>
              <Reveal delay={150}>
                <p className="text-neutral-400 text-lg leading-relaxed mb-8 max-w-lg">
                  The Autonomous is an MCP server. Connect it once and the six
                  agents are available in Claude Code or Codex with their
                  mandate, your brand rules, memory, lessons, pending approvals
                  and connectors already loaded. No more pasting context by
                  hand, no more &ldquo;act as my marketing team&rdquo;.
                </p>
              </Reveal>
              <Reveal delay={225}>
                <div className="space-y-4">
                  {[
                    "Type act_as marketing and the session is your Marketing agent",
                    "Open a second terminal for Finance; they run in parallel",
                    "Or run an agent on the platform's own model with run_agent",
                    "Whatever they produce lands in the same approval queue",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-3">
                      <div className="w-5 h-5 bg-accent/15 rounded-full flex items-center justify-center mt-0.5 shrink-0">
                        <svg className="w-3 h-3 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <p className="text-neutral-300">{item}</p>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>

            <Reveal delay={150}>
              <div className="bg-neutral-900 border border-neutral-700/60 rounded-2xl overflow-hidden shadow-2xl">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-neutral-800">
                  <span className="w-3 h-3 rounded-full bg-neutral-700" />
                  <span className="w-3 h-3 rounded-full bg-neutral-700" />
                  <span className="w-3 h-3 rounded-full bg-neutral-700" />
                  <span className="ml-3 text-xs text-neutral-500 font-[family-name:var(--font-mono)]">terminal</span>
                </div>
                <pre className="p-5 text-[13px] leading-relaxed font-[family-name:var(--font-mono)] text-neutral-300 whitespace-pre-wrap [overflow-wrap:anywhere]">
                  <span className="text-neutral-500"># connect once (key from Integrations → Claude Code &amp; Codex)</span>
                  {"\n"}
                  <span className="text-accent">$</span> claude mcp add --transport http autonomous \{"\n"}
                  {"    "}https://www.theautonomous.org/api/mcp \{"\n"}
                  {"    "}--header &quot;Authorization: Bearer ta_live_…&quot;{"\n"}
                  {"\n"}
                  <span className="text-neutral-500"># then, in any session</span>
                  {"\n"}
                  <span className="text-accent">&gt;</span> /mcp__autonomous__act_as marketing{"\n"}
                  {"\n"}
                  <span className="text-neutral-500">
                    I am the Marketing agent for Soma. Current campaign: December batch pre-orders. 1 draft waiting for approval. What should I work on?
                  </span>
                </pre>
              </div>
              <p className="text-xs text-neutral-500 mt-3 text-center">
                Codex: add the server to <span className="font-[family-name:var(--font-mono)]">~/.codex/config.toml</span>. Full reference in the Integrations page.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ─── Tool belt ────────────────────────────────────── */}
      <section className="py-20 lg:py-28 bg-surface-mid border-t border-neutral-200">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <Reveal>
              <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-3">
                The D2C tool belt
              </p>
            </Reveal>
            <Reveal delay={75}>
              <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-4">
                Wired to the tools a brand already runs on.
              </h2>
            </Reveal>
            <Reveal delay={150}>
              <p className="text-neutral-500 text-lg max-w-2xl mx-auto">
                Shopify, Typefully, Telegram, WhatsApp, Tally, Stripe, HubSpot,
                Apollo and Klaviyo today. Brevo, Razorpay, Google Search
                Console, GA4 and courier APIs next.
              </p>
            </Reveal>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {toolBelt.map((row, i) => (
              <Reveal key={row.fn} delay={i * 50}>
                <div className="p-5 rounded-xl border border-neutral-200/80 bg-white h-full">
                  <div className="flex items-center gap-3 mb-3">
                    <AgentIcon role={row.fn} size="sm" />
                    <p className="font-semibold text-sm">{row.fn}</p>
                  </div>
                  <ul className="space-y-1.5">
                    {row.tools.map((t) => (
                      <li key={t} className="text-sm text-neutral-500 flex items-start gap-2">
                        <span className="w-1 h-1 rounded-full bg-accent mt-2 shrink-0" />
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Model ────────────────────────────────────────── */}
      <section className="py-20 lg:py-24">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <Reveal>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full text-sm text-neutral-600 mb-6 border border-neutral-200">
                <span className="w-2 h-2 bg-accent rounded-full" />
                Claude Sonnet 4.6 by default &middot; bring your own model
              </div>
            </Reveal>
            <Reveal delay={75}>
              <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-6">
                The agents and the memory stay.
                <br />
                <span className="text-neutral-400">The model is yours to choose.</span>
              </h2>
            </Reveal>
            <Reveal delay={150}>
              <p className="text-neutral-500 text-lg leading-relaxed">
                Claude Sonnet 4.6 is set up out of the box. Swap in GPT, Gemini,
                Llama, Mistral or any OpenAI-compatible endpoint from Settings.
                And when you work from Claude Code or Codex, their model does
                the work and hands the result back to your approval queue.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ─── Pricing ──────────────────────────────────────── */}
      <section id="pricing" className="py-24 lg:py-32 bg-surface-mid border-t border-neutral-200">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-10">
            <Reveal>
              <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-3">
                Pricing
              </p>
            </Reveal>
            <Reveal delay={75}>
              <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-4">
                Pay for what you use.
              </h2>
            </Reveal>
            <Reveal delay={150}>
              <p className="text-neutral-500 text-lg max-w-xl mx-auto">
                Start free. Scale as the agents take on more of the week. No
                contracts, no surprises.
              </p>
            </Reveal>
          </div>

          <div className="grid md:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {[
              {
                name: "Starter",
                price: "Free",
                period: "",
                description: "Try the loop on your brand",
                features: [
                  "1,000 TA credits included",
                  "Then $19 per 1,000 credits",
                  "All six standard agents",
                  "Approvals inbox and daily brief",
                  "Claude Sonnet 4.6 included",
                  "Community support",
                ],
                cta: "Start free",
                featured: false,
              },
              {
                name: "Growth",
                price: "$49",
                period: "/ month",
                description: "For a brand that is selling",
                features: [
                  "5,000 TA credits / month",
                  "Then $15 per 1,000 credits",
                  "Typefully publishing and Telegram brief",
                  "Claude Code and Codex access (MCP)",
                  "Bring your own model",
                  "Priority support",
                ],
                cta: "Get started",
                featured: true,
              },
              {
                name: "Enterprise",
                price: "Custom",
                period: "",
                description: "Several brands or a team",
                features: [
                  "Unlimited TA credits",
                  "Volume discounts",
                  "All connectors",
                  "Custom connectors and agents",
                  "Dedicated support",
                  "Onboarding with your team",
                ],
                cta: "Talk to us",
                featured: false,
              },
            ].map((plan) => (
              <Reveal key={plan.name} delay={plan.featured ? 75 : 0}>
                <div
                  className={`rounded-[1.25rem] h-full ${
                    plan.featured ? "bg-neutral-800/50 p-1.5 shadow-2xl shadow-primary/15" : "bg-neutral-200/40 p-1.5"
                  }`}
                >
                  <div
                    className={`p-6 rounded-[calc(1.25rem-6px)] h-full flex flex-col ${
                      plan.featured
                        ? "bg-primary text-surface relative shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)]"
                        : "bg-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]"
                    }`}
                  >
                    {plan.featured && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-accent text-primary text-xs font-semibold rounded-full">
                        Most popular
                      </div>
                    )}
                    <p className={`text-sm font-medium ${plan.featured ? "text-accent" : "text-accent-ink"}`}>{plan.name}</p>
                    <div className="flex items-baseline gap-1 mt-2 mb-1">
                      <span className="text-3xl font-semibold">{plan.price}</span>
                      {plan.period && (
                        <span className={`text-sm ${plan.featured ? "text-neutral-400" : "text-neutral-500"}`}>{plan.period}</span>
                      )}
                    </div>
                    <p className={`text-sm mb-5 ${plan.featured ? "text-neutral-400" : "text-neutral-500"}`}>{plan.description}</p>

                    <ul className="space-y-2.5 mb-6">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2.5">
                          <svg
                            className={`w-4 h-4 mt-0.5 shrink-0 ${plan.featured ? "text-accent" : "text-secondary"}`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2.5}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                          <span className={`text-sm ${plan.featured ? "text-neutral-300" : "text-neutral-600"}`}>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-auto">
                      {plan.name === "Enterprise" ? (
                        <a
                          href="mailto:hello@theautonomous.org?subject=The%20Autonomous%20for%20our%20brand"
                          className="block w-full py-3 rounded-xl text-sm font-medium text-center transition-all bg-primary text-surface hover:bg-neutral-800"
                        >
                          {plan.cta}
                        </a>
                      ) : (
                        <PricingSignUpButton label={plan.cta} featured={plan.featured} />
                      )}
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FAQ ──────────────────────────────────────────── */}
      <section id="faq" className="py-24 lg:py-32">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            <Reveal>
              <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-3">FAQ</p>
            </Reveal>
            <Reveal delay={75}>
              <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-12">
                Questions founders ask.
              </h2>
            </Reveal>

            <div className="space-y-8">
              {faqs.map((faq, i) => (
                <Reveal key={faq.q} delay={i * 50}>
                  <div className="border-b border-neutral-200 pb-6">
                    <h3 className="font-semibold text-lg mb-2">{faq.q}</h3>
                    <p className="text-neutral-500 text-[15px] leading-relaxed">{faq.a}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Resources ────────────────────────────────────── */}
      <section className="py-24 lg:py-32 bg-surface-mid border-t border-neutral-200">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <Reveal>
              <p className="text-sm text-accent-ink font-medium tracking-wide uppercase mb-3">Resources</p>
            </Reveal>
            <Reveal delay={75}>
              <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-4">
                Why we are building this.
              </h2>
            </Reveal>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              {
                href: "/blog/why-we-are-building-the-autonomous",
                title: "Why we are building The Autonomous",
                desc: "AI should not be a tool you use. It should be the operating system your company runs on.",
              },
              {
                href: "/blog/inside-two-ai-native-companies",
                title: "Inside two AI-native companies",
                desc: "A Shopify brand and an accountancy firm, running on the same platform in different shapes.",
              },
              {
                href: "/blog/ai-agents-vs-chatbots",
                title: "AI agents vs chatbots",
                desc: "Why a brand needs teammates with an approval queue, not a chat window.",
              },
            ].map((post, i) => (
              <Reveal key={post.href} delay={i * 75}>
                <a
                  href={post.href}
                  className="block p-6 bg-white border border-neutral-200/80 rounded-xl h-full shadow-sm shadow-neutral-900/[0.02] hover:shadow-md hover:-translate-y-px transition-all duration-300"
                >
                  <h3 className="font-semibold mb-2">{post.title}</h3>
                  <p className="text-neutral-500 text-sm leading-relaxed">{post.desc}</p>
                  <span className="text-accent-ink text-sm font-medium mt-3 inline-block">Read more &rarr;</span>
                </a>
              </Reveal>
            ))}
          </div>

          <div className="text-center mt-8">
            <a href="/blog" className="text-sm text-accent-ink font-medium hover:underline">
              View all articles &rarr;
            </a>
          </div>
        </div>
      </section>

      {/* ─── Newsletter ───────────────────────────────────── */}
      <section className="py-16 border-t border-neutral-200">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="max-w-xl mx-auto text-center">
            <h3 className="font-semibold text-lg tracking-tight mb-2">Follow the build</h3>
            <p className="text-sm text-neutral-500 mb-5">
              One email when a new agent or connector ships. Written by the founder, from running a real brand.
            </p>
            <NewsletterForm />
          </div>
        </div>
      </section>

      {/* ─── Footer ───────────────────────────────────────── */}
      <footer className="py-10 bg-primary text-neutral-400 border-t border-neutral-800">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start justify-between gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Logo size="small" />
              </div>
              <p className="text-xs text-neutral-500 max-w-xs">
                The AI operating system for D2C brands. Six standard agents,
                your brand&apos;s brain, one approval queue. You approve, it
                executes.
              </p>
            </div>
            <div className="flex gap-12">
              <div>
                <p className="text-xs font-medium text-neutral-300 uppercase tracking-wider mb-3">Product</p>
                <div className="flex flex-col gap-2 text-sm">
                  <a href="/#how-it-works" className="hover:text-surface transition-colors">How it works</a>
                  <a href="/#agents" className="hover:text-surface transition-colors">The six agents</a>
                  <a href="/#claude-code" className="hover:text-surface transition-colors">Claude Code &amp; Codex</a>
                  <a href="/#pricing" className="hover:text-surface transition-colors">Pricing</a>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-neutral-300 uppercase tracking-wider mb-3">Resources</p>
                <div className="flex flex-col gap-2 text-sm">
                  <a href="/blog" className="hover:text-surface transition-colors">Blog</a>
                  <a href="/blog/why-we-are-building-the-autonomous" className="hover:text-surface transition-colors">Why we are building this</a>
                  <a href="/about" className="hover:text-surface transition-colors">About</a>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-neutral-300 uppercase tracking-wider mb-3">Legal</p>
                <div className="flex flex-col gap-2 text-sm">
                  <a href="/privacy" className="hover:text-surface transition-colors">Privacy Policy</a>
                  <a href="/terms" className="hover:text-surface transition-colors">Terms of Service</a>
                  <a href="/contact" className="hover:text-surface transition-colors">Contact Us</a>
                </div>
              </div>
            </div>
          </div>
          <div className="pt-6 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-xs text-neutral-500">&copy; 2026 The Autonomous. All rights reserved.</span>
            <span className="text-xs text-neutral-500">Built by running Soma.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
