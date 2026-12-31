"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, RotateCcw, TriangleAlert } from "lucide-react";
import type { Analysis } from "@/hooks/useRepoChat";
import { cn } from "@/lib/utils";

const SLOW_AFTER_SECONDS = 15;

function useSeconds() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(
      () => setSeconds(Math.floor((Date.now() - started) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);
  return seconds;
}

function SlowNote({ seconds, isBusy }: { seconds: number; isBusy?: boolean }) {
  const text = isBusy
    ? "The AI is busy, so we're trying another model."
    : seconds >= SLOW_AFTER_SECONDS
      ? "This is taking longer than usual, but it's still working."
      : null;
  return text && <p className="animate-rise text-sm text-dim">{text}</p>;
}

/** One line of work in progress, with the real elapsed time. */
export function Working({ text, isBusy }: { text: string; isBusy?: boolean }) {
  const seconds = useSeconds();
  return (
    <div className="animate-rise space-y-2">
      <div className="flex items-center gap-3">
        <Loader2 size={16} className="shrink-0 animate-spin text-mint" />
        <span role="status">{text}</span>
        <span className="font-mono text-sm text-dim tabular-nums" aria-hidden>
          {seconds}s
        </span>
      </div>
      <SlowNote seconds={seconds} isBusy={isBusy} />
    </div>
  );
}

export function Problem({
  title,
  message,
  onRetry,
  onDismiss,
  dismissLabel,
}: {
  title: string;
  message: string;
  onRetry: () => void;
  onDismiss: () => void;
  dismissLabel: string;
}) {
  return (
    <div
      role="alert"
      className="animate-rise rounded-2xl border border-coral/40 bg-coral/8 p-5"
    >
      <p className="flex items-center gap-2.5 font-semibold">
        <TriangleAlert size={17} className="shrink-0 text-coral" />
        <span className="min-w-0 break-words">{title}</span>
      </p>
      <p className="mt-2 leading-relaxed text-dim">{message}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm font-medium">
        <button
          onClick={onRetry}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-mint px-4 py-2 text-ink transition-colors hover:bg-fog"
        >
          <RotateCcw size={14} /> Try again
        </button>
        <button
          onClick={onDismiss}
          className="cursor-pointer rounded-lg border border-line px-4 py-2 transition-colors hover:border-mint/50"
        >
          {dismissLabel}
        </button>
      </div>
    </div>
  );
}

const STEPS = ["finding", "reading", "writing"] as const;

/** Shows each real step of an analysis, and the shape of what is coming. */
export function AnalysisProgress({
  analysis,
  onRetry,
  onCancel,
}: {
  analysis: Analysis;
  onRetry: () => void;
  onCancel: () => void;
}) {
  const seconds = useSeconds();
  const name = analysis.url
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .replace(/[?#].*$/, "");

  if (analysis.error)
    return (
      <div className="w-full max-w-xl">
        <Problem
          title={`Couldn't explain ${name}`}
          message={analysis.error}
          onRetry={onRetry}
          onDismiss={onCancel}
          dismissLabel="Use another link"
        />
      </div>
    );

  const current = STEPS.indexOf(analysis.step);
  const labels = [
    analysis.fileCount
      ? `Found ${analysis.fileCount.toLocaleString()} source files`
      : "Finding the repository",
    current > 1 ? "Read the key files" : "Reading the key files",
    "Writing the summary",
  ];

  return (
    <div className="w-full max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <h1 className="min-w-0 font-display text-3xl font-bold tracking-tight break-words md:text-4xl">
          {name}
        </h1>
        <button
          onClick={onCancel}
          className="shrink-0 cursor-pointer rounded-lg border border-line px-3 py-1.5 text-sm transition-colors hover:border-coral/60 hover:text-coral"
        >
          Cancel
        </button>
      </div>

      <ol className="mt-7 space-y-3" aria-live="polite">
        {labels.map((label, index) => (
          <li
            key={STEPS[index]}
            className={cn(
              "flex items-start gap-3 transition-colors",
              index > current && "text-dim/60",
            )}
          >
            <span className="flex h-6 w-5 shrink-0 items-center justify-center">
              {index < current ? (
                <Check size={17} className="text-mint" />
              ) : index === current ? (
                <Loader2 size={17} className="animate-spin text-mint" />
              ) : (
                <span className="size-1.5 rounded-full bg-line" />
              )}
            </span>
            <span className="min-w-0">
              {label}
              {index === 1 && Boolean(analysis.reading?.length) && (
                <span className="animate-rise mt-0.5 block font-mono text-xs leading-5 break-words text-dim">
                  {analysis.reading?.join(", ")}
                </span>
              )}
            </span>
            {index === current && (
              <span
                className="ml-auto font-mono text-sm leading-6 text-dim tabular-nums"
                aria-hidden
              >
                {seconds}s
              </span>
            )}
          </li>
        ))}
      </ol>
      <div className="mt-3 min-h-6 pl-8">
        <SlowNote seconds={seconds} isBusy={analysis.isBusy} />
      </div>

      <div
        aria-hidden
        className="mt-4 rounded-2xl border border-line bg-surface p-6 md:p-8"
      >
        <div className="skeleton h-9 w-1/2" />
        <div className="skeleton mt-6 h-4 w-full" />
        <div className="skeleton mt-3 h-4 w-11/12" />
        <div className="skeleton mt-3 h-4 w-2/3" />
        <div className="mt-7 flex gap-2">
          <div className="skeleton h-7 w-20" />
          <div className="skeleton h-7 w-24" />
          <div className="skeleton h-7 w-16" />
        </div>
      </div>
    </div>
  );
}

/** The layout of the workspace, shown while the session is checked. */
export function WorkspaceSkeleton() {
  return (
    <div
      className="flex h-dvh"
      role="status"
      aria-label="Opening your workspace"
    >
      <div className="hidden w-72 flex-col gap-3 border-r border-line bg-surface p-4 lg:flex">
        <div className="skeleton mb-3 h-7 w-40" />
        <div className="skeleton h-11" />
        <div className="skeleton mt-3 h-12" />
        <div className="skeleton h-12" />
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-xl">
          <div className="skeleton h-12 w-4/5" />
          <div className="skeleton mt-5 h-5 w-3/5" />
          <div className="skeleton mt-9 h-16" />
        </div>
      </div>
    </div>
  );
}
