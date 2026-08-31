import { createHash } from "node:crypto";

/**
 * Deterministic run ID: sha256 of (mode + target + timestamp) truncated to 8
 * hex chars. Collisions are negligible given the timestamp component. Keeping
 * it short keeps the mono readout clean in dense tables.
 */
export function generateRunId(mode: string, target: string): string {
  const ts = Date.now();
  return createHash("sha256")
    .update(`${mode}|${target}|${ts}`)
    .digest("hex")
    .slice(0, 8);
}
