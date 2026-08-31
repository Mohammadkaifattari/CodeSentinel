"use client";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-border rule-pattern p-8 text-center">
      <p className="font-mono text-[var(--text-mono-sm)] text-foreground-faint">
        {title}
      </p>
      <p className="mt-2 max-w-[var(--measure-prose)] mx-auto text-body text-foreground-muted">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
