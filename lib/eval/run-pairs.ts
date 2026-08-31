import type { Run } from "@/lib/domain/run";

const COMPARABLE_STATUSES = new Set<Run["status"]>([
  "completed",
  "completed_with_errors",
]);

/** Pick the most recently completed run for each mode on a target. */
export function selectLatestRunPair(runs: Run[]): {
  baseline: Run | undefined;
  advanced: Run | undefined;
} {
  const comparable = runs.filter((r) => COMPARABLE_STATUSES.has(r.status));

  const byMode = (mode: Run["mode"]) =>
    comparable
      .filter((r) => r.mode === mode)
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))[0];

  return {
    baseline: byMode("baseline"),
    advanced: byMode("advanced"),
  };
}

/** Group comparable runs by target and return latest baseline/advanced pairs. */
export function listLatestComparablePairs(
  runs: Run[],
): Array<{ target: string; baseline: Run; advanced: Run }> {
  const groups = new Map<string, Run[]>();
  for (const run of runs) {
    if (!COMPARABLE_STATUSES.has(run.status)) continue;
    const arr = groups.get(run.target) ?? [];
    arr.push(run);
    groups.set(run.target, arr);
  }

  const pairs: Array<{ target: string; baseline: Run; advanced: Run }> = [];
  for (const [target, groupRuns] of groups) {
    const { baseline, advanced } = selectLatestRunPair(groupRuns);
    if (baseline && advanced) {
      pairs.push({ target, baseline, advanced });
    }
  }

  return pairs.sort((a, b) => a.target.localeCompare(b.target));
}
