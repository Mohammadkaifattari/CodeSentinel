import fs from "node:fs";
import path from "node:path";
import { resolveTargetRoot, readSourceFile } from "@/lib/fs";

/**
 * The tools available to every agent role. Each tool is a thin, safely bounded
 * wrapper over the filesystem, scoped to the target root so the agent can only
 * read the code under review — never the surrounding application.
 *
 * All tools are synchronous and return plain strings/structures so they are
 * easy to record in the trajectory.
 */

export interface SearchResult {
  path: string;
  line: number;
  content: string;
}

export interface AgentToolSet {
  readFile(pathIn: string, startLine?: number, endLine?: number): string;
  searchCode(pattern: string, glob?: string): SearchResult[];
  listFiles(glob?: string): string[];
}

export function resolveToolRoot(target: string): string {
  return resolveTargetRoot(target);
}

/** Guard against path escape outside the target root. */
function safeJoin(root: string, input: string): string | null {
  const resolved = path.resolve(root, input);
  if (!resolved.startsWith(root + path.sep) && resolved !== root) return null;
  return resolved;
}

export function createTools(target: string): AgentToolSet {
  const root = resolveToolRoot(target);

  function readFile(input: string, startLine?: number, endLine?: number): string {
    if (!safeJoin(root, input)) {
      return `ERROR: path escapes target root: ${input}`;
    }
    const source = readSourceFile(root, input);
    if (source === null) return `ERROR: file not found or not readable: ${input}`;
    if (startLine !== undefined && endLine !== undefined) {
      const lines = source.split("\n");
      const s = Math.max(1, startLine);
      const e = Math.min(lines.length, endLine);
      if (s > e) return `ERROR: invalid line range ${startLine}-${endLine}`;
      return lines.slice(s - 1, e).map((l, i) => `${s + i}: ${l}`).join("\n");
    }
    return source;
  }

  function searchCode(pattern: string, fileGlob?: string): SearchResult[] {
    const re = safeRegExp(pattern);
    if (!re) {
      return [{ path: "error", line: 0, content: `invalid pattern: ${pattern}` }];
    }
    const results: SearchResult[] = [];
    walk(root, root, (rel, source) => {
      if (fileGlob && !wildcardMatch(fileGlob, rel)) return;
      const lines = source!.split("\n");
      for (let i = 0; i < lines.length; i++) {
        if (re.test(lines[i])) {
          results.push({ path: rel, line: i + 1, content: lines[i].trim() });
        }
      }
    });
    return results.slice(0, 200);
  }

  function listFiles(fileGlob?: string): string[] {
    const out: string[] = [];
    walk(root, root, (rel) => {
      if (fileGlob && !wildcardMatch(fileGlob, rel)) return;
      out.push(rel);
    });
    return out;
  }

  return { readFile, searchCode, listFiles };
}

function walk(
  dir: string,
  root: string,
  cb: (rel: string, source?: string) => void,
): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, root, cb);
    } else if (entry.isFile()) {
      const src = readSourceFile(dir, entry.name);
      if (src === null) continue;
      const rel = path.relative(root, full).split(path.sep).join("/");
      cb(rel, src);
    }
  }
}

function safeRegExp(pattern: string): RegExp | null {
  try {
    return new RegExp(pattern);
  } catch {
    return null;
  }
}

function wildcardMatch(glob: string, value: string): boolean {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, "\u0000")
    .replace(/\*/g, "[^/]*")
    .replace(/\u0000/g, ".*");
  return new RegExp(`^${escaped}$`).test(value);
}
