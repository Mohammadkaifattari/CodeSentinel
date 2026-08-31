import Link from "next/link";
import { listRuns } from "@/lib/persistence/repos";
import { RunsTable } from "@/components/run/RunsTable";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const runs = listRuns();

  return (
    <div className="p-6 max-w-[72rem]">
      <header className="mb-6">
        <h1
          className="font-display font-medium text-[var(--text-display)]"
          style={{ letterSpacing: "var(--tracking-display)", lineHeight: "var(--leading-display)" }}
        >
          Runs
        </h1>
        <p className="mt-1 text-body text-foreground-muted max-w-[var(--measure-prose)]">
          Every CodeSentinel analysis is a permanent, addressable document. Runs
          persist to a local SQLite store and remain shareable at a stable URL.
        </p>
      </header>

      <div className="mb-6">
        <Link
          href="/runs/new"
          className="inline-flex items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-ui font-medium text-accent-contrast transition-colors duration-150 hover:bg-accent-hover"
        >
          Start a new review
        </Link>
      </div>

      {runs.length === 0 ? (
        <EmptyRuns />
      ) : (
        <RunsTable runs={runs} />
      )}
    </div>
  );
}

function EmptyRuns() {
  return (
    <div className="rounded-md border border-border rule-pattern p-8 text-center">
      <p className="font-mono text-[var(--text-mono-sm)] text-foreground-faint">
        no-runs
      </p>
      <p className="mt-2 text-body text-foreground-muted">
        No analysis runs yet. Start one to trace a vulnerability from source to
        sink.
      </p>
    </div>
  );
}
