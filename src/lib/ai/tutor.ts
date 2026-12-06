import { chatComplete, isAiConfigured } from "./client";
import { buildTutorMessages, type TutorPromptContext } from "./prompts";
import { offlineTutorReply } from "./fallback";
import { isWebResearchConfigured } from "../web/olostep";
import { appendSources, webTutorAnswer } from "../web/research";
import type { Profile, TutorStyle } from "../types";

export type TutorReplyInput = {
  question: string;
  subject: string;
  topic: string;
  style: TutorStyle;
  profile: Profile | null;
  weakTopics: { topic: string; avg: number }[];
  strongTopics: { topic: string; avg: number }[];
  history: { role: "user" | "assistant"; content: string }[];
};

export async function generateTutorReply(
  input: TutorReplyInput
): Promise<{ content: string; source: "ai" | "web" | "offline" }> {
  if (isAiConfigured()) {
    try {
      const ctx: TutorPromptContext = {
        profile: input.profile,
        subject: input.subject,
        topic: input.topic,
        weakTopics: input.weakTopics,
        strongTopics: input.strongTopics,
        style: input.style,
        history: input.history,
        question: input.question,
      };
      const { text } = await chatComplete({
        messages: buildTutorMessages(ctx),
        temperature: input.style === "test" ? 0.75 : 0.65,
        maxTokens: 1600,
      });
      if (text.trim()) return { content: text.trim(), source: "ai" };
    } catch (err) {
      console.warn(
        "[tutor] AI reply failed; trying fallback:",
        err instanceof Error ? err.message : err
      );
    }
  }

  // No LLM key (or AI failed): ground the answer in live web research for any
  // subject/topic, curated or not, instead of a generic study framework.
  if (isWebResearchConfigured()) {
    const web = await webTutorAnswer({
      question: input.question,
      subject: input.subject,
      topic: input.topic,
      style: input.style,
      profile: input.profile,
    });
    if (web) {
      return { content: appendSources(web.content, web.sources), source: "web" };
    }
  }

  return {
    content: offlineTutorReply({
      question: input.question,
      subject: input.subject,
      topic: input.topic,
      style: input.style,
      profile: input.profile,
    }),
    source: "offline",
  };
}
