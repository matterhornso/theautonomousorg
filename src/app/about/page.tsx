import { Navbar } from "../components/navbar";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description:
    "The Autonomous is the AI operating system for D2C brands: six standard agents for sales, marketing, finance, supply chain and operations, sharing your brand's brain, waiting for your approval. Built by Chainflux by running Soma end to end.",
  alternates: { canonical: "https://www.theautonomous.org/about" },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-surface">
      <Navbar />
      <div className="max-w-3xl mx-auto px-6 lg:px-8 pt-28 pb-20">
        <p className="text-xs uppercase tracking-wider text-accent-ink font-medium mb-3">
          About
        </p>
        <h1 className="font-[family-name:var(--font-serif)] text-4xl tracking-tight mb-4">
          The AI operating system for D2C brands.
        </h1>
        <p className="text-lg text-neutral-600 leading-relaxed mb-12 max-w-[680px]">
          The Autonomous gives the founder of a consumer brand one place to run
          sales, marketing, finance, supply chain and operations with AI. Six
          standard agents share the brand&apos;s brain, propose the week&apos;s
          work, and wait for the founder&apos;s yes before anything is
          published, sent or spent.
        </p>

        <div className="prose prose-neutral max-w-none space-y-10 text-[15px] leading-relaxed text-neutral-600">
          <section>
            <h2 className="font-[family-name:var(--font-serif)] text-2xl text-primary tracking-tight mb-3">
              What we do
            </h2>
            <p className="mb-3">
              A direct-to-consumer brand runs on a small, known set of tools: a
              Shopify store, a social scheduler, an email tool, a ledger,
              WhatsApp and Telegram. Because that surface is bounded, AI agents
              can actually operate it rather than describe it. The Autonomous
              wires six standard agents to those tools and to one shared brand
              brain, and puts an approval queue between the agents and the
              world.
            </p>
            <p>
              The agents are standard: CEO, Marketing, Sales, Finance, Supply
              chain and Operations, each with a mandate, what it owns, what it
              produces and the lines it never crosses. What makes them yours is
              your brand&apos;s brain: voice, products, prices, campaign, rules,
              memory and every lesson from your decisions. The same agents are
              available as an MCP server inside Claude Code and Codex.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-serif)] text-2xl text-primary tracking-tight mb-3">
              How it works
            </h2>
            <ol className="space-y-3 list-decimal pl-5">
              <li>
                <span className="font-medium text-primary">Connect your brand.</span>{" "}
                Enter your store URL. We read what you sell and how you sound,
                and set up the six agents with your brand brain. Connect
                Shopify, Typefully and Telegram when you are ready.
              </li>
              <li>
                <span className="font-medium text-primary">The agents propose.</span>{" "}
                Marketing drafts posts, Finance reconciles orders and refunds,
                Supply chain reports the batch. Anything needing a decision
                lands in one inbox.
              </li>
              <li>
                <span className="font-medium text-primary">You approve.</span>{" "}
                From the dashboard, Telegram or Claude Code. Every decision is
                recorded and becomes a lesson.
              </li>
              <li>
                <span className="font-medium text-primary">It executes and reports.</span>{" "}
                Approved posts go to Typefully. Each morning the CEO agent
                sends a brief: Done, Next, Blocked, Need from you, By.
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-serif)] text-2xl text-primary tracking-tight mb-3">
              Built by running Soma
            </h2>
            <p className="mb-3">
              We do not build this in the abstract. Tenant one is{" "}
              <a
                href="https://getsoma.store"
                className="text-accent-ink hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Soma
              </a>
              , a non-alcoholic craft beer brand from Bangalore, run by the same
              founder. Every feature has to earn its place by running a real
              Soma workflow: drafting its posts inside its brand rules,
              preparing its cash review, tracking its production batch,
              briefing its founder. When the platform runs Soma end to end, it
              is offered to similar brands.
            </p>
            <p>
              The Autonomous is built by Chainflux and founded by Abhinav
              Ramesh. Every agent runs on Claude Sonnet 4.6 by default, with
              bring-your-own-model support. Each brand runs in an isolated
              tenant with row-level security on every database read, credentials
              are encrypted at rest, and customer data is never used to train
              AI models.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-serif)] text-2xl text-primary tracking-tight mb-3">
              Get in touch
            </h2>
            <p>
              Running a consumer brand and want to be among the first on the
              platform? Reach us at{" "}
              <a
                href="mailto:hello@theautonomous.org"
                className="text-accent-ink hover:underline"
              >
                hello@theautonomous.org
              </a>{" "}
              or visit our{" "}
              <a href="/contact" className="text-accent-ink hover:underline">
                contact page
              </a>
              . You can also follow{" "}
              <a
                href="https://twitter.com/chainflux"
                className="text-accent-ink hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                @chainflux
              </a>{" "}
              on X.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
