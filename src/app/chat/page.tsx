"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, FolderTree, Menu } from "lucide-react";
import { ChatSidebar } from "@/app/components/ChatSidebar";
import { ChatThread } from "@/app/components/ChatThread";
import { FileTree } from "@/app/components/FileTree";
import { RepoInput } from "@/app/components/RepoInput";
import { AnalysisProgress, WorkspaceSkeleton } from "@/app/components/Waiting";
import { useRepoChat } from "@/hooks/useRepoChat";
import { useSession, type User } from "@/lib/session";
import { downloadChat } from "@/lib/downloadChat";
import { cn } from "@/lib/utils";

const Centered = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
    {children}
  </div>
);

function Backdrop({ show, onClick }: { show: boolean; onClick: () => void }) {
  if (!show) return null;
  return (
    <div
      onClick={onClick}
      className="fixed inset-0 z-30 bg-black/60 lg:hidden"
    />
  );
}

function Workspace({ user }: { user: User }) {
  const searchParams = useSearchParams();
  const {
    projects,
    isLoadingProjects,
    project,
    files,
    pending,
    failed,
    busyIds,
    analysis,
    analyzeRepo,
    cancelAnalysis,
    sendMessage,
    stopAnswer,
    dismissFailed,
    deleteProject,
    openProject,
  } = useRepoChat();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFilesOpen, setIsFilesOpen] = useState(
    () => window.innerWidth >= 1280, // only rendered in the browser
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const hasStarted = useRef(false);

  // A link carried over from the landing page or ?repo= is analyzed only once.
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    const url =
      localStorage.getItem("pendingRepoUrl") ?? searchParams.get("repo");
    localStorage.removeItem("pendingRepoUrl");
    if (url) void analyzeRepo(url);
  }, [analyzeRepo, searchParams]);

  const setDraft = (id: string, draft: string) =>
    setDrafts((current) => ({ ...current, [id]: draft }));

  // Light up the files being read now, or those behind the latest answer.
  const activeFiles = pending
    ? (pending.answer.filesUsed ?? pending.reading ?? [])
    : (project?.chatHistory.findLast((m) => m.role === "model")?.filesUsed ??
      []);

  return (
    <div className="flex h-dvh overflow-hidden">
      <Backdrop show={isMenuOpen} onClick={() => setIsMenuOpen(false)} />
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 transition-[translate,visibility] duration-200 lg:visible lg:static lg:translate-x-0",
          !isMenuOpen && "invisible -translate-x-full",
        )}
      >
        <ChatSidebar
          user={user}
          projects={projects}
          isLoading={isLoadingProjects}
          activeId={project?._id}
          busyIds={busyIds}
          analysis={analysis}
          onNew={() => {
            openProject(null);
            setIsMenuOpen(false);
          }}
          onOpen={(id) => {
            openProject(id);
            setIsMenuOpen(false);
          }}
          onDelete={deleteProject}
        />
      </div>

      <main className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            "flex h-16 shrink-0 items-center gap-3 border-b border-line px-4 md:px-6",
            !project && "lg:hidden",
          )}
        >
          <button
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open menu"
            className="cursor-pointer rounded-lg p-2 text-dim hover:bg-raised hover:text-fog lg:hidden"
          >
            <Menu size={20} />
          </button>
          {project && (
            <>
              <a
                href={`https://github.com/${project.owner}/${project.repoName}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 truncate font-mono text-sm hover:text-mint"
              >
                <span className="text-dim">{project.owner}/</span>
                {project.repoName}
              </a>
              <button
                onClick={() => downloadChat(project)}
                aria-label="Download this chat"
                title="Download this chat"
                className="ml-auto shrink-0 cursor-pointer rounded-lg border border-line p-2 transition-colors hover:border-mint/50"
              >
                <Download size={15} />
              </button>
              <button
                onClick={() => setIsFilesOpen((isOpen) => !isOpen)}
                aria-expanded={isFilesOpen}
                className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm transition-colors hover:border-mint/50"
              >
                <FolderTree size={15} /> Files
              </button>
            </>
          )}
        </header>

        {project ? (
          <ChatThread
            key={project._id}
            project={project}
            pending={pending}
            failed={failed}
            draft={drafts[project._id] ?? ""}
            onDraftChange={(draft) => setDraft(project._id, draft)}
            onSend={(question) => void sendMessage(project._id, question)}
            onStop={() => stopAnswer(project._id)}
            onDismissFailed={() => dismissFailed(project._id)}
          />
        ) : (
          <div className="flex-1 overflow-y-auto">
            <div className="flex min-h-full flex-col items-center justify-center px-4 py-10">
              {analysis ? (
                <AnalysisProgress
                  key={`${analysis.url}${analysis.error ?? ""}`}
                  analysis={analysis}
                  onRetry={() => void analyzeRepo(analysis.url)}
                  onCancel={cancelAnalysis}
                />
              ) : (
                <div className="animate-rise w-full max-w-xl">
                  <h1 className="font-display text-4xl font-bold tracking-tight text-balance md:text-5xl">
                    Which repository should we explore?
                  </h1>
                  <p className="mt-4 mb-8 text-lg text-dim">
                    Paste the link of any public GitHub repository.
                  </p>
                  <RepoInput onSubmit={analyzeRepo} />
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {project && isFilesOpen && (
        <>
          <Backdrop show onClick={() => setIsFilesOpen(false)} />
          <div className="fixed inset-y-0 right-0 z-40 lg:static">
            <FileTree
              key={project._id}
              files={files}
              active={activeFiles}
              onClose={() => setIsFilesOpen(false)}
              onPick={(path) => {
                setDraft(project._id, `What does \`${path}\` do?`);
                if (window.innerWidth < 1024) setIsFilesOpen(false);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

function ChatPageContent() {
  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    if (session.status !== "guest") return;
    // Someone who came with a link is most likely new here.
    const isNew = localStorage.getItem("pendingRepoUrl");
    router.replace(isNew ? "/auth/register" : "/auth/login");
  }, [session.status, router]);

  if (session.status === "user") return <Workspace user={session.user} />;
  if (session.status === "offline")
    return (
      <Centered>
        <p className="text-lg">The server isn&apos;t responding.</p>
        <button
          onClick={() => window.location.reload()}
          className="cursor-pointer rounded-xl bg-mint px-5 py-2.5 font-semibold text-ink hover:bg-fog"
        >
          Try again
        </button>
      </Centered>
    );
  return <WorkspaceSkeleton />;
}

export default function ChatPage() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ChatPageContent />
    </Suspense>
  );
}
