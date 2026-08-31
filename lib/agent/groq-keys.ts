/**
 * Load Groq API keys from environment for round-robin / failover on rate limits.
 *
 * Supported variables (first wins for primary slot):
 *   GROQ_API_KEY       — primary key (required unless others set)
 *   GROQ_API_KEY_2 … GROQ_API_KEY_5 — additional accounts
 *   GROQ_API_KEYS      — comma-separated fallback list (deduped)
 */

const SLOT_VARS = [
  "GROQ_API_KEY",
  "GROQ_API_KEY_2",
  "GROQ_API_KEY_3",
  "GROQ_API_KEY_4",
  "GROQ_API_KEY_5",
] as const;

export function loadGroqApiKeys(): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();

  function add(key: string | undefined): void {
    const trimmed = key?.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    keys.push(trimmed);
  }

  for (const name of SLOT_VARS) {
    add(process.env[name]);
  }

  const list = process.env.GROQ_API_KEYS;
  if (list) {
    for (const part of list.split(",")) {
      add(part);
    }
  }

  return keys;
}

export function hasGroqApiKey(): boolean {
  return loadGroqApiKeys().length > 0;
}

export function groqKeyCount(): number {
  return loadGroqApiKeys().length;
}

/** Mask a key for logs: show first 8 and last 4 chars only. */
export function maskApiKey(key: string): string {
  if (key.length <= 12) return "gsk_***";
  return `${key.slice(0, 8)}…${key.slice(-4)}`;
}
