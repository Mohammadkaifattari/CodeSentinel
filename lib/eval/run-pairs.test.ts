import { describe, expect, it } from "vitest";
import type { Run } from "@/lib/domain/run";
import { listLatestComparablePairs, selectLatestRunPair } from "./run-pairs";

function run(
  partial: Partial<Run> & Pick<Run, "id" | "mode" | "target" | "status">,
): Run {
  return {
    startedAt: null,
    completedAt: null,
    error: null,
    config: {
      model: "test",
      maxTokens: 4096,
      temperature: 0.1,
      phases: ["scan"],
    },
    ...partial,
  };
}

describe("selectLatestRunPair", () => {
  it("picks the most recently completed run per mode", () => {
    const runs = [
      run({
        id: "old-bl",
        mode: "baseline",
        target: "fixtures/express-sqli",
        status: "completed",
        completedAt: 100,
      }),
      run({
        id: "new-bl",
        mode: "baseline",
        target: "fixtures/express-sqli",
        status: "completed",
        completedAt: 200,
      }),
      run({
        id: "old-ad",
        mode: "advanced",
        target: "fixtures/express-sqli",
        status: "completed",
        completedAt: 150,
      }),
      run({
        id: "new-ad",
        mode: "advanced",
        target: "fixtures/express-sqli",
        status: "completed",
        completedAt: 250,
      }),
    ];

    const pair = selectLatestRunPair(runs);
    expect(pair.baseline?.id).toBe("new-bl");
    expect(pair.advanced?.id).toBe("new-ad");
  });

  it("ignores non-comparable statuses", () => {
    const runs = [
      run({
        id: "running-bl",
        mode: "baseline",
        target: "fixtures/express-sqli",
        status: "running",
        completedAt: 999,
      }),
      run({
        id: "done-bl",
        mode: "baseline",
        target: "fixtures/express-sqli",
        status: "completed",
        completedAt: 100,
      }),
    ];

    const pair = selectLatestRunPair(runs);
    expect(pair.baseline?.id).toBe("done-bl");
  });
});

describe("listLatestComparablePairs", () => {
  it("returns only targets with both modes", () => {
    const pairs = listLatestComparablePairs([
      run({
        id: "bl-1",
        mode: "baseline",
        target: "fixtures/a",
        status: "completed",
        completedAt: 1,
      }),
      run({
        id: "ad-1",
        mode: "advanced",
        target: "fixtures/a",
        status: "completed",
        completedAt: 2,
      }),
      run({
        id: "bl-only",
        mode: "baseline",
        target: "fixtures/b",
        status: "completed",
        completedAt: 3,
      }),
    ]);

    expect(pairs).toHaveLength(1);
    expect(pairs[0].target).toBe("fixtures/a");
    expect(pairs[0].baseline.id).toBe("bl-1");
    expect(pairs[0].advanced.id).toBe("ad-1");
  });
});
