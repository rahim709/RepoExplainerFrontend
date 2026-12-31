"use client";

import { useEffect, useState } from "react";
import { FileCode2 } from "lucide-react";
import { cn } from "@/lib/utils";

const FILES = [
  "src/app.ts",
  "src/db.ts",
  "src/controllers/auth.controller.ts",
  "src/controllers/chat.controller.ts",
  "src/controllers/repo.controller.ts",
  "src/middlewares/auth.ts",
  "src/models/project.model.ts",
  "src/models/user.model.ts",
  "src/routes/users.route.ts",
  "src/services/ai.service.ts",
  "src/services/github.service.ts",
];

// Real questions about RepoExplainer's own backend.
const SCENES = [
  {
    question: "How is login handled?",
    files: [
      "src/controllers/auth.controller.ts",
      "src/middlewares/auth.ts",
      "src/routes/users.route.ts",
    ],
    answer:
      "loginUser checks the password with bcrypt, then stores a signed JWT in an httpOnly cookie. authMiddleware verifies that cookie on every protected route.",
  },
  {
    question: "Where does the source code come from?",
    files: [
      "src/services/github.service.ts",
      "src/controllers/repo.controller.ts",
    ],
    answer:
      "getRepoTree lists the default branch through the GitHub API. getFileContent then downloads only the files a question needs.",
  },
  {
    question: "What gets saved for each repo?",
    files: [
      "src/models/project.model.ts",
      "src/controllers/repo.controller.ts",
    ],
    answer:
      "Each Project document keeps the owner, the AI analysis, the file list and the full chat history, linked to one user.",
  },
];

/** Plays the product in small: question, files being read, answer. */
export function HeroDemo() {
  const [step, setStep] = useState({ scene: 0, phase: 0 });

  useEffect(() => {
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isStill && step.phase === 2) return;
    const timer = setTimeout(
      () =>
        setStep(({ scene, phase }) =>
          phase < 2
            ? { scene, phase: isStill ? 2 : phase + 1 }
            : { scene: (scene + 1) % SCENES.length, phase: 0 },
        ),
      isStill ? 0 : [900, 1300, 6000][step.phase],
    );
    return () => clearTimeout(timer);
  }, [step]);

  const { question, files, answer } = SCENES[step.scene];

  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-black/50"
    >
      <div className="border-b border-line px-5 py-3 font-mono text-xs text-dim">
        ArpitKrSingh7/tamboBackend
      </div>

      <ul className="px-3 py-3 font-mono text-[13px] leading-7">
        {FILES.map((file) => {
          const isRead = step.phase > 0 && files.includes(file);
          const cut = file.lastIndexOf("/") + 1;
          return (
            <li
              key={file}
              style={{
                transitionDelay: isRead
                  ? `${files.indexOf(file) * 220}ms`
                  : "0ms",
              }}
              className={cn(
                "flex items-center gap-2.5 truncate rounded-md px-2 transition-colors duration-300",
                isRead ? "bg-mint/12 text-mint" : "text-dim",
              )}
            >
              <FileCode2 size={14} className="shrink-0" />
              <span className="truncate">
                <span className="opacity-60">{file.slice(0, cut)}</span>
                {file.slice(cut)}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="min-h-48 border-t border-line bg-raised/50 p-5 sm:min-h-44">
        <p key={question} className="animate-rise font-medium">
          {question}
        </p>
        {step.phase === 2 ? (
          <p className="animate-rise mt-3 text-sm leading-relaxed text-dim">
            {answer}
          </p>
        ) : (
          <p className="mt-3 text-sm text-mint">
            {step.phase === 1 ? `Reading ${files.length} files` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
