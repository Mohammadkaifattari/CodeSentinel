import { buildFileContext } from "../lib/agent/files";
import { loadGroqApiKeys, maskApiKey } from "../lib/agent/groq-keys";

async function main() {
  const keys = loadGroqApiKeys();
  const model = process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";
  const base = process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1";
  const files = buildFileContext("fixtures/express-sqli");

  const body = {
    model,
    messages: [
      { role: "system", content: "Return JSON only." },
      {
        role: "user",
        content:
          "Return ONLY valid JSON.\n\n" +
          JSON.stringify({ stage: "scan", files: files.slice(0, 12000) }),
      },
    ],
    temperature: 0.1,
    max_tokens: 4096,
  };

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    console.log(`\n--- Key ${i + 1} ${maskApiKey(key)} ---`);
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    console.log("status", res.status);
    if (!res.ok) {
      console.log(text.slice(0, 400));
      continue;
    }
    const json = JSON.parse(text) as Record<string, unknown>;
    const choice = (json.choices as Record<string, unknown>[])?.[0] as Record<string, unknown>;
    const message = choice?.message as Record<string, unknown> | undefined;
    console.log("finish_reason", choice?.finish_reason);
    console.log("content_len", typeof message?.content === "string" ? message.content.length : message?.content);
    console.log("message_keys", message ? Object.keys(message).join(", ") : "none");
    if (message?.content) {
      console.log("preview", String(message.content).slice(0, 200));
    } else {
      console.log("raw_message", JSON.stringify(message).slice(0, 500));
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
}

main().catch(console.error);
