export class WebResearchError extends Error {
  constructor(message = "Web research is unavailable") {
    super(message);
    this.name = "WebResearchError";
  }
}

type OlostepAnswerResponse = {
  id?: string;
  result?: {
    json_content?: string | null;
    json_hosted_url?: string | null;
    sources?: unknown;
    result?: unknown;
  } | null;
};

export function isWebResearchConfigured(): boolean {
  return Boolean(process.env.OLOSTEP_API_KEY);
}

function config() {
  return {
    apiKey: process.env.OLOSTEP_API_KEY || "",
    baseUrl: (process.env.OLOSTEP_BASE_URL || "https://api.olostep.com/v1").replace(/\/+$/, ""),
    timeoutMs: Number(process.env.OLOSTEP_TIMEOUT_MS) || 90000,
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractAnswerText(jsonText: string | null, raw: unknown): string | null {
  if (jsonText) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return jsonText.trim() || null;
    }
    if (typeof parsed === "string") return parsed.trim() || null;
    if (parsed && typeof parsed === "object") {
      const record = parsed as Record<string, unknown>;
      for (const key of ["result", "answer", "text", "content", "explanation", "markdown"]) {
        const value = record[key];
        if (typeof value === "string" && value.trim()) return value.trim();
      }
      return JSON.stringify(parsed);
    }
  }
  if (raw && typeof raw === "object") {
    const record = raw as Record<string, unknown>;
    for (const key of ["result", "answer", "text", "content", "markdown"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
  }
  return null;
}

/**
 * Server-only Olostep Answers client. Searches the web, validates facts and
 * returns an AI answer in the requested JSON shape (or plain text).
 */
export async function olostepAnswer(input: {
  task: string;
  jsonFormat?: Record<string, unknown>;
}): Promise<{ jsonText: string | null; text: string | null; sources: string[] }> {
  const { apiKey, baseUrl, timeoutMs } = config();
  if (!apiKey) throw new WebResearchError("No Olostep API key configured");

  const body: Record<string, unknown> = { task: input.task };
  if (input.jsonFormat) body.json_format = input.jsonFormat;

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${baseUrl}/answers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: "no-store",
      });

      if (res.status === 429 || res.status >= 500) {
        lastError = new WebResearchError(`Olostep request failed (${res.status})`);
        if (attempt + 1 < maxAttempts) {
          await sleep(1500 * (attempt + 1));
          continue;
        }
        throw lastError;
      }

      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new WebResearchError(
          `Olostep request failed (${res.status})${detail ? `: ${detail.slice(0, 140)}` : ""}`
        );
      }

      const data = (await res.json()) as OlostepAnswerResponse;
      const jsonText =
        typeof data.result?.json_content === "string" ? data.result.json_content : null;
      const sources = Array.isArray(data.result?.sources)
        ? data.result.sources.filter((s): s is string => typeof s === "string")
        : [];
      const text = extractAnswerText(jsonText, data.result?.result);

      return { jsonText, text, sources: [...new Set(sources)].slice(0, 8) };
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      lastError = aborted
        ? new WebResearchError("Olostep request timed out")
        : err instanceof WebResearchError
          ? err
          : new WebResearchError(err instanceof Error ? err.message : "Olostep network error");
      if (aborted || attempt + 1 >= maxAttempts) throw lastError;
      await sleep(1500 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new WebResearchError();
}
