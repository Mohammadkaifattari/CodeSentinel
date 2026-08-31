import { NewRunForm } from "@/components/run/NewRunForm";

export const dynamic = "force-dynamic";

export default function NewRunPage() {
  return (
    <div className="p-6 max-w-[52rem]">
      <header className="mb-6">
        <h1
          className="font-display font-medium text-[var(--text-display)]"
          style={{ letterSpacing: "var(--tracking-display)", lineHeight: "var(--leading-display)" }}
        >
          New review
        </h1>
        <p className="mt-1 text-body text-foreground-muted max-w-[var(--measure-prose)]">
          Choose a target and a review mode. The advanced pipeline scans,
          traces, and verifies each candidate finding against the code; the
          baseline is a single-pass review for direct comparison.
        </p>
      </header>

      <NewRunForm />
    </div>
  );
}
