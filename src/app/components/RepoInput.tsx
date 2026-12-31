"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

const EXAMPLES = [
  "expressjs/express",
  "rahim709/RepoExplainerFrontend",
  "ArpitKrSingh7/HumanActivityRecognition",
];

export function RepoInput({ onSubmit }: { onSubmit: (url: string) => void }) {
  const [value, setValue] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!/github\.com[/:][^/\s]+\/[^/\s]+/i.test(value)) {
      toast.error("Paste a repository link, like github.com/owner/repo.");
      return;
    }
    onSubmit(value.trim());
  };

  return (
    <div className="w-full">
      <form
        onSubmit={submit}
        className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-2 transition-colors focus-within:border-mint/60 sm:flex-row"
      >
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-label="GitHub repository link"
          placeholder="github.com/owner/repo"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="h-12 min-w-0 shrink-0 bg-transparent sm:flex-1 sm:shrink px-4 font-mono text-base outline-none placeholder:text-dim/70"
        />
        <button
          type="submit"
          className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-mint px-6 font-semibold text-ink transition-colors hover:bg-fog"
        >
          Explain it <ArrowRight size={18} />
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-dim">
        <span>Or try</span>
        {EXAMPLES.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => onSubmit(`https://github.com/${name}`)}
            className="cursor-pointer rounded-lg border border-line px-3 py-1.5 font-mono text-xs transition-colors hover:border-mint/50 hover:text-fog"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
