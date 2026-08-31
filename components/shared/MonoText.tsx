export function MonoText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`font-mono text-[var(--text-mono-sm)] tabular ${className}`}>
      {children}
    </span>
  );
}
