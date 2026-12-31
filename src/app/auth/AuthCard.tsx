"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export const Field = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    error?: string;
  }
>(function Field({ label, error, ...props }, ref) {
  const id = React.useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        ref={ref}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="h-12 w-full rounded-xl border border-line bg-ink px-4 outline-none transition-colors placeholder:text-dim/60 focus:border-mint aria-invalid:border-coral"
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-coral">
          {error}
        </p>
      )}
    </div>
  );
});

export function AuthCard({
  title,
  subtitle,
  submitLabel,
  isLoading,
  onSubmit,
  other,
  children,
}: {
  title: string;
  subtitle: string;
  submitLabel: string;
  isLoading: boolean;
  onSubmit: React.FormEventHandler;
  other: { text: string; label: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <div className="animate-rise w-full max-w-md">
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-9">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          {title}
        </h1>
        <p className="mt-2 text-dim">{subtitle}</p>
        <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
          {children}
          <button
            type="submit"
            disabled={isLoading}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-mint font-semibold text-ink transition-colors hover:bg-fog disabled:cursor-wait disabled:opacity-60"
          >
            {isLoading && <Loader2 size={18} className="animate-spin" />}
            {isLoading ? "One moment" : submitLabel}
          </button>
        </form>
      </div>
      <p className="mt-6 text-center text-dim">
        {other.text}{" "}
        <Link
          href={other.href}
          className="font-medium text-mint hover:underline"
        >
          {other.label}
        </Link>
      </p>
    </div>
  );
}
