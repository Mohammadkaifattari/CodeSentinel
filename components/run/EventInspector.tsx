"use client";

import { useState } from "react";
import type { RunEvent } from "@/lib/domain/run";
import { X, Copy, Check } from "lucide-react";

const PAYLOAD_KIND_LABELS: Record<string, string> = {
  tool_call: "Tool Call",
  tool_result: "Tool Result",
  tool_error: "Tool Error",
  retry: "Retry",
  verification_verdict: "Verification Verdict",
  human_checkpoint: "Human Checkpoint",
  finding_emitted: "Finding Emitted",
  candidate_discarded: "Candidate Discarded",
  run_error: "Run Error",
  phase_started: "Phase Started",
  phase_completed: "Phase Completed",
  plan_step: "Plan Step",
};

export function EventInspector({
  event,
  onClose,
}: {
  event: RunEvent;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copyPayload() {
    const text = JSON.stringify(event.payload, null, 2);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const kindLabel = PAYLOAD_KIND_LABELS[event.kind] ?? event.kind;
  const payloadJson = event.payload
    ? JSON.stringify(event.payload, null, 2)
    : null;

  return (
    <div className="w-96 shrink-0 border-l border-border bg-surface-raised flex flex-col min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-ui font-medium text-foreground truncate">
            {kindLabel}
          </h3>
          <p className="font-mono text-[var(--text-mono-sm)] text-foreground-faint mt-0.5">
            #{event.sequence}
          </p>
        </div>
        <button
          onClick={onClose}
          className="ml-2 p-1 rounded-[3px] text-foreground-faint hover:text-foreground hover:bg-surface transition-colors"
          aria-label="Close inspector"
        >
          <X size={16} />
        </button>
      </div>

      {/* Metadata */}
      <div className="border-b border-border px-4 py-3 space-y-2">
        <MetaRow label="Agent" value={event.agent ?? "—"} />
        <MetaRow label="Phase" value={event.phase ?? "—"} />
        <MetaRow label="Time" value={formatTime(event.timestamp)} />
        <MetaRow label="Kind" value={event.kind} />
      </div>

      {/* Summary */}
      <div className="border-b border-border px-4 py-3">
        <p className="text-caption uppercase tracking-wide text-foreground-faint mb-1">
          Summary
        </p>
        <p className="text-ui text-foreground leading-relaxed">
          {event.summary}
        </p>
      </div>

      {/* Payload */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <p className="text-caption uppercase tracking-wide text-foreground-faint">
            Payload
          </p>
          {payloadJson && (
            <button
              onClick={copyPayload}
              className="inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[var(--text-mono-sm)] text-foreground-muted hover:text-foreground hover:bg-surface transition-colors"
            >
              {copied ? (
                <Check size={12} className="text-[#2f9e44]" />
              ) : (
                <Copy size={12} />
              )}
              {copied ? "Copied" : "Copy"}
            </button>
          )}
        </div>
        {payloadJson ? (
          <pre className="rounded-md border border-border bg-surface px-3 py-2 font-mono text-[var(--text-mono-sm)] text-foreground-muted overflow-x-auto whitespace-pre-wrap break-all">
            {payloadJson}
          </pre>
        ) : (
          <p className="text-ui text-foreground-faint italic">No payload data</p>
        )}
      </div>

      {/* Deep link */}
      <div className="border-t border-border px-4 py-2">
        <a
          href={`#event-${event.sequence}`}
          className="text-[var(--text-mono-sm)] text-accent hover:underline"
        >
          Deep link to trajectory event #{event.sequence}
        </a>
      </div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-caption uppercase tracking-wide text-foreground-faint w-16 shrink-0">
        {label}
      </span>
      <span className="font-mono text-[var(--text-mono-sm)] text-foreground truncate">
        {value}
      </span>
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}.${String(d.getMilliseconds()).padStart(3, "0")}`;
}
