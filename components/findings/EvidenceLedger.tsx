"use client";

import { useState } from "react";
import type { Evidence } from "@/lib/domain/finding";
import { ChevronRight, ExternalLink } from "lucide-react";

export function EvidenceLedger({
  evidence,
  runId,
}: {
  evidence: Evidence[];
  runId: string;
}) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  function toggle(index: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function expandAll() {
    setExpanded(new Set(evidence.map((_, i) => i)));
  }

  function collapseAll() {
    setExpanded(new Set());
  }

  if (evidence.length === 0) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-ui font-medium text-foreground uppercase tracking-wide">
          Evidence ledger
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={expandAll}
            className="text-[var(--text-mono-sm)] text-accent hover:underline"
          >
            Expand all
          </button>
          <span className="text-foreground-faint">·</span>
          <button
            onClick={collapseAll}
            className="text-[var(--text-mono-sm)] text-accent hover:underline"
          >
            Collapse all
          </button>
        </div>
      </div>
      <ul className="space-y-2">
        {evidence.map((ev, i) => {
          const isOpen = expanded.has(i);
          const typeLabel = ev.type.replace(/_/g, " ");
          return (
            <li
              key={i}
              className="rounded-md border border-border overflow-hidden"
            >
              <button
                onClick={() => toggle(i)}
                className="w-full flex items-start gap-2 px-3 py-2 text-left hover:bg-surface-raised transition-colors duration-150"
              >
                <ChevronRight
                  size={14}
                  className={`mt-0.5 shrink-0 text-foreground-faint transition-transform duration-150 ${isOpen ? "rotate-90" : ""}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[var(--text-mono-sm)] text-foreground-muted uppercase">
                      {typeLabel}
                    </span>
                    <span className="text-ui text-foreground-muted truncate">
                      {ev.source}
                    </span>
                  </div>
                  {!isOpen && (
                    <p className="text-caption text-foreground-faint truncate mt-0.5">
                      {ev.detail}
                    </p>
                  )}
                </div>
                {ev.trajectoryEventId && (
                  <a
                    href={`/runs/${runId}#event-${ev.trajectoryEventId}`}
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0 text-foreground-faint hover:text-accent transition-colors"
                    title="View in trajectory"
                  >
                    <ExternalLink size={12} />
                  </a>
                )}
              </button>
              {isOpen && (
                <div className="border-t border-border px-3 py-2 bg-surface">
                  <p className="text-ui text-foreground leading-relaxed">
                    {ev.detail}
                  </p>
                  {ev.trajectoryEventId && (
                    <a
                      href={`/runs/${runId}#event-${ev.trajectoryEventId}`}
                      className="inline-flex items-center gap-1 mt-2 text-[var(--text-mono-sm)] text-accent hover:underline"
                    >
                      <ExternalLink size={11} />
                      Trajectory event #{ev.trajectoryEventId}
                    </a>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
