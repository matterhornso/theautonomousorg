import Link from "next/link";
import {
  PageHeader,
  Section,
  Pill,
  Code,
  KeyValue,
  RelativeTime,
  EmptyState,
} from "../_components/primitives";
import {
  ClockIcon,
  SparkleIcon,
  MessageIcon,
} from "../_components/icons";
import { slugify, type PendingApproval } from "../_data/mock";
import { loadApprovalItems, loadResolvedApprovals } from "../_lib/admin-data";
import { resolveTenant } from "../_lib/resolve-tenant";
import { DecideButtons } from "./_components/decide-buttons";
import { PublishStatusCell } from "./_components/publish-status";

/**
 * The founder's inbox. Every item here is something an agent proposed that
 * needs a human yes before it goes anywhere. Approve or reject; a rejection
 * note becomes a lesson the agent reads before its next run.
 */
export default async function ApprovalsPage() {
  const tenant = await resolveTenant();
  const pending = await loadApprovalItems(tenant.firm.id);
  const resolved = await loadResolvedApprovals(tenant.firm.id, 20);

  return (
    <div className="flex flex-col gap-12">
      {pending.length === 0 ? (
        <>
          <PageHeader
            eyebrow={
              <span className="inline-flex items-center gap-2">
                <SparkleIcon className="w-3.5 h-3.5" />
                Approvals · needs your yes
              </span>
            }
            title="Nothing waiting on you."
            description="When an agent drafts something that would go out into the world — a post, an email, a store change — it lands here first. Run an agent to put drafts in this queue."
          />
          <EmptyState
            title="The queue is empty"
            description="Open an agent and press Run now. Its drafts will appear here for your decision."
          />
        </>
      ) : (
        <>
          <PageHeader
            eyebrow={
              <span className="inline-flex items-center gap-2">
                <SparkleIcon className="w-3.5 h-3.5" />
                Approvals · needs your yes
              </span>
            }
            title={`${pending.length} draft${pending.length === 1 ? "" : "s"} need${pending.length === 1 ? "s" : ""} your decision.`}
            description="Agents draft; you decide. Nothing is published until you approve it. Rejecting with a note teaches the agent what to change next time."
          />

          {/* ── Cards: first (featured) + the rest (compact) ─────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-8">
            {pending[0] && <FeaturedApprovalCard a={pending[0]} />}

            <ul className="flex flex-col gap-4">
              {pending.slice(1).map((a) => (
                <li key={a.cardId}>
                  <article className="flex flex-col gap-3 p-5 border border-neutral-200/80 rounded-lg bg-white hover-lift">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">
                        <SparkleIcon className="w-3.5 h-3.5 text-accent" />
                        from {a.escalatedFromRole}
                      </span>
                      <span className="text-[11px] text-neutral-500">
                        <RelativeTime ts={a.sentAt} />
                      </span>
                    </div>
                    <h3 className="font-[family-name:var(--font-serif)] text-[20px] leading-tight tracking-tight text-primary">
                      {a.title}
                    </h3>
                    <p className="text-[13.5px] text-neutral-700 leading-relaxed whitespace-pre-line">
                      {a.body}
                    </p>
                    <div className="flex items-center justify-end gap-3 pt-2 mt-1 border-t border-neutral-200/60">
                      <DecideButtons id={a.cardId} />
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {/* ── Decided ───────────────────────────────────────────────── */}
      <Section
        title="Decided"
        description="Your most recent decisions. Each one is also recorded as a lesson for the agent that drafted it. Approved X posts are pushed to Typefully; Instagram copy is yours to post by hand."
      >
        {resolved.length === 0 ? (
          <div className="text-[14px] text-neutral-500 italic py-6 text-center">
            No decisions yet.
          </div>
        ) : (
          <ul className="divide-y divide-neutral-200/50">
            {resolved.map((r) => (
              <li
                key={r.id}
                className="grid grid-cols-1 sm:grid-cols-[100px_minmax(0,1fr)_auto_140px] items-center gap-4 px-6 py-3 -mx-6 hover:bg-[rgba(212,168,83,0.04)] transition-colors"
              >
                <Pill tone={r.status === "approved" ? "success" : "danger"}>{r.status}</Pill>
                <div className="flex flex-col min-w-0">
                  <span className="text-[14px] text-primary truncate">
                    <span className="text-neutral-500">{r.role} · </span>
                    {r.title}
                  </span>
                  {r.note && (
                    <span className="text-[12.5px] text-neutral-500 truncate">“{r.note}”</span>
                  )}
                  {r.status === "approved" && r.publishStatus === "manual" && (
                    <span className="text-[12.5px] text-neutral-600 whitespace-pre-line mt-1 select-all">{r.body}</span>
                  )}
                </div>
                <PublishStatusCell
                  id={r.id}
                  status={r.publishStatus}
                  url={r.publishUrl}
                  error={r.publishError}
                  mode={r.publishMode}
                />
                <span className="text-[12.5px] text-right">
                  <ClockIcon className="w-3.5 h-3.5 inline-block mr-1 text-neutral-400" />
                  <RelativeTime ts={r.decidedAt} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function FeaturedApprovalCard({ a }: { a: PendingApproval }) {
  return (
    <article className="flex flex-col p-8 border border-neutral-200/80 rounded-xl bg-white relative overflow-hidden">
      <span className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-accent via-accent/70 to-transparent" />

      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-accent-ink font-medium">
          <SparkleIcon className="w-3.5 h-3.5" />
          Next up · drafted by {a.escalatedFromRole}
        </span>
        <span className="text-[11px] text-neutral-500">
          <RelativeTime ts={a.sentAt} />
        </span>
      </div>

      <h2 className="font-[family-name:var(--font-serif)] text-[30px] leading-[1.1] tracking-tight text-primary mt-5">
        {a.title}
      </h2>

      <p className="text-[15.5px] text-neutral-800 leading-relaxed mt-4 max-w-[62ch] whitespace-pre-line">
        {a.body}
      </p>

      <div className="grid grid-cols-2 gap-6 mt-8 pt-6 border-t border-neutral-200/60">
        <KeyValue label="Where it would go">
          <span className="flex items-center gap-1.5">
            <MessageIcon className="w-3.5 h-3.5 text-[#2D5A3D]" />
            {a.title.split(" ")[0]}
          </span>
        </KeyValue>
        <KeyValue label="From run">
          {a.runId ? (
            <Link
              href={`/admin/agents/${slugify(a.escalatedFromRole)}/${a.runId}`}
              className="hover:text-accent transition-colors"
            >
              <Code>{a.runId}</Code>
            </Link>
          ) : (
            <Code>—</Code>
          )}
        </KeyValue>
      </div>

      <div className="flex items-center gap-3 mt-8 pt-6 border-t border-neutral-200/60">
        <DecideButtons id={a.cardId} size="md" />
      </div>
    </article>
  );
}
