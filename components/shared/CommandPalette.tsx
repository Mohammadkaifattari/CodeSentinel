"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight } from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  description: string;
  href: string;
  category: "run" | "page" | "action";
}

export function CommandPalette({ runs }: { runs: { id: string; target: string; mode: string; status: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items: CommandItem[] = [
    { id: "home", label: "Home", description: "Run list", href: "/", category: "page" },
    { id: "compare", label: "Compare", description: "Baseline vs advanced", href: "/compare", category: "page" },
    ...runs.map((r) => ({
      id: r.id,
      label: `Run ${r.id}`,
      description: `${r.target} · ${r.mode} · ${r.status}`,
      href: `/runs/${r.id}`,
      category: "run" as const,
    })),
    ...runs.map((r) => ({
      id: `${r.id}-findings`,
      label: `Findings — ${r.id}`,
      description: `${r.target} findings`,
      href: `/runs/${r.id}/findings`,
      category: "run" as const,
    })),
  ];

  const filtered = query
    ? items.filter(
        (item) =>
          item.label.toLowerCase().includes(query.toLowerCase()) ||
          item.description.toLowerCase().includes(query.toLowerCase()),
      )
    : items;

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        setQuery("");
        setSelectedIndex(0);
      }
    },
    [],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  function handleSelect(item: CommandItem) {
    setOpen(false);
    router.push(item.href);
  }

  function handleInputKeyDown(e: React.KeyboardEvent) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, filtered.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
        break;
      case "Enter":
        e.preventDefault();
        if (filtered[selectedIndex]) handleSelect(filtered[selectedIndex]);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
      onClick={() => setOpen(false)}
    >
      <div className="fixed inset-0 bg-black/40" />
      <div
        className="relative w-full max-w-lg rounded-lg border border-border bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search size={16} className="text-foreground-faint shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search runs, pages…"
            className="flex-1 bg-transparent text-ui text-foreground placeholder:text-foreground-faint focus:outline-none"
          />
          <kbd className="text-[var(--text-mono-sm)] text-foreground-faint border border-border rounded px-1.5 py-0.5">
            esc
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[300px] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 text-ui text-foreground-faint text-center">
              No results found.
            </p>
          ) : (
            filtered.slice(0, 10).map((item, i) => (
              <button
                key={item.id}
                onClick={() => handleSelect(item)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors duration-100 ${
                  selectedIndex === i
                    ? "bg-accent/10 text-foreground"
                    : "text-foreground-muted hover:bg-surface-raised"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <span className="text-ui font-medium block truncate">
                    {item.label}
                  </span>
                  <span className="text-caption text-foreground-faint block truncate">
                    {item.description}
                  </span>
                </div>
                <ArrowRight size={14} className="text-foreground-faint shrink-0" />
              </button>
            ))
          )}
        </div>

        {/* Footer hint */}
        <div className="border-t border-border px-4 py-2 flex items-center gap-4 text-[var(--text-mono-sm)] text-foreground-faint">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  );
}
