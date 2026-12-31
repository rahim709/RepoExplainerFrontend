"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { HeroDemo } from "@/app/components/HeroDemo";
import { Navbar } from "@/app/components/Navbar";
import { RepoInput } from "@/app/components/RepoInput";

const STEPS = [
  {
    title: "Paste a link",
    text: "Any public GitHub repository works. There is nothing to install or clone.",
  },
  {
    title: "Get the overview",
    text: "See what the project does, its tech stack, its architecture and how complex it is.",
  },
  {
    title: "Ask anything",
    text: "For each question, the AI opens the files that matter and answers from the real code.",
  },
];

export default function Home() {
  const router = useRouter();

  const start = (url: string) => {
    localStorage.setItem("pendingRepoUrl", url);
    // The workspace sends guests to sign in, then picks the link up again.
    router.push("/chat");
  };

  return (
    <div className="min-h-screen overflow-x-hidden">
      <Navbar />

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 md:px-8 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-12">
          <div className="min-w-0">
            <h1 className="font-display text-5xl leading-[1.02] font-extrabold tracking-tight text-balance sm:text-6xl xl:text-7xl">
              Understand any codebase by{" "}
              <span className="text-mint">asking it</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-dim">
              Paste a GitHub link. RepoExplainer sums up the project, then
              answers your questions and shows you which files it read.
            </p>
            <div className="mt-9 max-w-xl">
              <RepoInput onSubmit={start} />
            </div>
          </div>
          <div className="min-w-0">
            <HeroDemo />
          </div>
        </section>

        <section className="border-t border-line bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-20 md:px-8">
            <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight text-balance md:text-4xl">
              From an unfamiliar repo to a clear answer
            </h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title} className="border-t-2 border-mint/40 pt-5">
                  <h3 className="text-xl font-semibold">
                    <span className="mr-3 font-mono text-mint">
                      {index + 1}
                    </span>
                    {step.title}
                  </h3>
                  <p className="mt-3 leading-relaxed text-dim">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-dim md:px-8">
          <span>© {new Date().getFullYear()} RepoExplainer</span>
          <Link href="/auth/register" className="text-mint hover:underline">
            Create a free account
          </Link>
        </div>
      </footer>
    </div>
  );
}
