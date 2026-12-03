import type { Metadata } from "next";
import { Instrument_Serif, DM_Sans, JetBrains_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { PwaRegister } from "./components/pwa-register";
import "./globals.css";

// Brand fonts wired to the CSS variables consumed in globals.css
// (--font-serif / --font-sans / --font-mono). Instrument Serif is the
// editorial display face, DM Sans the body/UI face, JetBrains Mono for code.
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-instrument-serif",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-dm-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

// Canonical host is www. The apex (theautonomous.org) does not currently
// resolve at the DNS layer — every URL emitted to crawlers, AI agents,
// and social cards must use the www form, or they 404.
const CANONICAL_HOST = "https://www.theautonomous.org";

export const metadata: Metadata = {
  title: {
    default: "The Autonomous — The AI operating system for D2C brands",
    template: "%s | The Autonomous",
  },
  description:
    "Run your D2C brand with AI. One place for sales, marketing, finance, supply chain and operations: six standard agents loaded with your brand's brain propose the work, you approve it from one inbox, the platform executes. Works inside Claude Code and Codex.",
  keywords: [
    "AI for D2C brands",
    "AI operating system for consumer brands",
    "AI agents for Shopify brands",
    "run a D2C brand with AI",
    "AI marketing agent for ecommerce",
    "AI finance agent reconciliation Shopify",
    "AI supply chain agent",
    "approval workflow AI agents",
    "MCP server for business agents",
    "Claude Code MCP agents",
    "Codex MCP server",
    "AI daily brief founder",
    "direct to consumer AI automation",
    "AI agents for small brands India",
    "Typefully Shopify Telegram AI agents",
  ],
  metadataBase: new URL(CANONICAL_HOST),
  alternates: {
    canonical: CANONICAL_HOST,
  },
  openGraph: {
    title: "The Autonomous — The AI operating system for D2C brands",
    description:
      "Six standard agents (CEO, Marketing, Sales, Finance, Supply chain, Operations) share your brand's brain, propose the week's work and wait for your yes. Nothing is published, sent or spent without approval. Callable from Claude Code and Codex.",
    url: CANONICAL_HOST,
    siteName: "The Autonomous",
    images: [
      {
        // PNG first — Facebook, LinkedIn, and Bing Copilot reject SVG.
        url: `${CANONICAL_HOST}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "The Autonomous — The AI operating system for D2C brands",
        type: "image/png",
      },
      {
        url: `${CANONICAL_HOST}/og-image.svg`,
        width: 1200,
        height: 630,
        alt: "The Autonomous — The AI operating system for D2C brands",
        type: "image/svg+xml",
      },
    ],
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Autonomous — The AI operating system for D2C brands",
    description:
      "Run your D2C brand with AI. Six standard agents, your brand's brain, one approval queue. You approve, it executes. Works inside Claude Code and Codex.",
    images: [`${CANONICAL_HOST}/og-image.png`],
    creator: "@chainflux",
    site: "@chainflux",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    // Add Google Search Console + Bing Webmaster verification codes here
    // once the properties are claimed at www.theautonomous.org.
    // google: "your-google-verification-code",
    // other: { "msvalidate.01": "your-bing-verification-code" },
  },
  category: "technology",
};

// JSON-LD structured data for SEO and AEO/GEO.
// Every node uses an explicit @id so other nodes can reference them by graph
// — this lets blog post Article schemas link to the canonical Person/Organization
// without duplicating the data.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${CANONICAL_HOST}/#website`,
      name: "The Autonomous",
      url: CANONICAL_HOST,
      description:
        "The AI operating system for direct-to-consumer brands. Six standard agents (CEO, Marketing, Sales, Finance, Supply chain, Operations) share the brand's brain, propose the work and wait for the founder's approval before anything is published, sent or spent.",
      publisher: { "@id": `${CANONICAL_HOST}/#organization` },
      inLanguage: "en-US",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${CANONICAL_HOST}/blog?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${CANONICAL_HOST}/#organization`,
      name: "The Autonomous",
      legalName: "The Autonomous Org",
      alternateName: ["The Autonomous Org", "TheAutonomous"],
      url: CANONICAL_HOST,
      logo: {
        "@type": "ImageObject",
        url: `${CANONICAL_HOST}/icon.svg`,
        width: 512,
        height: 512,
      },
      foundingDate: "2026",
      description:
        "The Autonomous Org builds The Autonomous, the AI operating system for D2C brands. It is built by running one real brand (Soma, non-alcoholic craft beer, Bangalore) end to end, then offered to similar consumer brands.",
      founder: { "@id": `${CANONICAL_HOST}/#founder` },
      sameAs: [
        "https://twitter.com/chainflux",
        "https://github.com/matterhornso",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "hello@theautonomous.org",
        url: `${CANONICAL_HOST}/contact`,
        availableLanguage: ["English"],
      },
    },
    {
      "@type": "Person",
      "@id": `${CANONICAL_HOST}/#founder`,
      name: "Abhinav Ramesh",
      jobTitle: "Founder",
      worksFor: { "@id": `${CANONICAL_HOST}/#organization` },
      email: "abhinav@chainflux.com",
      url: `${CANONICAL_HOST}/about`,
      sameAs: [
        "https://twitter.com/chainflux",
        "https://github.com/matterhornso",
      ],
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${CANONICAL_HOST}/#software`,
      name: "The Autonomous",
      url: CANONICAL_HOST,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description:
        "The AI operating system for D2C brands. Enter your store URL and six standard agents are set up with your brand's brain: CEO, Marketing, Sales, Finance, Supply chain and Operations. Agents draft, reconcile, track and prepare; every item that needs a decision lands in one approvals inbox; approved work is executed (for example social posts to Typefully) and the CEO agent sends a daily brief to Telegram. The platform is also an MCP server, so the same agents work inside Claude Code and Codex.",
      offers: [
        {
          "@type": "Offer",
          name: "Starter",
          price: "0",
          priceCurrency: "USD",
          description:
            "1,000 free credits on signup. No credit card required.",
        },
        {
          "@type": "Offer",
          name: "Growth",
          price: "49",
          priceCurrency: "USD",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: "49",
            priceCurrency: "USD",
            billingDuration: "P1M",
          },
          description: "5,000 credits per month.",
        },
      ],
      featureList: [
        "Six standard D2C agents: CEO, Marketing, Sales, Finance, Supply chain, Operations",
        "Propose-then-approve: nothing is published, sent, spent or deployed without the founder's approval",
        "One approvals inbox with publish status and retry",
        "Approved social posts pushed to Typefully (X, Instagram, LinkedIn)",
        "Daily brief from the CEO agent in the shape Done / Next / Blocked / Need from you / By, on the dashboard and Telegram",
        "Shared brand brain: system prompt, memory, lessons, documents, recent activity",
        "Closed-loop learning: every decision is recorded as a lesson the agent reads next time",
        "MCP server: the agents are callable from Claude Code and Codex with full context",
        "Connectors: Shopify, Typefully, Telegram, WhatsApp, Tally, Stripe, HubSpot, Apollo, Klaviyo",
        "Bring your own model (Claude Sonnet 4.6 by default)",
        "Per-tenant isolation with row-level security; credentials encrypted at rest",
        "Credits-based pricing (1,000 free credits on signup)",
      ],
      creator: { "@id": `${CANONICAL_HOST}/#organization` },
      provider: { "@id": `${CANONICAL_HOST}/#organization` },
    },
    {
      "@type": "FAQPage",
      "@id": `${CANONICAL_HOST}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "What is The Autonomous?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "The Autonomous is the AI operating system for direct-to-consumer brands. It gives a founder one place to run sales, marketing, finance, supply chain and operations with six standard AI agents that share the brand's brain. The agents propose the work (draft posts, reconcile orders and refunds, report the production batch, prepare proposals); the founder approves each item from one inbox; the platform executes the approved work and sends a short daily brief. It is built by running one real brand, Soma, end to end.",
          },
        },
        {
          "@type": "Question",
          name: "Who is The Autonomous for?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Founders of consumer brands who sell a physical product directly to customers and are doing five jobs at once: writing the posts, chasing the batch, reconciling refunds, answering venues on WhatsApp and keeping the store healthy. It is designed so the founder decides and the agents do the operating work.",
          },
        },
        {
          "@type": "Question",
          name: "What are the six standard agents?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "CEO (the daily brief, routing, the task board and decisions log), Marketing (social posts, email copy, campaigns, brand voice), Sales (pre-orders and store conversion, B2B and venue pipeline, distributor catalogue and trade terms, follow-ups), Finance (pricing and margins, landed cost, order and refund reconciliation, cash and runway, GST), Supply chain (vendors and purchase orders, production batches, compliance and labels, inventory, delivery coverage) and Operations (storefront, app, checkout and loyalty health, release gates, legal and licences). The six are the same for every brand; the brand's own brain (voice, products, prices, campaign, rules, memory and lessons) is what makes them that brand's agents.",
          },
        },
        {
          "@type": "Question",
          name: "Does anything happen without the founder's approval?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Agents research, draft, prepare and queue. Publishing a post, sending a message, spending money, changing a price, deploying, changing the store, committing to a supplier or filing anything all wait for the founder's yes in the approvals inbox. A draft, a plan or a local file is never permission to execute. Each decision is recorded, and rejections become lessons the agent reads next time.",
          },
        },
        {
          "@type": "Question",
          name: "Can the agents be used from Claude Code or Codex?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. The Autonomous is a Model Context Protocol (MCP) server over Streamable HTTP. A workspace API key connects it to Claude Code (claude mcp add --transport http autonomous https://www.theautonomous.org/api/mcp --header \"Authorization: Bearer ta_live_...\") or to Codex via config.toml. The six agents are then available with their mandate, brand rules, memory, lessons, pending approvals and connectors loaded. The act_as prompt makes a session work as one agent; run_agent runs an agent on the platform's model; submit_for_approval, log_run, remember and record_lesson hand local work back. Several agents can run in parallel and everything lands in the same approval queue.",
          },
        },
        {
          "@type": "Question",
          name: "What tools does The Autonomous connect to?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Shopify (orders, customers, catalogue, shipping zones), Typefully for X, Instagram and LinkedIn publishing, Telegram and WhatsApp for the founder and customers, Tally and Stripe for finance, HubSpot and Apollo for B2B pipeline, and Klaviyo for email. Brevo, Razorpay, Google Search Console, GA4 and courier APIs are planned next.",
          },
        },
        {
          "@type": "Question",
          name: "Is The Autonomous free?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "The Starter plan is free with 1,000 credits on signup and no credit card required; additional credits are $19 per 1,000. The Growth plan is $49 per month with 5,000 credits included, Typefully publishing, the Telegram daily brief, Claude Code and Codex access and bring-your-own-model; additional credits are $15 per 1,000. Enterprise plans for several brands or a team have unlimited credits, all connectors, custom connectors and agents and dedicated support, priced on request.",
          },
        },
        {
          "@type": "Question",
          name: "Which AI model does The Autonomous use?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Claude Sonnet 4.6 by default, with no model configuration needed. Growth and Enterprise plans support bring your own model: GPT, Gemini, Llama, Mistral, a fine-tune or any OpenAI-compatible endpoint. The agents, memory and approval queue stay the same when the model changes. When a founder works from Claude Code or Codex, that client's model does the work and hands the result back to the platform.",
          },
        },
        {
          "@type": "Question",
          name: "Is my data secure and private?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Each brand runs in an isolated tenant with row-level security on every database read. One workspace key scopes everything, including the MCP server, to one brand; runs and approvals from other workspaces are refused by id. Credentials such as a Typefully key are encrypted at rest and never shown again after they are saved. All traffic is HTTPS. Conversation data is not used to train AI models.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        className={`${instrumentSerif.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      >
        <head>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          {/* Suppress browser-extension errors (MetaMask et al) from the Next dev overlay. */}
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){var EXT="chrome-extension://";function isExt(s){return typeof s==="string"&&s.indexOf(EXT)===0}window.addEventListener("error",function(e){if(isExt(e.filename))e.stopImmediatePropagation()},true);window.addEventListener("unhandledrejection",function(e){var r=e.reason||{};var stack=(r&&r.stack)||"";var src=(r&&r.fileName)||"";if(isExt(stack)||stack.indexOf(EXT)>-1||isExt(src))e.stopImmediatePropagation()},true);})();`,
            }}
          />
        </head>
        <body>
          <PwaRegister />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
