"use client";

import { useState } from "react";
import type { Finding } from "@/lib/domain/finding";
import { Download, ShieldCheck } from "lucide-react";

export function FindingsExport({
  findings,
  runId,
}: {
  findings: Finding[];
  runId: string;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [exported, setExported] = useState(false);

  function exportFindings() {
    const data = findings.map((f) => ({
      id: f.id,
      title: f.title,
      severity: f.severity,
      verificationState: f.verificationState,
      category: f.category,
      cwe: f.cwe,
      filePath: f.filePath,
      startLine: f.startLine,
      endLine: f.endLine,
      discardReason: f.discardReason,
      severityReasoning: f.severityReasoning,
      remediation: f.remediation,
      evidence: f.evidence,
    }));

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `codesentinel-${runId}-findings.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
  }

  return (
    <div className="rounded-md border border-border px-4 py-3 flex items-center gap-4">
      <ShieldCheck size={16} className="text-foreground-faint shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-ui text-foreground-muted">
          Export findings as JSON for external review or ticketing integration.
        </p>
        <p className="text-caption text-foreground-faint mt-0.5">
          Includes all evidence and traced paths. Only confirmed and needs-review findings are actionable.
        </p>
      </div>
      {!confirmed ? (
        <button
          onClick={() => setConfirmed(true)}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-[3px] border border-border-strong px-3 py-1.5 text-ui text-foreground hover:border-accent transition-colors"
        >
          <Download size={14} />
          Export
        </button>
      ) : (
        <button
          onClick={exportFindings}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-[3px] bg-accent px-3 py-1.5 text-ui font-medium text-accent-contrast transition-colors duration-150 hover:bg-accent-hover"
        >
          <Download size={14} />
          {exported ? "Exported" : "Confirm export"}
        </button>
      )}
    </div>
  );
}
