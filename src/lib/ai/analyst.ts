import { z } from "zod";
import { chatJSON, isAiConfigured } from "./client";
import { buildFeedbackMessages, type FeedbackContext } from "./prompts";
import { offlineFeedback, type OfflineFeedback } from "./fallback";

const FeedbackSchema = z.object({
  headline: z.string().min(1),
  summary: z.string().min(1),
  strengths: z.array(z.string()).default([]),
  gaps: z.array(z.string()).default([]),
  nextSteps: z.array(z.string()).default([]),
});

export type FeedbackResult = OfflineFeedback & { source: "ai" | "offline" };

/**
 * The Learning Analyst: qualitative feedback on one completed attempt.
 * Numerical scores are always computed by the backend; this only writes prose.
 */
export async function generateFeedback(ctx: FeedbackContext): Promise<FeedbackResult> {
  const fallback = offlineFeedback({
    subject: ctx.subject,
    topic: ctx.topic,
    kind: ctx.kind,
    score: ctx.score,
    topicResults: ctx.topicResults,
  });

  if (isAiConfigured()) {
    try {
      const data = await chatJSON({
        messages: buildFeedbackMessages(ctx),
        schema: FeedbackSchema,
        temperature: 0.5,
        maxTokens: 900,
      });
      return {
        headline: data.headline,
        summary: data.summary,
        strengths: data.strengths.length ? data.strengths : fallback.strengths,
        gaps: data.gaps.length ? data.gaps : fallback.gaps,
        nextSteps: data.nextSteps.length ? data.nextSteps : fallback.nextSteps,
        source: "ai",
      };
    } catch (err) {
      console.warn(
        "[analyst] AI feedback failed; using deterministic feedback:",
        err instanceof Error ? err.message : err
      );
    }
  }

  return { ...fallback, source: "offline" };
}
