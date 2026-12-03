"use client";

import { useState, useEffect } from "react";
import { Reveal } from "./reveal";
import { d2cAgents } from "../data";
import { AgentIcon } from "./agent-icons";

/**
 * The six standard D2C agents. Standard means the mandate, what the agent
 * owns and the lines it never crosses are the same for every brand; the
 * brand's own brain (voice, prices, campaign, rules, memory) is what makes
 * them yours.
 */
export function AgentShowcase() {
  const [active, setActive] = useState(1); // start on Marketing
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const interval = setInterval(() => {
      setActive((prev) => (prev + 1) % d2cAgents.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [paused]);

  const agent = d2cAgents[active]!;

  return (
    <div className="grid lg:grid-cols-2 gap-16 items-start">
      <div>
        <Reveal>
          <p className="text-sm text-accent font-medium tracking-wide uppercase mb-3">
            The six standard agents
          </p>
        </Reveal>
        <Reveal delay={75}>
          <h2 className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl lg:text-[42px] tracking-tight mb-4">
            Standard agents.
            <br />
            <span className="text-neutral-400">Your brand&apos;s brain.</span>
          </h2>
        </Reveal>
        <Reveal delay={150}>
          <p className="text-neutral-400 text-lg leading-relaxed mb-10 max-w-lg">
            Every D2C brand gets the same six: a mandate, what each one owns,
            which tools it reaches for and the lines it never crosses. What
            makes them yours is your brand brain: voice, products, prices,
            campaign, rules and everything they learn from your decisions.
          </p>
        </Reveal>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Standard agents">
          {d2cAgents.map((a, i) => (
            <button
              key={a.slug}
              role="tab"
              aria-selected={active === i}
              onClick={() => {
                setActive(i);
                setPaused(true);
              }}
              className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                active === i
                  ? "bg-accent text-primary"
                  : "bg-neutral-800 text-neutral-400 hover:text-surface hover:bg-neutral-700"
              }`}
            >
              {a.title}
            </button>
          ))}
        </div>
      </div>

      <Reveal delay={150}>
        <div
          className="bg-neutral-800/50 border border-neutral-700/50 rounded-2xl p-8 lg:p-10 backdrop-blur-sm"
          onMouseEnter={() => setPaused(true)}
        >
          <div className="flex items-center gap-4 mb-6">
            <AgentIcon role={agent.title} size="lg" variant="accent" />
            <div>
              <h3 className="text-2xl font-semibold">{agent.title} agent</h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-2 h-2 bg-secondary rounded-full" />
                <span className="text-sm text-neutral-400">
                  Proposes &middot; you approve &middot; it executes
                </span>
              </div>
            </div>
          </div>

          <p className="text-neutral-300 leading-relaxed mb-8">{agent.mandate}</p>

          <div className="grid sm:grid-cols-2 gap-6 mb-6">
            <div>
              <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Owns</p>
              <div className="flex flex-wrap gap-1.5">
                {agent.owns.map((item) => (
                  <span
                    key={item}
                    className="px-2.5 py-1 bg-neutral-700/50 border border-neutral-600/30 rounded-md text-xs text-neutral-300"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Connectors</p>
              <div className="flex flex-wrap gap-1.5">
                {agent.connectors.map((conn) => (
                  <span
                    key={conn}
                    className="px-2.5 py-1 bg-accent/10 border border-accent/20 rounded-md text-xs text-accent"
                  >
                    {conn}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Hands back</p>
            <p className="text-sm text-neutral-300">{agent.produces.join(" · ")}</p>
          </div>

          <div className="pt-5 border-t border-neutral-700/50">
            <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">
              Never without your approval
            </p>
            <p className="text-sm text-neutral-300 leading-relaxed">{agent.neverWithoutApproval}</p>
          </div>

          <div className="pt-5 mt-5 border-t border-neutral-700/50">
            <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Ask it</p>
            <div className="flex flex-wrap gap-1.5">
              {agent.starters.map((s) => (
                <span
                  key={s}
                  className="px-2.5 py-1 bg-neutral-900/60 border border-neutral-700/50 rounded-md text-xs text-neutral-400"
                >
                  &ldquo;{s}&rdquo;
                </span>
              ))}
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
