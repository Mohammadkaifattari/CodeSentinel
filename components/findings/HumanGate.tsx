"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ACTIONS = [
  { id: "accept", label: "Accept", description: "I agree with this finding." },
  { id: "dismiss", label: "Dismiss", description: "I believe this is not a real issue." },
  { id: "flag", label: "Flag for discussion", description: "Needs team input." },
] as const;

export function HumanGate({ findingId }: { findingId: string }) {
  const router = useRouter();
  const [action, setAction] = useState<"accept" | "dismiss" | "flag" | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!action) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/findings/${findingId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: action === "flag" ? "flag_for_discussion" : action,
          note: note.trim() || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Unknown error" }));
        setError(data.error ?? `Request failed (${res.status})`);
        return;
      }
      setDone(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <p className="text-ui text-[#2f9e44]">
        Review recorded. This note is stored locally and never changes the code.
      </p>
    );
  }

  return (
    <div className="rounded-md border border-border p-4">
      <h3 className="text-ui font-medium text-foreground mb-3">
        Human decision
      </h3>
      {error && (
        <p className="text-ui text-[var(--sev-critical)] mb-3">{error}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {ACTIONS.map((a) => (
          <label
            key={a.id}
            className={`rounded-[3px] border px-3 py-2 cursor-pointer transition-colors duration-150 ${
              action === a.id
                ? "border-accent bg-accent/5"
                : "border-border hover:border-border-strong"
            }`}
          >
            <input
              type="radio"
              name="review-action"
              checked={action === a.id}
              onChange={() => setAction(a.id)}
              className="accent-[var(--accent)]"
            />
            <span className="ml-1.5 block">
              <span className="text-ui font-medium text-foreground">
                {a.label}
              </span>
              <span className="block text-caption text-foreground-faint">
                {a.description}
              </span>
            </span>
          </label>
        ))}
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional note for the review record…"
        rows={2}
        className="mt-3 w-full rounded-[3px] border border-border bg-surface px-3 py-2 text-ui text-foreground placeholder:text-foreground-faint focus:outline-none focus:ring-2 focus:ring-[var(--accent-focus-ring)]"
      />
      <button
        onClick={save}
        disabled={!action || saving}
        className="mt-3 rounded-md bg-accent px-4 py-1.5 text-ui font-medium text-accent-contrast transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
      >
        {saving ? "Saving…" : "Record decision"}
      </button>
    </div>
  );
}
