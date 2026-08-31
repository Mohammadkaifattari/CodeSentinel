"use client";

import { useMemo, useState } from "react";
import type { RunEvent, EventKind } from "@/lib/domain/run";
import { EventRow } from "./EventRow";
import { Download } from "lucide-react";

export function FullTrajectory({
  runId,
  initialEvents,
}: {
  runId: string;
  initialEvents: RunEvent[];
}) {
  const events = initialEvents;
  const [kindFilter, setKindFilter] = useState<EventKind | "all">("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (kindFilter !== "all" && e.kind !== kindFilter) return false;
      if (search && !e.summary.toLowerCase().includes(search.toLowerCase()))
        return false;
      return true;
    });
  }, [events, kindFilter, search]);

  const kinds = useMemo(
    () => Array.from(new Set(events.map((e) => e.kind))),
    [events],
  );

  function toggleExpand(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exportJsonl() {
    const lines = initialEvents.map((e) =>
      JSON.stringify({
        sequence: e.sequence,
        kind: e.kind,
        timestamp: new Date(e.timestamp).toISOString(),
        agent: e.agent,
        phase: e.phase,
        summary: e.summary,
        payload: e.payload,
      }),
    );
    const blob = new Blob([lines.join("\n")], { type: "application/x-ndjson" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `codesentinel-${runId}-events.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1 flex-wrap">
          <FilterChip
            active={kindFilter === "all"}
            onClick={() => setKindFilter("all")}
            label="All"
          />
          {kinds.map((k) => (
            <FilterChip
              key={k}
              active={kindFilter === k}
              onClick={() => setKindFilter(k)}
              label={k}
            />
          ))}
        </div>
        <div className="flex-1" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search events…"
          className="w-56 rounded-[3px] border border-border bg-surface px-2.5 py-1.5 text-ui text-foreground placeholder:text-foreground-faint focus:outline-none focus:ring-2 focus:ring-[var(--accent-focus-ring)]"
        />
        <button
          onClick={exportJsonl}
          className="inline-flex items-center gap-1.5 rounded-[3px] border border-border-strong px-2.5 py-1.5 text-ui text-foreground hover:border-accent transition-colors"
        >
          <Download size={14} strokeWidth={1.5} aria-hidden />
          Export JSONL
        </button>
      </div>

      <div className="rounded-md border border-border overflow-hidden">
        <div className="divide-y divide-border max-h-[70vh] overflow-y-auto">
          {filtered.map((e) => (
            <ExpandableRow
              key={e.id}
              event={e}
              expanded={expanded.has(e.id)}
              onToggle={() => toggleExpand(e.id)}
            />
          ))}
          {filtered.length === 0 && (
            <p className="px-4 py-6 text-ui text-foreground-faint">
              No events match the current filter.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-[3px] px-2 py-1 font-mono text-[10px] uppercase transition-colors duration-150 ${
        active
          ? "bg-accent/10 text-foreground"
          : "text-foreground-muted hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function ExpandableRow({
  event,
  expanded,
  onToggle,
}: {
  event: RunEvent;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="cursor-pointer hover:bg-surface-raised transition-colors duration-150"
      onClick={onToggle}
    >
      <EventRow event={{ ...event, payload: null }} />
      {expanded && event.payload && (
        <div className="border-l-2 border-border px-4 pb-3 pt-1 pl-12">
          <pre className="rounded-md border border-border bg-surface px-3 py-2 font-mono text-[var(--text-mono-sm)] text-foreground-muted overflow-x-auto whitespace-pre-wrap">
            {JSON.stringify(event.payload, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
