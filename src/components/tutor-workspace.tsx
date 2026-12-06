"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ClipboardCheck,
  Code2,
  Globe2,
  History,
  Lightbulb,
  MessageSquarePlus,
  Plus,
  Sigma,
  Sparkles,
  TriangleAlert,
  X,
} from "lucide-react";
import { Markdown } from "@/components/markdown";
import { PageHeader, Spinner } from "@/components/ui";
import { initials, formatRelative } from "@/lib/format";
import type {
  ConversationSummaryDto,
  SubjectWithTopics,
  TutorMessageDto,
} from "@/lib/dto";

type Style = "default" | "simple" | "example" | "math" | "code" | "test";

const STYLE_ACTIONS: { style: Style; label: string; short: string; icon: typeof Sparkles }[] = [
  { style: "simple", label: "Explain simply", short: "Explain this simply, like I'm new to it.", icon: Sparkles },
  { style: "example", label: "Give an example", short: "Give me a concrete real-world example.", icon: Lightbulb },
  { style: "math", label: "Explain mathematically", short: "Explain this with the underlying math and formulas.", icon: Sigma },
  { style: "code", label: "Show practical code", short: "Show me practical code that demonstrates this.", icon: Code2 },
  { style: "test", label: "Test my understanding", short: "Test my understanding with diagnostic questions.", icon: ClipboardCheck },
];

const STYLE_LABELS: Record<string, string> = {
  simple: "Simple explanation",
  example: "Example",
  math: "Mathematical explanation",
  code: "Practical code",
  test: "Knowledge check",
};

export function TutorWorkspace({
  subjects,
  initialConversations,
  initialSubject,
  initialTopic,
  initialStyle,
  learnerName,
  webConfigured,
}: {
  subjects: SubjectWithTopics[];
  initialConversations: ConversationSummaryDto[];
  initialSubject: string;
  initialTopic: string;
  initialStyle: string | null;
  learnerName: string;
  webConfigured: boolean;
}) {
  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<TutorMessageDto[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  const [subjectName, setSubjectName] = useState(initialSubject);
  const [topicName, setTopicName] = useState(initialTopic);
  const [customTopic, setCustomTopic] = useState("");
  const [customTopicMode, setCustomTopicMode] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const autoStarted = useRef(false);

  const subject = subjects.find((s) => s.name === subjectName) ?? subjects[0];
  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending, activeId]);

  useEffect(() => {
    if (autoStarted.current || !initialStyle || !initialSubject) return;
    autoStarted.current = true;
    const style = initialStyle as Style;
    const action = STYLE_ACTIONS.find((a) => a.style === style);
    void beginConversation(initialSubject, initialTopic, style, action?.short ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function selectConversation(id: string) {
    if (id === activeId) {
      setHistoryOpen(false);
      return;
    }
    setActiveId(id);
    setHistoryOpen(false);
    setError(null);
    setLoadingMessages(true);
    setMessages([]);
    try {
      const res = await fetch(`/api/tutor/conversations/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load this conversation.");
      setMessages(json.messages ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this conversation.");
    } finally {
      setLoadingMessages(false);
    }
  }

  function touchConversation(id: string, patch: Partial<ConversationSummaryDto>) {
    setConversations((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, ...patch } : c));
      return next.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    });
  }

  async function beginConversation(
    subjectValue: string,
    topicValue: string,
    style: Style,
    initialContent: string
  ) {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/tutor/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subjectValue, topic: topicValue }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not start the conversation.");
      const conversation = json.conversation as ConversationSummaryDto;
      setConversations((prev) => [conversation, ...prev]);
      setActiveId(conversation.id);
      setMessages([]);
      if (initialContent) {
        await sendTo(conversation, initialContent, style);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the conversation.");
    } finally {
      setStarting(false);
    }
  }

  async function sendTo(conversation: ConversationSummaryDto, content: string, style: Style) {
    const optimisticId = `pending-${Date.now()}`;
    const optimistic: TutorMessageDto = {
      id: optimisticId,
      role: "user",
      content: content || STYLE_LABELS[style] || "Continue.",
      style,
      source: null,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/tutor/conversations/${conversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, style }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "The tutor could not respond. Try again.");
      setMessages((prev) =>
        prev
          .map((m) => (m.id === optimisticId ? (json.userMessage as TutorMessageDto) : m))
          .concat(json.message as TutorMessageDto)
      );
      touchConversation(conversation.id, {
        title: json.title ?? conversation.title,
        updatedAt: new Date().toISOString(),
        lastMessage: String(json.message?.content ?? "").slice(0, 200),
        messageCount: conversation.messageCount + 2,
      });
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setError(err instanceof Error ? err.message : "The tutor could not respond. Try again.");
    } finally {
      setSending(false);
    }
  }

  async function send(content: string = input, style: Style = "default") {
    if (!activeConversation || sending) return;
    if (!content.trim() && style === "default") return;
    if (style === "default") setInput("");
    await sendTo(activeConversation, content.trim(), style);
  }

  const subjectReady = Boolean(subjectName);

  async function startNewChat() {
    if (!subjectReady) return;
    const subjectValue = subjectName;
    const topicValue = customTopicMode ? customTopic.trim() : topicName;
    await beginConversation(subjectValue, topicValue, "default", "");
  }

  function onComposerKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  const historyList = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
          Conversations
        </p>
        <span className="text-[10px] text-slate-400">{conversations.length}</span>
      </div>
      <div className="mt-2 flex-1 space-y-1 overflow-y-auto scroll-thin pr-1">
        {conversations.map((conversation) => (
          <button
            key={conversation.id}
            type="button"
            onClick={() => selectConversation(conversation.id)}
            className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
              conversation.id === activeId
                ? "border-violet-200 bg-violet-50/70"
                : "border-transparent hover:border-slate-200 hover:bg-slate-50"
            }`}
          >
            <p className="truncate text-[13px] font-semibold text-navy-900">
              {conversation.title}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {conversation.topic || conversation.subject || "General"} ·{" "}
              {formatRelative(conversation.updatedAt)}
            </p>
          </button>
        ))}
        {!conversations.length && (
          <p className="px-2 py-6 text-center text-xs leading-relaxed text-slate-400">
            No conversations yet.
            <br />
            Start one on the right.
          </p>
        )}
      </div>
    </div>
  );

  const setupPanel = (
    <div className="flex h-full items-center justify-center overflow-y-auto scroll-thin p-6">
      <div className="w-full max-w-lg">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-electric-500 text-white shadow-glow">
          <Sparkles size={22} />
        </span>
        <h2 className="mt-4 font-display text-xl font-extrabold text-navy-900">
          Start a conversation
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
          Pick a subject and topic. Your tutor already knows your level, explanation
          preferences and past performance, so answers are tailored to you.
        </p>
        {webConfigured && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-violet-600">
            <Globe2 size={12} /> Answers can be grounded in live web research — add new subjects in
            My Subjects to study them here.
          </p>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Subject</span>
            <select
              className="select"
              value={subjectName}
              onChange={(event) => {
                setSubjectName(event.target.value);
                setTopicName("");
                setCustomTopicMode(false);
              }}
            >
              {subjects.map((s) => (
                <option key={s.slug} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Topic</span>
            <select
              className="select"
              value={customTopicMode ? "__custom__" : topicName}
              onChange={(event) => {
                if (event.target.value === "__custom__") {
                  setCustomTopicMode(true);
                } else {
                  setCustomTopicMode(false);
                  setTopicName(event.target.value);
                }
              }}
            >
              <option value="">Any topic</option>
              {subject?.topics.map((t) => (
                <option key={t.slug} value={t.name}>
                  {t.name}
                </option>
              ))}
              <option value="__custom__">＋ Type any other topic…</option>
            </select>
            {customTopicMode && (
              <input
                className="input mt-2"
                placeholder="e.g. Fourier transforms"
                value={customTopic}
                maxLength={120}
                onChange={(event) => setCustomTopic(event.target.value)}
                aria-label="Custom topic"
              />
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void startNewChat()}
          disabled={starting || !subjectReady}
          className="btn-primary btn-md mt-4 w-full"
        >
          {starting ? <Spinner size={15} /> : <MessageSquarePlus size={16} />}
          {starting ? "Creating conversation…" : "Start conversation"}
        </button>

        {subject && (
          <div className="mt-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Popular topics in {subject.name}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {subject.topics.slice(0, 5).map((topic) => (
                <button
                  key={topic.slug}
                  type="button"
                  onClick={() => setTopicName(topic.name)}
                  className={`chip transition ${
                    topicName === topic.name
                      ? "border-violet-200 bg-violet-50 text-violet-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-violet-200"
                  }`}
                >
                  {topic.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="AI Tutor"
        title="Your personal tutor"
        subtitle="Ask anything. Switch explanation styles instantly — every answer adapts to your profile and performance."
        actions={
          <>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="btn-secondary btn-sm lg:hidden"
            >
              <History size={14} /> History
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveId(null);
                setMessages([]);
                setInput("");
                setError(null);
              }}
              className="btn-primary btn-sm"
            >
              <Plus size={14} /> New chat
            </button>
          </>
        }
      />

      <div className="card grid h-[calc(100vh-215px)] min-h-[560px] overflow-hidden lg:grid-cols-[280px_1fr]">
        <aside className="hidden border-r border-slate-100 p-3 lg:block">{historyList}</aside>

        <section className="flex min-h-0 flex-col">
          {activeConversation ? (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-navy-900">
                    {activeConversation.topic || activeConversation.title}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {activeConversation.subject || "General"} · {messages.length} messages
                  </p>
                </div>
                <span className="badge shrink-0 bg-emerald-50 text-emerald-700">
                  <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Tutor active
                </span>
              </div>

              <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto scroll-thin px-4 py-5 sm:px-5">
                {loadingMessages && (
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Spinner size={14} /> Loading conversation…
                  </div>
                )}

                {!loadingMessages && messages.length === 0 && (
                  <div className="flex gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-electric-500 text-white">
                      <Sparkles size={15} />
                    </span>
                    <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-slate-100 bg-white px-4 py-3 text-sm leading-relaxed text-slate-600 shadow-sm">
                      Hi {learnerName} — I&apos;m ready to teach{" "}
                      <strong className="text-navy-900">
                        {activeConversation.topic || activeConversation.subject || "your subject"}
                      </strong>
                      . Ask me a question, or tap a style below and I&apos;ll take the lead.
                    </div>
                  </div>
                )}

                {messages.map((message) =>
                  message.role === "user" ? (
                    <div key={message.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-violet-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm sm:max-w-[75%]">
                        {message.content}
                      </div>
                    </div>
                  ) : (
                    <div key={message.id} className="flex gap-2.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-electric-500 text-white">
                        <Sparkles size={15} />
                      </span>
                      <div className="max-w-[88%] sm:max-w-[82%]">
                        <div className="rounded-2xl rounded-tl-md border border-slate-100 bg-white px-4 py-3 shadow-sm">
                          {message.style && STYLE_LABELS[message.style] && (
                            <span className="badge mb-2 bg-violet-50 text-violet-700">
                              {STYLE_LABELS[message.style]}
                            </span>
                          )}
                          <Markdown content={message.content} className="prose-lm" />
                        </div>
                      </div>
                    </div>
                  )
                )}

                {sending && (
                  <div className="flex gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-electric-500 text-white">
                      <Sparkles size={15} />
                    </span>
                    <div className="flex items-center gap-1 rounded-2xl rounded-tl-md border border-slate-100 bg-white px-4 py-3.5 shadow-sm">
                      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" />
                      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" />
                      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" />
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 px-3 pb-3 pt-2 sm:px-4">
                {error && (
                  <div className="mb-2 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    <TriangleAlert size={13} className="mt-0.5 shrink-0" />
                    {error}
                  </div>
                )}

                <div className="mb-2 flex flex-wrap gap-1.5">
                  {STYLE_ACTIONS.map((action) => (
                    <button
                      key={action.style}
                      type="button"
                      disabled={sending}
                      onClick={() => void send("", action.style)}
                      className="chip border-slate-200 bg-white transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
                      title={action.short}
                    >
                      <action.icon size={12} />
                      {action.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-100">
                  <textarea
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={onComposerKeyDown}
                    rows={1}
                    placeholder={`Ask anything about ${activeConversation.topic || activeConversation.subject || "this subject"}…`}
                    className="max-h-32 min-h-[38px] flex-1 resize-none border-0 bg-transparent px-2 py-2 text-sm text-navy-900 outline-none placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => void send()}
                    disabled={sending || !input.trim()}
                    className="btn-primary h-9 w-9 shrink-0 rounded-xl p-0"
                    aria-label="Send message"
                  >
                    {sending ? <Spinner size={15} /> : <ArrowUp size={17} />}
                  </button>
                </div>
                <p className="mt-1.5 px-1 text-[10px] text-slate-400">
                  Enter to send · Shift + Enter for a new line. Style buttons re-explain the
                  current topic.
                </p>
              </div>
            </>
          ) : (
            setupPanel
          )}
        </section>
      </div>

      {historyOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-navy-950/40 backdrop-blur-sm"
            onClick={() => setHistoryOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[85%] max-w-[320px] animate-fade-in flex-col bg-white p-4 shadow-float">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-sm font-bold text-navy-900">Conversation history</p>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="btn-ghost btn-sm"
                aria-label="Close history"
              >
                <X size={17} />
              </button>
            </div>
            <div className="min-h-0 flex-1">{historyList}</div>
          </div>
        </div>
      )}
    </div>
  );
}
