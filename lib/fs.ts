import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

/**
 * Read a source file from the workspace with a hard size limit so a single
 * malformed file cannot exhaust memory. Returns null when the file is missing,
 * too large, or binary.
 */
export function readSourceFile(
  repoRoot: string,
  relPath: string,
  maxBytes = 256 * 1024,
): string | null {
  const full = path.join(repoRoot, relPath);
  try {
    const stat = fs.statSync(full);
    if (!stat.isFile() || stat.size > maxBytes) return null;
    const buf = fs.readFileSync(full);
    if (buf.includes(0)) return null; // treat NUL bytes as binary
    return buf.toString("utf-8");
  } catch {
    return null;
  }
}

/** Extract the lines [startLine..endLine] (1-indexed) from a source string. */
export function sliceLines(
  source: string,
  startLine: number,
  endLine: number,
): string {
  const lines = source.split("\n");
  const start = Math.max(1, startLine);
  const end = Math.min(lines.length, endLine);
  if (start > end) return "";
  return lines.slice(start - 1, end).join("\n");
}

/** Resolve the workspace-relative target root for a fixture path. */
export function resolveTargetRoot(target: string): string {
  // Targets are relative fixture paths like "fixtures/express-sqli".
  return path.join(PROJECT_ROOT, target);
}
