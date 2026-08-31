/**
 * LLM adapter targeting Groq (OpenAI-compatible chat completions).
 *
 * Configuration via environment:
 *   GROQ_API_KEY, GROQ_API_KEY_2 … GROQ_API_KEY_5 — rotate on rate limits
 *   GROQ_MODEL     - default qwen/qwen3.8-27b
 *   GROQ_BASE_URL  - default https://api.groq.com/openai/v1
 *
 * This module is Node-only (uses global fetch). Never import from a client
 * component.
 */

import { loadGroqApiKeys, maskApiKey } from "./groq-keys";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  temperature?: number;
  maxTokens?: number;
}

export interface ChatResult {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  durationMs: number;
}

export interface LLMAdapter {
  chat(messages: ChatMessage[], options?: ChatOptions): Promise<ChatResult>;
}

export interface ToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface ToolCallRequest {
  id: string;
  name: string;
  arguments: string;
}

export interface AssistantToolUse {
  content: string | null;
  toolCalls: ToolCallRequest[];
}

/** Raw spec passed down for JSON-output completion. */
export interface CompletionSpec {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  tools?: ToolDefinition[];
}

export function getGroqAdapter(
  apiKey?: string,
  baseUrl = process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1",
  model = process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b",
): LLMAdapter {
  const keys = apiKey ? [apiKey] : loadGroqApiKeys();

  return {
    async chat(messages, options = {}) {
      if (keys.length === 0) {
        throw new Error(
          "No Groq API keys configured. Add GROQ_API_KEY (and optional GROQ_API_KEY_2 … _5) to .env.",
        );
      }

      const started = Date.now();
      const maxCycles = 6;
      let lastError = "";
      let totalAttempts = 0;
      const maxAttempts = maxCycles * keys.length;

      while (totalAttempts < maxAttempts) {
        const keyIndex = totalAttempts % keys.length;
        const apiKeyForAttempt = keys[keyIndex];
        totalAttempts++;

        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKeyForAttempt}`,
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: options.temperature ?? 0.1,
            max_tokens: options.maxTokens ?? 4096,
          }),
        });

        if (res.status === 429) {
          const text = await res.text().catch(() => "");
          lastError = text;
          const nextKey = keys[(keyIndex + 1) % keys.length];
          if (keys.length > 1 && nextKey !== apiKeyForAttempt) {
            console.warn(
              `[groq] rate limited on ${maskApiKey(apiKeyForAttempt)} — trying ${maskApiKey(nextKey)}`,
            );
            continue;
          }
          const waitMs = parseRateLimitWaitMs(text) ?? 15_000;
          await sleep(waitMs);
          continue;
        }

        if (res.status === 401 || res.status === 403) {
          const text = await res.text().catch(() => "");
          lastError = text;
          const nextKey = keys[(keyIndex + 1) % keys.length];
          if (keys.length > 1 && nextKey !== apiKeyForAttempt) {
            console.warn(
              `[groq] auth error on ${maskApiKey(apiKeyForAttempt)} — trying ${maskApiKey(nextKey)}`,
            );
            continue;
          }
          throw new Error(`LLM auth failed (${res.status}): ${text.slice(0, 500)}`);
        }

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(`LLM request failed (${res.status}): ${text.slice(0, 500)}`);
        }

        let json: Record<string, unknown>;
        try {
          json = (await res.json()) as Record<string, unknown>;
        } catch {
          const text = await res.text().catch(() => "");
          throw new Error(`LLM returned non-JSON response: ${text.slice(0, 300)}`);
        }
        const choices = json.choices as {
          message?: { content?: string | null; reasoning?: string | null };
          finish_reason?: string;
        }[] | undefined;
        const choice = choices?.[0];
        const message = choice?.message;
        const content =
          (typeof message?.content === "string" && message.content.trim()) ||
          (typeof message?.reasoning === "string" && message.reasoning.trim()) ||
          "";
        if (!content) {
          lastError = "LLM returned no content";
          const nextKey = keys[(keyIndex + 1) % keys.length];
          if (keys.length > 1 && nextKey !== apiKeyForAttempt) {
            console.warn(
              `[groq] empty response on ${maskApiKey(apiKeyForAttempt)} — trying ${maskApiKey(nextKey)}`,
            );
            continue;
          }
          if (totalAttempts < maxAttempts) {
            await sleep(2000);
            continue;
          }
          throw new Error("LLM returned no content");
        }

        const durationMs = Date.now() - started;
        const usage = (json.usage ?? {
          prompt_tokens: 0,
          completion_tokens: 0,
          total_tokens: 0,
        }) as { prompt_tokens: number; completion_tokens: number; total_tokens: number };

        return {
          content,
          usage: {
            promptTokens: usage.prompt_tokens ?? 0,
            completionTokens: usage.completion_tokens ?? 0,
            totalTokens: usage.total_tokens ?? 0,
          },
          durationMs,
        };
      }

      throw new Error(`LLM request failed after rate-limit retries: ${lastError.slice(0, 500)}`);
    },
  };
}

function parseRateLimitWaitMs(body: string): number | null {
  const match = body.match(/try again in ([0-9.]+)s/i);
  if (!match) return null;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds)) return null;
  return Math.ceil(seconds * 1000) + 500;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}