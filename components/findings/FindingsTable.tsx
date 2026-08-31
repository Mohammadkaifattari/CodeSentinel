"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import type { Finding, Severity } from "@/lib/domain/finding";
import { SeverityBadge } from "@/components/shared/SeverityBadge";
import { VerificationBadge } from "@/components/shared/VerificationBadge";
import { severityRankValue } from "@/lib/domain/analysis";

const ORDER: Record<string, number> = {
  confirmed: 0,
  needs_review: 1,
  discarded: 2,
};

const FILTERS = ["all", "confirmed", "needs_review", "discarded"] as const;
type Filter = (typeof FILTERS)[number];

const FILTER_LABEL: Record<Filter, string> = {
  all: "All",
  confirmed: "Confirmed",
  needs_review: "Needs review",
  discarded: "Discarded",
};

export function FindingsTable({
  runId,
  findings,
  tracedStepCounts,
}: {
  runId: string;
  findings: Finding[];
  tracedStepCounts: Record<string, number>;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [severityFilter, setSeverityFilter] = useState<Severity | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  function handleFilterChange(f: Filter) {
    setFilter(f);
    setSelectedIndex(-1);
  }

  function handleSeverityToggle(s: Severity) {
    setSeverityFilter((prev) => (prev === s ? null : s));
    setSelectedIndex(-1);
  }

  const sorted = [...findings].sort((a, b) => {
    const vDiff = ORDER[a.verificationState] - ORDER[b.verificationState];
    if (vDiff !== 0) return vDiff;
    return severityRankValue(a.severity) - severityRankValue(b.severity);
  });

  const filtered = sorted.filter((f) => {
    if (filter !== "all" && f.verificationState !== filter) return false;
    if (severityFilter && f.severity !== severityFilter) return false;
    return true;
  });

  const count = (f: Filter): number =>
    f === "all"
      ? findings.length
      : findings.filter((x) => x.verificationState === f).length;

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.key) {
        case "j":
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, filtered.length - 1));
          break;
        case "k":
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case "Enter":
          e.preventDefault();
          if (selectedIndex >= 0 && selectedIndex < filtered.length) {
            const finding = filtered[selectedIndex];
            router.push(`/runs/${runId}/findings/${finding.id}`);
          }
          break;
        case "Escape":
          e.preventDefault();
          setSelectedIndex(-1);
          break;
        case "1":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            handleSeverityToggle("critical");
          }
          break;
        case "2":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            handleSeverityToggle("high");
          }
          break;
        case "3":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            handleSeverityToggle("medium");
          }
          break;
        case "4":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            handleSeverityToggle("low");
          }
          break;
      }
    },
    [filtered, selectedIndex, runId, router],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div>
      <div className="mb-4 flex items-center gap-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => handleFilterChange(f)}
            className={`rounded-[3px] px-2.5 py-1 text-ui transition-colors duration-150 ${
              filter === f
                ? "bg-accent/10 text-foreground"
                : "text-foreground-muted hover:text-foreground"
            }`}
          >
            {FILTER_LABEL[f]} <span className="text-foreground-faint">{count(f)}</span>
          </button>
        ))}
        {severityFilter && (
          <>
            <span className="text-foreground-faint mx-1">·</span>
            <button
              onClick={() => setSeverityFilter(null)}
              className="rounded-[3px] px-2.5 py-1 text-ui bg-accent/10 text-foreground"
            >
              {severityFilter} ×
            </button>
          </>
        )}
      </div>

      <div className="rounded-md border border-border overflow-x-auto">
        <table className="w-full text-left table-dense">
          <thead>
            <tr className="border-b border-border text-caption uppercase tracking-wide text-foreground-faint">
              <th className="px-3 py-2 font-medium w-40">Severity</th>
              <th className="px-3 py-2 font-medium w-36">State</th>
              <th className="px-3 py-2 font-medium">Title</th>
              <th className="px-3 py-2 font-medium">Category</th>
              <th className="px-3 py-2 font-medium text-right">Steps</th>
              <th className="px-3 py-2 font-medium text-right">Evidence</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((f, i) => (
              <tr
                key={f.id}
                data-finding-row
                onClick={() => router.push(`/runs/${runId}/findings/${f.id}`)}
                className={`border-b border-border last:border-b-0 transition-colors duration-150 cursor-pointer ${
                  selectedIndex === i
                    ? "bg-accent/5 border-l-2 border-l-accent"
                    : "hover:bg-surface-raised"
                }`}
              >
                <td className="px-3 py-2">
                  <SeverityBadge severity={f.severity} />
                </td>
                <td className="px-3 py-2">
                  <VerificationBadge state={f.verificationState} />
                </td>
                <td className="px-3 py-2 min-w-[16rem]">
                  <span className="text-ui text-foreground">
                    {f.title}
                  </span>
                  <span className="block font-mono text-[var(--text-mono-sm)] text-foreground-faint truncate max-w-[24rem]">
                    {f.filePath}:{f.startLine}
                  </span>
                </td>
                <td className="px-3 py-2 text-ui text-foreground-muted">
                  {f.category}
                </td>
                <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] text-foreground-muted tabular">
                  {tracedStepCounts[f.id] ?? 0}
                </td>
                <td className="px-3 py-2 text-right font-mono text-[var(--text-mono-sm)] text-foreground-muted tabular">
                  {f.evidence.length}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="px-4 py-6 text-ui text-foreground-faint">
            No findings in this segment.
          </p>
        )}
      </div>
    </div>
  );
}
