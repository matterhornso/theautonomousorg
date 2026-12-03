import { Pill, RelativeTime } from "./primitives";
import { BriefButton } from "./brief-button";
import type { DailyBrief } from "@/lib/daily-brief";
import { humanDate } from "@/lib/daily-brief";

/**
 * The founder's daily brief, Soma-style: Done / Next / Blocked / Need from
 * you / By. Written by the CEO agent from what the platform recorded.
 */
export function DailyBriefCard({ companyId, brief }: { companyId: string; brief: DailyBrief | null }) {
  if (!brief) {
    return (
      <section className="-mx-6 px-6 py-8 border-y border-neutral-200/80 bg-[rgba(212,168,83,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">Daily brief · from the CEO agent</span>
            <h2 className="font-[family-name:var(--font-serif)] text-[24px] tracking-tight text-primary">No brief yet.</h2>
            <p className="text-[13.5px] text-neutral-600 max-w-[60ch]">
              Every morning the CEO agent reads what the agents did and writes you a short brief: Done, Next, Blocked, Need from you, By. It lands here and on Telegram.
            </p>
          </div>
          <BriefButton companyId={companyId} hasBrief={false} />
        </div>
      </section>
    );
  }

  const blocks: Array<{ label: string; items: string[]; tone?: "warning" | "danger" }> = [
    { label: "Done", items: brief.sections.done },
    { label: "Next", items: brief.sections.next },
    { label: "Blocked", items: brief.sections.blocked, tone: "danger" },
    { label: "Need from you", items: brief.sections.needFromYou, tone: "warning" },
    { label: "By", items: brief.sections.by },
  ];

  return (
    <section className="-mx-6 px-6 py-8 border-y border-neutral-200/80 bg-[rgba(212,168,83,0.04)] flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
        <div className="flex flex-col gap-2">
          <span className="inline-flex items-center gap-3 text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">
            Daily brief · {humanDate(brief.forDate)}
            {brief.telegramSentAt ? <Pill tone="success">Sent to Telegram</Pill> : <Pill tone="neutral">Dashboard only</Pill>}
            {!brief.llmRan && <Pill tone="neutral">From records</Pill>}
          </span>
          <h2 className="font-[family-name:var(--font-serif)] text-[26px] leading-[1.15] tracking-tight text-primary max-w-[40ch]">
            {brief.headline}
          </h2>
          <span className="text-[12px] text-neutral-500">
            Written <RelativeTime ts={brief.createdAt} />
            {brief.modelUsed ? ` · ${brief.modelUsed}` : ""}
          </span>
        </div>
        <BriefButton companyId={companyId} hasBrief />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {blocks.map((b) => (
          <div key={b.label} className="flex flex-col gap-2 min-w-0">
            <span
              className={`text-[10.5px] uppercase tracking-[0.14em] ${
                b.tone === "danger" && b.items.length ? "text-[#B33A3A]" : b.tone === "warning" && b.items.length ? "text-[#7a5212]" : "text-neutral-500"
              }`}
            >
              {b.label}
            </span>
            {b.items.length === 0 ? (
              <span className="text-[13px] text-neutral-400 italic">Nothing.</span>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {b.items.map((it, i) => (
                  <li key={i} className="text-[13.5px] text-neutral-800 leading-snug">
                    {it}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {!brief.telegramSentAt && (
        <p className="text-[12px] text-neutral-500">
          To get this on Telegram each morning, open the workspace bot and send <code className="font-[family-name:var(--font-mono)]">/register &lt;code&gt;</code>. Then the 06:00 IST cron delivers it.
        </p>
      )}
    </section>
  );
}
