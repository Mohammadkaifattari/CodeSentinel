"use client";

import { useEffect, useState, useCallback } from "react";
import { X } from "lucide-react";
import { SHORTCUTS } from "@/lib/ui/shortcuts";

export function ShortcutHelp() {
  const [open, setOpen] = useState(false);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const isInput = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
    if (e.key === "?" && !isInput) {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
    if (e.key === "Escape" && open && !isInput) {
      e.preventDefault();
      setOpen(false);
    }
  }, [open]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (!open) return null;

  const grouped = SHORTCUTS.reduce(
    (acc, s) => {
      const key = s.scopes.includes("global")
        ? "Global"
        : s.scopes.includes("run")
          ? "Run view"
          : "Findings";
      acc[key] = acc[key] ?? [];
      acc[key].push(s);
      return acc;
    },
    {} as Record<string, typeof SHORTCUTS>,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={() => setOpen(false)}
    >
      <div className="fixed inset-0 bg-black/40" />
      <div
        className="relative w-full max-w-md rounded-lg border border-border bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-ui font-medium text-foreground">Keyboard shortcuts</h2>
          <button
            onClick={() => setOpen(false)}
            className="p-1 rounded-[3px] text-foreground-faint hover:text-foreground hover:bg-surface-raised transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
          {Object.entries(grouped).map(([section, shortcuts]) => (
            <div key={section}>
              <h3 className="text-caption uppercase tracking-wide text-foreground-faint mb-2">
                {section}
              </h3>
              <div className="space-y-1">
                {shortcuts.map((s) => (
                  <div
                    key={s.keys}
                    className="flex items-center justify-between py-1"
                  >
                    <span className="text-ui text-foreground-muted">
                      {s.label}
                    </span>
                    <kbd className="font-mono text-[var(--text-mono-sm)] text-foreground border border-border rounded px-1.5 py-0.5 min-w-[2rem] text-center">
                      {s.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
