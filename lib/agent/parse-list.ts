/**
 * Normalize LLM JSON that may be either a bare array or an object wrapper.
 */
export function extractList<T>(
  data: unknown,
  key: string = "candidates",
): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const value = (data as Record<string, unknown>)[key];
    if (Array.isArray(value)) return value as T[];
  }
  return [];
}
