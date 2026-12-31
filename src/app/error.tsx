"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => console.error(error), [error]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
      <h1 className="font-display text-4xl font-bold tracking-tight">
        Something broke on this page
      </h1>
      <p className="text-dim">Your repositories and chats are safe.</p>
      <button
        onClick={reset}
        className="cursor-pointer rounded-xl bg-mint px-5 py-2.5 font-semibold text-ink transition-colors hover:bg-fog"
      >
        Reload it
      </button>
    </main>
  );
}
