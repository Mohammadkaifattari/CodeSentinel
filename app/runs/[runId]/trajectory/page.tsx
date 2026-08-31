import Link from "next/link";
import { notFound } from "next/navigation";
import { getRun, listEvents } from "@/lib/persistence/repos";
import { FullTrajectory } from "@/components/run/FullTrajectory";

export const dynamic = "force-dynamic";

export default async function TrajectoryPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = await params;
  const run = getRun(runId);
  if (!run) notFound();

  const events = listEvents(runId);

  return (
    <div className="p-6 max-w-[72rem]">
      <header className="mb-5">
        <div className="flex items-center gap-3">
          <Link
            href={`/runs/${runId}`}
            className="text-ui text-foreground-muted hover:text-accent transition-colors"
          >
            ← Run {runId}
          </Link>
          <span className="h-4 w-px bg-border" />
          <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint">
            {events.length} events
          </span>
        </div>
        <h1 className="mt-2 font-display font-medium text-[var(--text-display)]">
          Agent trajectory
        </h1>
        <p className="mt-1 max-w-[var(--measure-prose)] text-body text-foreground-muted">
          The structured record of every tool call, plan step, verdict, retry,
          and human checkpoint in this run. No raw model reasoning is captured.
        </p>
      </header>

      <FullTrajectory runId={runId} initialEvents={events} />
    </div>
  );
}
