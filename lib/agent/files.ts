import { createTools } from "./tools";

/**
 * Assemble the source context handed to the scanner / baseline agents.
 * Lists the files in the target, then includes the full contents of the
 * smaller source files so the first-pass agent has something to work with.
 * Large or binary files are omitted from the full dump to keep the prompt
 * bounded.
 */

const MAX_SOURCE_BYTES = 40_000;
const SCAN_EXTENSIONS = /\.(ts|tsx|js|jsx|mjs|cjs|json)$/i;

export function buildFileContext(target: string): string {
  const tools = createTools(target);
  const files = tools.listFiles();
  const sourceFiles = files.filter((f) => SCAN_EXTENSIONS.test(f));

  const parts: string[] = [];
  parts.push(`# Files in ${target}`);
  parts.push(files.length ? files.join("\n") : "(empty)");
  parts.push("");

  for (const file of sourceFiles) {
    const content = tools.readFile(file);
    if (content.startsWith("ERROR:")) continue;
    const bytes = Buffer.byteLength(content, "utf-8");
    if (bytes > MAX_SOURCE_BYTES) {
      parts.push(`## ${file} (${bytes} bytes, truncated)`);
      parts.push(content.slice(0, MAX_SOURCE_BYTES));
      continue;
    }
    parts.push(`## ${file}`);
    parts.push(content);
  }

  return parts.join("\n");
}
