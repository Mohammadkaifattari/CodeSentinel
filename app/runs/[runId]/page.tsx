import Link from "next/link";
import { notFound } from "next/navigation";
import { getRun, listEvents, listPhases, listFindings } from "@/lib/persistence/repos";
import { RunHeader } from "@/components/run/RunHeader";
import { PhaseRail } from "@/components/run/PhaseRail";
import { TrajectoryStream } from "@/components/run/TrajectoryStream";
import { RunSummary } from "@/components/run/RunSummary";

export const dynamic = "force-dynamic";

export default async function RunPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = await params;
  const run = getRun(runId);
  if (!run) notFound();

  const events = listEvents(runId);
  const phases = listPhases(runId);
  const findings = listFindings(runId);

  const isFinished =
    run.status === "completed" ||
    run.status === "completed_with_errors" ||
    run.status === "failed" ||
    run.status === "cancelled";

  return (
    <div className="flex h-screen flex-col">
      <RunHeader run={run} findingCount={findings.length} />
      <PhaseRail phases={phases} runStatus={run.status} mode={run.mode} />

      {isFinished && (
        <div className="border-b border-border px-4 pt-4">
          <RunSummary run={run} phases={phases} findings={findings} />
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <h2 className="text-ui font-medium text-foreground-muted">
              Agent trajectory
            </h2>
            <div className="flex items-center gap-4 text-caption text-foreground-faint">
              <Link
                href={`/runs/${runId}/findings`}
                className="text-ui text-foreground-muted hover:text-accent transition-colors"
              >
                Findings ({findings.length})
              </Link>
              <Link
                href={`/runs/${runId}/trajectory`}
                className="text-ui text-foreground-muted hover:text-accent transition-colors"
              >
                Full log
              </Link>
            </div>
          </div>
          <TrajectoryStream
            runId={runId}
            initialEvents={events}
            live={!isFinished}
          />
        </div>
      </div>
    </div>
  );
}
