// Server component: renders code snippets with shiki syntax highlighting and
// true line numbers. A mono gutter column shows the file's actual line numbers
// beside the highlighted code. No highlighting JS ships to the browser.
import { codeToHtml } from "shiki";

const DARK_THEME = "github-dark";
const LIGHT_THEME = "github-light";

export async function CodeSnippet({
  code,
  language = "ts",
  startLine,
}: {
  code: string;
  language?: string;
  startLine: number;
}) {
  const lines = code.split("\n");
  const numbers = lines.map((_, i) => String(startLine + i));

  const darkHtml = await safeHighlight(code, language, DARK_THEME);
  const lightHtml = await safeHighlight(code, language, LIGHT_THEME);

  return (
    <div className="overflow-x-auto rounded-md border border-border bg-surface-raised">
      <style>{`
        .code-dark { display: none; }
        .dark .code-light { display: none; }
        .dark .code-dark { display: block; }
      `}</style>
      <div className="flex">
        <div className="shrink-0 border-r border-border px-2 py-2 text-right font-mono text-[var(--text-mono-sm)] text-foreground-faint select-none tabular leading-[1.6]">
          {numbers.join("\n")}
        </div>
        <div className="min-w-0 flex-1 py-2 pr-3 font-mono text-[var(--text-mono-sm)] leading-[1.6]">
          <div
            className="code-dark"
            dangerouslySetInnerHTML={{ __html: darkHtml }}
          />
          <div
            className="code-light"
            dangerouslySetInnerHTML={{ __html: lightHtml }}
          />
        </div>
      </div>
    </div>
  );
}

async function safeHighlight(
  code: string,
  language: string,
  theme: string,
): Promise<string> {
  try {
    const html = await codeToHtml(code, { lang: language, theme });
    return html
      .replace(/^<pre[^>]*>/i, "")
      .replace(/<\/pre>$/i, "");
  } catch {
    // Escape and show plain text if the language/theme cannot be loaded.
    return `<code data-raw>${escapeHtml(code)}</code>`;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
