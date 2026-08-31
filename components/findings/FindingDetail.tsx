import type { Finding, TracedStep, Review } from "@/lib/domain/finding";
import { getCategoryConfig } from "@/lib/domain/analysis";
import { SeverityBadge } from "@/components/shared/SeverityBadge";
import { VerificationBadge } from "@/components/shared/VerificationBadge";
import { CodeSnippet } from "@/components/shared/CodeSnippet";
import { HumanGate } from "./HumanGate";
import { EvidenceLedger } from "./EvidenceLedger";

export async function FindingDetail({
  finding,
  tracedSteps,
  runId,
  reviews,
}: {
  finding: Finding;
  tracedSteps: TracedStep[];
  runId: string;
  reviews: Review[];
}) {
  const category = getCategoryConfig(finding.category);
  const isDiscarded = finding.verificationState === "discarded";

  return (
    <article className="space-y-8">
      {/* Unverified variant: visually distinct, plainly stated */}
      {isDiscarded && (
        <div className="rounded-md border border-[var(--verify-discarded)] bg-[var(--verify-discarded-bg)] px-4 py-3">
          <p className="text-ui font-medium text-foreground">Not a confirmed finding.</p>
          <p className="mt-1 text-ui text-foreground-muted">
            {finding.discardReason}
          </p>
        </div>
      )}

      {/* Claim */}
      <section>
        <h1 className="font-display font-medium text-[var(--text-display)]">
          {finding.title}
        </h1>
        <div className="mt-3 flex items-center gap-3 flex-wrap">
          <SeverityBadge severity={finding.severity} />
          <VerificationBadge
            state={finding.verificationState}
            showDescription={!isDiscarded}
          />
          {category && (
            <span className="text-ui text-foreground-muted">
              {category.label}
            </span>
          )}
          {finding.cwe && (
            <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint">
              {finding.cwe}
            </span>
          )}
        </div>
        <div className="mt-4 max-w-[var(--measure-prose)]">
          <h3 className="text-ui font-medium text-foreground-muted uppercase tracking-wide mb-1">
            Severity reasoning
          </h3>
          <p className="text-body text-foreground-muted leading-relaxed">
            {finding.severityReasoning}
          </p>
        </div>
      </section>

      {/* Traced path (only for non-discarded findings) */}
      {!isDiscarded && tracedSteps.length > 0 && (
        <section>
          <h2 className="text-ui font-medium text-foreground uppercase tracking-wide mb-3">
            Traced path · source to sink
          </h2>
          <ol className="space-y-4">
            {tracedSteps.map((step, i) => (
              <li key={step.id} className="space-y-1.5">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint">
                    step {i + 1}
                  </span>
                  <span className="font-mono text-[var(--text-mono-sm)] text-foreground-muted">
                    {step.filePath}:{step.startLine}–{step.endLine}
                  </span>
                </div>
                <CodeSnippet
                  code={step.snippet}
                  startLine={step.startLine}
                />
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Evidence ledger */}
      <EvidenceLedger evidence={finding.evidence} runId={runId} />

      {/* Remediation (advisory) */}
      {finding.remediation && (
        <section>
          <h2 className="text-ui font-medium text-foreground uppercase tracking-wide mb-2">
            Suggested remediation
          </h2>
          <p className="max-w-[var(--measure-prose)] text-ui text-foreground-muted mb-3">
            Advisory only. CodeSentinel never applies changes.
          </p>
          <pre className="rounded-md border border-border bg-surface-raised px-3 py-2 font-mono text-[var(--text-mono-sm)] whitespace-pre-wrap">
            {finding.remediation}
          </pre>
        </section>
      )}

      {/* Human decision */}
      <section>
        {reviews.length > 0 && (
          <div className="mb-4 space-y-2">
            <h3 className="text-ui font-medium text-foreground-muted uppercase tracking-wide">
              Prior reviews
            </h3>
            {reviews.map((review) => (
              <div
                key={review.id}
                className="rounded-md border border-border bg-surface-raised px-3 py-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-ui font-medium text-foreground capitalize">
                    {review.action.replace(/_/g, " ")}
                  </span>
                  <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint tabular">
                    {new Date(review.createdAt).toLocaleString("en-GB")}
                  </span>
                </div>
                {review.note && (
                  <p className="mt-1 text-ui text-foreground-muted">{review.note}</p>
                )}
              </div>
            ))}
          </div>
        )}
        <HumanGate findingId={finding.id} />
      </section>
    </article>
  );
}
