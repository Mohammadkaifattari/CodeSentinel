import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { loadGroqApiKeys, hasGroqApiKey } from "./groq-keys";

describe("loadGroqApiKeys", () => {
  const ENV_BACKUP: Record<string, string | undefined> = {};

  function setEnv(key: string, value: string | undefined): void {
    if (!(key in ENV_BACKUP)) {
      ENV_BACKUP[key] = process.env[key];
    }
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  beforeEach(() => {
    for (const name of [
      "GROQ_API_KEY",
      "GROQ_API_KEY_2",
      "GROQ_API_KEY_3",
      "GROQ_API_KEY_4",
      "GROQ_API_KEY_5",
      "GROQ_API_KEYS",
    ]) {
      setEnv(name, undefined);
    }
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(ENV_BACKUP)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("loads numbered key slots", () => {
    setEnv("GROQ_API_KEY", "key-1");
    setEnv("GROQ_API_KEY_2", "key-2");
    setEnv("GROQ_API_KEY_5", "key-5");
    expect(loadGroqApiKeys()).toEqual(["key-1", "key-2", "key-5"]);
  });

  it("dedupes GROQ_API_KEYS against slots", () => {
    setEnv("GROQ_API_KEY", "key-1");
    setEnv("GROQ_API_KEYS", "key-1, key-3");
    expect(loadGroqApiKeys()).toEqual(["key-1", "key-3"]);
  });

  it("reports availability", () => {
    expect(hasGroqApiKey()).toBe(false);
    setEnv("GROQ_API_KEY_3", "only-third");
    expect(hasGroqApiKey()).toBe(true);
  });
});
