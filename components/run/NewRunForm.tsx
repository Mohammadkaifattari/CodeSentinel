"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { listEvaluationCases } from "@/lib/eval/fixtures";
import type { RunMode } from "@/lib/domain/run";

const CASES = listEvaluationCases();

export function NewRunForm() {
  const router = useRouter();
  const [caseId, setCaseId] = useState(CASES[0].id);
  const [mode, setMode] = useState<RunMode>("advanced");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId, mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to start run");
      }
      router.push(`/runs/${data.runId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start run");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="text-ui font-medium text-foreground-muted">
          Target
        </legend>
        <div className="grid grid-cols-1 gap-2">
          {CASES.map((c) => (
            <label
              key={c.id}
              className={`flex items-start gap-3 rounded-md border px-3 py-2.5 cursor-pointer transition-colors duration-150 ${
                caseId === c.id
                  ? "border-accent bg-accent/5"
                  : "border-border hover:border-border-strong"
              }`}
            >
              <input
                type="radio"
                name="caseId"
                value={c.id}
                checked={caseId === c.id}
                onChange={() => setCaseId(c.id)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span className="min-w-0">
                <span className="flex items-baseline gap-2">
                  <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint">
                    {c.id}
                  </span>
                  <span className="text-ui font-medium text-foreground">
                    {c.name}
                  </span>
                </span>
                <span className="block text-caption text-foreground-faint truncate">
                  {c.fixturePath}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-ui font-medium text-foreground-muted">
          Review mode
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label
            className={`rounded-md border px-3 py-3 cursor-pointer transition-colors duration-150 ${
              mode === "advanced"
                ? "border-accent bg-accent/5"
                : "border-border hover:border-border-strong"
            }`}
          >
            <input
              type="radio"
              name="mode"
              value="advanced"
              checked={mode === "advanced"}
              onChange={() => setMode("advanced")}
              className="accent-[var(--accent)]"
            />
            <span className="ml-2 block">
              <span className="font-mono text-[var(--text-mono-sm)] text-accent uppercase">
                advanced
              </span>
              <span className="block text-ui text-foreground mt-1">
                Scan, trace, and verify each finding against the code.
              </span>
            </span>
          </label>
          <label
            className={`rounded-md border px-3 py-3 cursor-pointer transition-colors duration-150 ${
              mode === "baseline"
                ? "border-accent bg-accent/5"
                : "border-border hover:border-border-strong"
            }`}
          >
            <input
              type="radio"
              name="mode"
              value="baseline"
              checked={mode === "baseline"}
              onChange={() => setMode("baseline")}
              className="accent-[var(--accent)]"
            />
            <span className="ml-2 block">
              <span className="font-mono text-[var(--text-mono-sm)] text-foreground-muted uppercase">
                baseline
              </span>
              <span className="block text-ui text-foreground mt-1">
                Single-pass review, no tracing or verification.
              </span>
            </span>
          </label>
        </div>
      </fieldset>

      {error && (
        <p
          className="rounded-md border border-[var(--sev-critical)] bg-[var(--sev-critical-bg)] px-3 py-2 text-ui text-[var(--sev-critical)]"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-accent px-4 py-2 text-ui font-medium text-accent-contrast transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
        >
          {submitting ? "Starting…" : "Start review"}
        </button>
        <span className="text-caption text-foreground-faint">
          Reviews run locally. Findings are advisory; nothing is written to any
          repository.
        </span>
      </div>
    </form>
  );
}
