"use client";

import { useEffect, useRef } from "react";
import { ArrowUp, Square } from "lucide-react";
import type {
  ChatMessage,
  FailedQuestion,
  PendingAnswer,
  Project,
} from "@/hooks/useRepoChat";
import { cn } from "@/lib/utils";
import { CopyButton, Markdown } from "./Markdown";
import { FileIcon } from "./FileIcon";
import { SummaryCard } from "./SummaryCard";
import { Problem, Working } from "./Waiting";

/** For repositories analyzed before the AI suggested its own questions. */
const SUGGESTIONS = [
  "Where should I start reading?",
  "Explain the architecture step by step",
  "How do I run this project locally?",
];

const plural = (count: number) => `${count} ${count === 1 ? "file" : "files"}`;

function Question({ children }: { children: string }) {
  return (
    <div
      data-question
      className="ml-auto w-fit max-w-[85%] scroll-mt-6 rounded-2xl rounded-br-md bg-raised px-5 py-3 leading-relaxed break-words whitespace-pre-wrap"
    >
      {children}
    </div>
  );
}

function Answer({
  message,
  repoUrl,
  pending,
}: {
  message: ChatMessage;
  repoUrl: string;
  /** Set while this answer is being written. */
  pending?: PendingAnswer;
}) {
  if (message.uiComponent === "ProjectSummaryCard" && message.uiData)
    return <SummaryCard data={message.uiData} />;

  if (pending && !message.content) {
    const { reading } = pending;
    return (
      <div className="space-y-4">
        <Working
          isBusy={pending.isBusy}
          text={
            !reading
              ? "Choosing which files to read"
              : message.filesUsed
                ? message.filesUsed.length > 0
                  ? `Read ${plural(message.filesUsed.length)}, writing the answer`
                  : "Writing the answer"
                : `Reading ${plural(reading.length)}`
          }
        />
        <div aria-hidden className="space-y-3 pt-1">
          <div className="skeleton h-4 w-11/12" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-3/5" />
        </div>
      </div>
    );
  }

  return (
    <article className="animate-rise">
      <div className={cn(pending && "is-writing")}>
        <Markdown>{message.content}</Markdown>
      </div>
      <footer className="mt-4 flex flex-wrap items-center gap-2">
        {message.filesUsed?.map((path) => (
          <a
            key={path}
            href={`${repoUrl}/blob/HEAD/${path.split("/").map(encodeURIComponent).join("/")}`}
            target="_blank"
            rel="noopener noreferrer"
            title={`Open ${path} on GitHub`}
            className="flex max-w-full items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 font-mono text-xs text-dim transition-colors hover:border-mint/50 hover:text-mint"
          >
            <FileIcon path={path} />
            <span className="truncate">{path}</span>
          </a>
        ))}
        {!pending && <CopyButton text={message.content} label="Copy answer" />}
      </footer>
    </article>
  );
}

interface ChatThreadProps {
  project: Project;
  pending?: PendingAnswer;
  failed?: FailedQuestion;
  draft: string;
  onDraftChange: (draft: string) => void;
  onSend: (question: string) => void;
  onStop: () => void;
  onDismissFailed: () => void;
}

export function ChatThread({
  project,
  pending,
  failed,
  draft,
  onDraftChange,
  onSend,
  onStop,
  onDismissFailed,
}: ChatThreadProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messages: ChatMessage[] = pending
    ? [
        ...project.chatHistory,
        { role: "user", content: pending.question },
        pending.answer,
      ]
    : project.chatHistory;
  const ownQuestions = project.chatHistory[0]?.uiData?.questions;
  const suggestions = ownQuestions?.length ? ownQuestions : SUGGESTIONS;
  const lastIndex = messages.length - 1;
  const questionCount =
    messages.filter((m) => m.role === "user").length + (failed ? 1 : 0);

  // Show a new question at the top, then leave scrolling to the reader.
  useEffect(() => {
    const questions =
      scrollRef.current?.querySelectorAll<HTMLElement>("[data-question]");
    questions?.[questions.length - 1]?.scrollIntoView({ block: "start" });
  }, [project._id, questionCount]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 200)}px`;
    if (draft) input.focus();
  }, [draft]);

  const send = (text: string) => {
    const question = text.trim();
    if (!question || pending) return;
    onDraftChange("");
    onSend(question);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        className="scroll-centered relative flex-1 overflow-y-auto"
      >
        <div className="mx-auto max-w-3xl space-y-8 px-4 py-8 md:px-8">
          {messages.map((message, index) =>
            message.role === "user" ? (
              <Question key={index}>{message.content}</Question>
            ) : (
              <div
                key={index}
                // Leaves room to keep the latest question at the top.
                className={cn(
                  index > 0 &&
                    index === lastIndex &&
                    !failed &&
                    "min-h-[calc(100dvh-18rem)]",
                )}
              >
                <Answer
                  message={message}
                  repoUrl={`https://github.com/${project.owner}/${project.repoName}`}
                  pending={index === lastIndex ? pending : undefined}
                />
              </div>
            ),
          )}

          {failed && (
            <>
              <Question>{failed.question}</Question>
              <div className="min-h-[calc(100dvh-18rem)]">
                <Problem
                  title="No answer yet"
                  message={failed.error}
                  onRetry={() => onSend(failed.question)}
                  onDismiss={() => {
                    onDraftChange(failed.question);
                    onDismissFailed();
                  }}
                  dismissLabel="Edit question"
                />
              </div>
            </>
          )}

          {messages.length <= 1 && !failed && (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((text) => (
                <button
                  key={text}
                  onClick={() => send(text)}
                  className="cursor-pointer rounded-xl border border-line px-4 py-2.5 text-sm transition-colors hover:border-mint/60 hover:text-mint"
                >
                  {text}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="scroll-centered shrink-0 overflow-hidden">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            send(draft);
          }}
          className="mx-auto w-full max-w-3xl px-4 pb-5 md:px-8"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-2 transition-colors focus-within:border-mint/60">
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              maxLength={4000}
              onChange={(event) => onDraftChange(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  send(draft);
                }
              }}
              aria-label={`Ask about ${project.repoName}`}
              placeholder={`Ask about ${project.repoName}`}
              className="max-h-50 flex-1 resize-none bg-transparent px-3 py-2 leading-6 outline-none placeholder:text-dim/70"
            />
            {pending ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop"
                title="Stop"
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-raised transition-colors hover:border-coral/60 hover:text-coral"
              >
                <Square size={14} fill="currentColor" />
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Send"
                disabled={!draft.trim()}
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-mint text-ink transition-colors hover:bg-fog disabled:cursor-not-allowed disabled:bg-raised disabled:text-dim"
              >
                <ArrowUp size={18} />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
