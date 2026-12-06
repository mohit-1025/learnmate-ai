export class AiUnavailableError extends Error {
  constructor(message = "AI service is unavailable") {
    super(message);
    this.name = "AiUnavailableError";
  }
}

export class AiOutputError extends Error {
  constructor(message = "AI returned an unusable response") {
    super(message);
    this.name = "AiOutputError";
  }
}

export type ChatRole = "system" | "user" | "assistant";
export type ChatMessage = { role: ChatRole; content: string };

export type ChatOptions = {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
};

export function isAiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY || process.env.OPENAI_API_KEY);
}

function config() {
  return {
    apiKey: process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "",
    baseUrl: (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, ""),
    model: process.env.AI_MODEL || "gpt-4o-mini",
    timeoutMs: Number(process.env.AI_TIMEOUT_MS) || 30000,
    maxRetries: Number(process.env.AI_MAX_RETRIES ?? 1),
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postCompletion(
  body: Record<string, unknown>,
  signal: AbortSignal
): Promise<Response> {
  const { apiKey, baseUrl } = config();
  return fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal,
    cache: "no-store",
  });
}

/**
 * Low-level chat completion for any OpenAI-compatible provider
 * (OpenAI, Groq, Together, OpenRouter, local servers …).
 */
export async function chatComplete(options: ChatOptions): Promise<{ text: string }> {
  const { apiKey, model, timeoutMs, maxRetries } = config();
  if (!apiKey) throw new AiUnavailableError("No AI API key configured");

  const body: Record<string, unknown> = {
    model,
    messages: options.messages,
    temperature: options.temperature ?? 0.6,
    max_tokens: options.maxTokens ?? 1400,
  };
  if (options.json) body.response_format = { type: "json_object" };

  let usedPlainFormat = !options.json;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await postCompletion(body, controller.signal);

      if (res.status === 400 && options.json && !usedPlainFormat) {
        // Some providers don't support response_format; retry once without it.
        usedPlainFormat = true;
        delete body.response_format;
        attempt -= 1;
        continue;
      }

      if (res.status === 429 || res.status >= 500) {
        lastError = new AiUnavailableError(`AI request failed (${res.status})`);
        if (attempt < maxRetries) {
          await sleep(500 * (attempt + 1));
          continue;
        }
        throw lastError;
      }

      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new AiUnavailableError(
          `AI request failed (${res.status})${detail ? `: ${detail.slice(0, 160)}` : ""}`
        );
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: unknown } }[];
      };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        throw new AiOutputError("AI returned an empty response");
      }
      return { text: content.trim() };
    } catch (err) {
      if (err instanceof AiUnavailableError || err instanceof AiOutputError) {
        if (err instanceof AiOutputError) throw err;
        lastError = err;
        if (attempt < maxRetries) {
          await sleep(500 * (attempt + 1));
          continue;
        }
        throw err;
      }
      lastError = err;
      if (attempt < maxRetries) {
        await sleep(500 * (attempt + 1));
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error
    ? new AiUnavailableError(lastError.message)
    : new AiUnavailableError();
}

function extractJson(text: string): unknown {
  const cleaned = text
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  const candidates = [cleaned];
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(cleaned.slice(firstBrace, lastBrace + 1));
  }
  const firstBracket = cleaned.indexOf("[");
  const lastBracket = cleaned.lastIndexOf("]");
  if (firstBracket >= 0 && lastBracket > firstBracket) {
    candidates.push(cleaned.slice(firstBracket, lastBracket + 1));
  }
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // keep trying
    }
  }
  throw new AiOutputError("AI response was not valid JSON");
}

/**
 * Request structured JSON from the model, validate it, and repair once if the
 * response is malformed. Throws AiUnavailableError / AiOutputError on failure.
 */
export async function chatJSON<T>(
  options: ChatOptions & { schema: { parse: (data: unknown) => T } }
): Promise<T> {
  const { schema, ...opts } = options;
  const first = await chatComplete({ ...opts, json: true, temperature: opts.temperature ?? 0.4 });

  try {
    return schema.parse(extractJson(first.text));
  } catch {
    const repaired = await chatComplete({
      ...opts,
      json: true,
      temperature: 0,
      messages: [
        ...opts.messages,
        { role: "assistant", content: first.text },
        {
          role: "user",
          content:
            "Your previous reply was not valid against the required JSON schema. Reply again with ONLY the corrected JSON object, no markdown fences or commentary.",
        },
      ],
    });
    return schema.parse(extractJson(repaired.text));
  }
}
