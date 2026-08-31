"use client";

import { useRouter } from "next/navigation";
import type { Run } from "@/lib/domain/run";
import { StatusDot } from "@/components/shared/StatusDot";
import { ModeBadge } from "@/components/shared/ModeBadge";

export function RunsTable({ runs }: { runs: Run[] }) {
  const router = useRouter();

  return (
    <div className="rounded-md border border-border overflow-x-auto">
      <table className="w-full text-left table-dense">
        <thead>
          <tr className="border-b border-border text-caption uppercase tracking-wide text-foreground-faint">
            <th className="px-3 py-2 font-medium">Run</th>
            <th className="px-3 py-2 font-medium">Target</th>
            <th className="px-3 py-2 font-medium">Mode</th>
            <th className="px-3 py-2 font-medium">Status</th>
            <th className="px-3 py-2 font-medium text-right">Started</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr
              key={run.id}
              onClick={() => router.push(`/runs/${run.id}`)}
              className="border-b border-border last:border-b-0 hover:bg-surface-raised transition-colors duration-150 cursor-pointer"
            >
              <td className="px-3 py-2">
                <span className="font-mono text-[var(--text-mono-sm)] text-foreground">
                  {run.id}
                </span>
              </td>
              <td className="px-3 py-2 text-ui text-foreground-muted">
                {run.target}
              </td>
              <td className="px-3 py-2">
                <ModeBadge mode={run.mode} />
              </td>
              <td className="px-3 py-2">
                <StatusDot status={run.status} label={run.status} />
              </td>
              <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] text-foreground-faint tabular">
                <span suppressHydrationWarning>
                  {run.startedAt ? formatTime(run.startedAt) : "—"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.toLocaleDateString("en-GB")} ${d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })}`;
}
