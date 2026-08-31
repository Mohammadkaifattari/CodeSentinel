import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getRun,
  listFindings,
  listTracedSteps,
} from "@/lib/persistence/repos";
import { FindingsTable } from "@/components/findings/FindingsTable";
import { FindingsExport } from "@/components/findings/FindingsExport";

export const dynamic = "force-dynamic";

export default async function FindingsPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = await params;
  const run = getRun(runId);
  if (!run) notFound();

  const findings = listFindings(runId);

  const confirmed = findings.filter(
    (f) => f.verificationState === "confirmed",
  ).length;
  const needsReview = findings.filter(
    (f) => f.verificationState === "needs_review",
  ).length;
  const discarded = findings.filter(
    (f) => f.verificationState === "discarded",
  ).length;

  return (
    <div className="p-6">
      <header className="mb-5">
        <div className="flex items-center gap-3">
          <Link
            href={`/runs/${runId}`}
            className="text-ui text-foreground-muted hover:text-accent transition-colors"
          >
            ← Run {runId}
          </Link>
        </div>
        <h1 className="mt-2 font-display font-medium text-[var(--text-title)]">
          Findings
        </h1>
      </header>

      <div className="flex items-center gap-3 border-b border-border pb-3 text-ui">
        <Segment active={confirmed > 0} label={`Confirmed (${confirmed})`} />
        <span className="text-foreground-faint">·</span>
        <Segment
          active={needsReview > 0}
          label={`Needs review (${needsReview})`}
        />
        <span className="text-foreground-faint">·</span>
        <Segment active={discarded > 0} label={`Discarded (${discarded})`} />
      </div>

      <FindingsTable
        runId={runId}
        findings={findings}
        tracedStepCounts={findings.reduce<Record<string, number>>((acc, f) => {
          acc[f.id] = listTracedSteps(f.id).length;
          return acc;
        }, {})}
      />

      <div className="mt-6">
        <FindingsExport findings={findings} runId={runId} />
      </div>
    </div>
  );
}

function Segment({ active, label }: { active: boolean; label: string }) {
  return (
    <span
      className={`text-ui ${active ? "text-foreground font-medium" : "text-foreground-faint"}`}
    >
      {label}
    </span>
  );
}
