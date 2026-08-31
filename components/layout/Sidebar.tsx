"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Plus, GitCompareArrows, Command } from "lucide-react";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Runs",
    icon: LayoutGrid,
    match: (p: string) => p === "/" || (p.startsWith("/runs") && !p.startsWith("/runs/new")),
  },
  {
    href: "/runs/new",
    label: "New run",
    icon: Plus,
    match: (p: string) => p.startsWith("/runs/new"),
  },
  {
    href: "/compare",
    label: "Compare",
    icon: GitCompareArrows,
    match: (p: string) => p.startsWith("/compare"),
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r border-border bg-surface-raised flex flex-col">
      <div className="px-4 py-4 border-b border-border">
        <Link
          href="/"
          className="flex items-baseline gap-1 select-none"
          aria-label="CodeSentinel home"
        >
          <span
            className="font-display font-semibold tracking-[--tracking-display] text-[var(--text-title)]"
            style={{ letterSpacing: "var(--tracking-title)" }}
          >
            CodeSentinel
          </span>
          <span className="font-mono text-[var(--text-mono-sm)] text-foreground-faint">
            v0.1
          </span>
        </Link>
        <p className="mt-1 text-caption text-foreground-faint leading-snug">
          Pre-merge security review
        </p>
      </div>

      <nav className="flex-1 px-2 py-2 space-y-0.5" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-ui transition-colors duration-150 ${
                active
                  ? "bg-accent/10 text-foreground"
                  : "text-foreground-muted hover:bg-surface-raised hover:text-foreground"
              }`}
            >
              <Icon size={16} strokeWidth={1.5} aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-3 border-t border-border flex items-center gap-2 text-caption text-foreground-faint">
        <Command size={14} strokeWidth={1.5} aria-hidden />
        <span>
          <kbd className="font-mono">Ctrl</kbd>+<kbd className="font-mono">K</kbd>{" "}
          to command
        </span>
      </div>
    </aside>
  );
}
