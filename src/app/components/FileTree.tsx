"use client";

import { useMemo, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FileIcon } from "./FileIcon";

interface Folder {
  folders: Map<string, Folder>;
  files: { name: string; path: string }[];
}

const newFolder = (): Folder => ({ folders: new Map(), files: [] });

const buildTree = (paths: string[]) => {
  const root = newFolder();
  for (const path of paths) {
    const parts = path.split("/");
    const name = parts.pop()!;
    let folder = root;
    for (const part of parts) {
      if (!folder.folders.has(part)) folder.folders.set(part, newFolder());
      folder = folder.folders.get(part)!;
    }
    folder.files.push({ name, path });
  }
  return root;
};

const parentsOf = (path: string) => {
  const parts = path.split("/").slice(0, -1);
  return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
};

const MAX_RESULTS = 200;

interface FileTreeProps {
  files: string[] | undefined;
  /** Files read for the latest answer. */
  active: string[];
  onPick: (path: string) => void;
  onClose: () => void;
}

export function FileTree({ files, active, onPick, onClose }: FileTreeProps) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState("");
  const tree = useMemo(() => buildTree(files ?? []), [files]);
  const activeKey = active.join("\n");

  // Reveal the files the AI has just read.
  const [revealedKey, setRevealedKey] = useState("");
  if (activeKey !== revealedKey) {
    setRevealedKey(activeKey);
    setOpen(new Set([...open, ...active.flatMap(parentsOf)]));
  }

  const toggle = (path: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(path)) next.add(path);
      return next;
    });

  const renderFile = (path: string, label: string, depth: number) => (
    <button
      key={path}
      onClick={() => onPick(path)}
      title={`Ask about ${path}`}
      style={{ paddingLeft: 12 + depth * 14 }}
      className={cn(
        "flex h-7 w-full cursor-pointer items-center gap-2 rounded-md pr-2 text-left transition-colors",
        active.includes(path)
          ? "bg-mint/12 text-mint"
          : "text-dim hover:bg-raised hover:text-fog",
      )}
    >
      <FileIcon path={path} />
      <span className="truncate">{label}</span>
    </button>
  );

  const renderFolder = (folder: Folder, prefix: string, depth: number) => (
    <>
      {[...folder.folders]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, child]) => {
          const path = prefix + name;
          const isOpen = open.has(path);
          return (
            <div key={path}>
              <button
                onClick={() => toggle(path)}
                aria-expanded={isOpen}
                style={{ paddingLeft: 12 + depth * 14 }}
                className="flex h-7 w-full cursor-pointer items-center gap-2 rounded-md pr-2 text-left hover:bg-raised"
              >
                <ChevronRight
                  size={13}
                  className={cn(
                    "shrink-0 text-dim transition-transform",
                    isOpen && "rotate-90",
                  )}
                />
                <span className="truncate">{name}</span>
              </button>
              {isOpen && renderFolder(child, `${path}/`, depth + 1)}
            </div>
          );
        })}
      {folder.files
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((file) => renderFile(file.path, file.name, depth))}
    </>
  );

  const matches = filter
    ? (files ?? []).filter((path) =>
        path.toLowerCase().includes(filter.toLowerCase()),
      )
    : [];

  return (
    <aside className="flex h-full w-80 max-w-[85vw] flex-col border-l border-line bg-surface">
      <div className="flex h-16 shrink-0 items-center justify-between pr-3 pl-5">
        <h2 className="text-sm font-semibold">
          Files
          {files && files.length > 0 && (
            <span className="ml-2 font-normal text-dim">
              {files.length.toLocaleString()}
            </span>
          )}
        </h2>
        <button
          onClick={onClose}
          aria-label="Close files"
          className="cursor-pointer rounded-lg p-2 text-dim hover:bg-raised hover:text-fog"
        >
          <X size={16} />
        </button>
      </div>

      <div className="px-3 pb-3">
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Find a file"
          placeholder="Find a file"
          className="h-9 w-full rounded-lg border border-line bg-ink px-3 text-sm outline-none placeholder:text-dim/70 focus:border-mint/60"
        />
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4 font-mono text-[13px]">
        {!files ? (
          <div className="space-y-3 px-3 pt-1">
            {[60, 45, 75, 55, 65].map((width) => (
              <div
                key={width}
                className="skeleton h-4"
                style={{ width: `${width}%` }}
              />
            ))}
          </div>
        ) : files.length === 0 ? (
          <p className="px-3 font-sans text-sm text-dim">
            The file list isn&apos;t available for this repository.
          </p>
        ) : filter ? (
          matches.length === 0 ? (
            <p className="px-3 font-sans text-sm text-dim">No matching file.</p>
          ) : (
            matches
              .slice(0, MAX_RESULTS)
              .map((path) => renderFile(path, path, 0))
          )
        ) : (
          renderFolder(tree, "", 0)
        )}
      </div>
    </aside>
  );
}
