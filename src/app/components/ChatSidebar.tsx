"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Plus, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";
import type { Analysis, Project } from "@/hooks/useRepoChat";
import type { User } from "@/lib/session";
import { cn } from "@/lib/utils";

interface ChatSidebarProps {
  user: User;
  projects: Project[];
  isLoading: boolean;
  activeId?: string;
  /** Projects with an answer on its way. */
  busyIds: string[];
  analysis: Analysis | null;
  onNew: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
}

export function ChatSidebar({
  user,
  projects,
  isLoading,
  activeId,
  busyIds,
  analysis,
  onNew,
  onOpen,
  onDelete,
}: ChatSidebarProps) {
  const router = useRouter();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const logout = async () => {
    try {
      await api.post("/api/user/logout");
      router.replace("/");
    } catch {
      toast.error("Couldn't sign you out. Please try again.");
    }
  };

  return (
    <aside className="flex h-full w-72 flex-col border-r border-line bg-surface">
      <Link href="/" className="flex h-16 shrink-0 items-center gap-2.5 px-5">
        <Image src="/Octo-Icon.svg" alt="" width={28} height={28} />
        <span className="font-display font-bold tracking-tight">
          RepoExplainer
        </span>
      </Link>

      <div className="px-3">
        <button
          onClick={onNew}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-raised text-sm font-medium transition-colors hover:border-mint/50"
        >
          <Plus size={16} /> New repository
        </button>
      </div>

      <nav
        aria-label="Your repositories"
        className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-3"
      >
        {analysis && (
          <button
            onClick={onNew}
            className={cn(
              "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left",
              activeId ? "hover:bg-raised/60" : "bg-raised",
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">
                {
                  analysis.url
                    .replace(/[?#].*$/, "")
                    .split("/")
                    .slice(-1)[0]
                }
              </span>
              <span className="block text-xs text-dim">
                {analysis.error ? "Couldn't explain it" : "Explaining"}
              </span>
            </span>
            {analysis.error ? (
              <TriangleAlert size={15} className="shrink-0 text-coral" />
            ) : (
              <Loader2 size={15} className="shrink-0 animate-spin text-mint" />
            )}
          </button>
        )}
        {isLoading ? (
          [1, 2, 3].map((i) => <div key={i} className="skeleton h-14" />)
        ) : projects.length === 0 && !analysis ? (
          <p className="px-2 py-3 text-sm leading-relaxed text-dim">
            The repositories you explain will be listed here.
          </p>
        ) : (
          projects.map((project) => (
            <div
              key={project._id}
              onMouseLeave={() => setConfirmingId(null)}
              className={cn(
                "group flex items-center rounded-xl transition-colors",
                project._id === activeId ? "bg-raised" : "hover:bg-raised/60",
              )}
            >
              <button
                onClick={() => onOpen(project._id)}
                aria-current={project._id === activeId}
                className="min-w-0 flex-1 cursor-pointer px-3 py-2.5 text-left"
              >
                <span
                  className={cn(
                    "block truncate text-sm font-medium",
                    project._id === activeId && "text-mint",
                  )}
                >
                  {project.repoName}
                </span>
                <span className="block truncate text-xs text-dim">
                  {project.owner}
                </span>
              </button>
              {busyIds.includes(project._id) && (
                <Loader2
                  size={15}
                  aria-label="Answering"
                  className="mr-2 shrink-0 animate-spin text-mint"
                />
              )}
              {confirmingId === project._id ? (
                <button
                  onClick={() => {
                    setConfirmingId(null);
                    void onDelete(project._id);
                  }}
                  className="mr-2 cursor-pointer rounded-lg bg-coral px-2.5 py-1 text-xs font-semibold text-ink"
                >
                  Delete
                </button>
              ) : (
                <button
                  onClick={() => setConfirmingId(project._id)}
                  aria-label={`Delete ${project.repoName}`}
                  className="mr-2 cursor-pointer rounded-lg p-2 text-dim transition-opacity hover:text-coral focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))
        )}
      </nav>

      <div className="flex items-center gap-3 border-t border-line p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-mint/15 text-sm font-semibold text-mint">
          {user.userName.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.userName}</p>
          <p className="truncate text-xs text-dim">{user.email}</p>
        </div>
        <button
          onClick={logout}
          aria-label="Sign out"
          title="Sign out"
          className="cursor-pointer rounded-lg p-2 text-dim transition-colors hover:bg-raised hover:text-fog"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
