import fs from "node:fs";
import path from "node:path";
import { getGroqAdapter, type LLMAdapter, type ChatMessage } from "./llm";
import type { AgentContext } from "./types";

/**
 * Load an agent system prompt from lib/agent/prompts.
 */
export function loadPrompt(name: "scanner" | "tracer" | "verifier" | "baseline"): string {
  const file = path.join(process.cwd(), "lib", "agent", "prompts", `${name}.md`);
  return fs.readFileSync(file, "utf-8");
}

interface JsonCompletionOptions {
  maxAttempts?: number;
  temperature?: number;
}

/**
 * Send a user payload to the LLM and parse a JSON object/array from the reply.
 * On a parse failure or empty result, retries up to maxAttempts, emitting a
 * retry trajectory event each time so the recovery is visible in the run.
 */
export async function jsonCompletion<T>(
  context: AgentContext,
  systemPrompt: string,
  userPayload: Record<string, unknown> & { stage?: string },
  model: string,
  adapter: LLMAdapter,
  options: JsonCompletionOptions = {},
): Promise<{ data: T; attempts: number; promptTokens: number; completionTokens: number }> {
  const maxAttempts = options.maxAttempts ?? 3;
  const temperature = options.temperature ?? 0.1;

  let attempts = 0;
  let lastError = "";
  let promptTokens = 0;
  let completionTokens = 0;

  while (attempts < maxAttempts) {
    attempts++;
    const messages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content:
          `Return ONLY valid JSON, no markdown fences, no commentary.\n\n` +
          JSON.stringify(userPayload),
      },
    ];

    try {
      const result = await adapter.chat(messages, {
        temperature,
        maxTokens: model.includes("70b") ? 8192 : 4096,
      });
      promptTokens += result.usage.promptTokens;
      completionTokens += result.usage.completionTokens;
      context.recordTokenUsage?.(
        result.usage.promptTokens,
        result.usage.completionTokens,
      );

      const parsed = extractJson<T>(result.content);
      if (parsed === null) {
        lastError = "response was not valid JSON";
        context.emit(
          "retry",
          `Retrying JSON completion of ${userPayload.stage ?? "step"} (attempt ${attempts})`,
          {
            kind: "retry",
            data: {
              target: userPayload.stage ?? "completion",
              attempt: attempts,
              maxAttempts,
              reason: lastError,
            },
          },
        );
        continue;
      }
      return { data: parsed, attempts, promptTokens, completionTokens };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      context.emit(
        "retry",
        `LLM call failed, retrying (attempt ${attempts})`,
        {
          kind: "retry",
          data: {
            target: userPayload.stage ?? "completion",
            attempt: attempts,
            maxAttempts,
            reason: lastError,
          },
        },
      );
    }
  }

  throw new Error(
    `LLM completion failed after ${maxAttempts} attempts: ${lastError}`,
  );
}

/**
 * Extract the first JSON value from a model reply, tolerating surrounding
 * text and code fences.
 */
function extractJson<T>(content: string): T | null {
  const trimmed = content.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // fall through to fence-stripping
  }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) {
    try {
      return JSON.parse(fenced[1].trim()) as T;
    } catch {
      return null;
    }
  }
  // Try to find the outermost { ... } or [ ... ]
  const start = trimmed.search(/[[{]/);
  if (start !== -1) {
    try {
      const end = trimmed.length;
      return JSON.parse(trimmed.slice(start, end)) as T;
    } catch {
      return null;
    }
  }
  return null;
}

export function getAdapterForModel(model: string): LLMAdapter {
  return getGroqAdapter(undefined, undefined, model);
}
