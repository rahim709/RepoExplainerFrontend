import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import api, { errorMessage, isUnauthorized } from "@/lib/axios";
import { postLive, type LiveEvent } from "@/lib/live";

export interface ArchitecturePart {
  name: string;
  role: string;
  /** Names of the parts it calls or depends on. */
  uses: string[];
}

export interface RepoSummary {
  projectName: string;
  summary: string;
  techStack?: string[];
  keyFeatures?: string[];
  architecture?: {
    style?: string;
    explanation?: string;
    /** Missing in summaries made before the diagram existed. */
    parts?: ArchitecturePart[];
  };
  complexity?: string;
  questions?: string[];
}

export interface ChatMessage {
  role: "user" | "model";
  content: string;
  uiComponent?: string;
  uiData?: RepoSummary;
  filesUsed?: string[];
}

export interface Project {
  _id: string;
  repoName: string;
  owner: string;
  updatedAt: string;
  chatHistory: ChatMessage[];
}

export interface Analysis {
  url: string;
  step: "finding" | "reading" | "writing";
  fileCount?: number;
  reading?: string[];
  /** The first AI model was busy, another one is being tried. */
  isBusy?: boolean;
  /** Set when it failed. */
  error?: string;
}

export interface PendingAnswer {
  question: string;
  answer: ChatMessage;
  /** Files being opened, before we know which could be read. */
  reading?: string[];
  isBusy?: boolean;
}

export interface FailedQuestion {
  question: string;
  error: string;
}

const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

const without = <T>(record: Record<string, T>, key: string) => {
  const { [key]: _removed, ...rest } = record;
  return rest;
};

export function useRepoChat() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  // By project, so that you can open another one while waiting.
  const [pending, setPending] = useState<Record<string, PendingAnswer>>({});
  const [failed, setFailed] = useState<Record<string, FailedQuestion>>({});
  const analysisRequest = useRef<AbortController | null>(null);
  const answerRequests = useRef(new Map<string, AbortController>());
  const [files, setFiles] = useState<Record<string, string[]>>({});
  const requestedFiles = useRef(new Set<string>());

  /** Returns the message to show, or null when the user must sign in again. */
  const explain = useCallback(
    (error: unknown, fallback: string) => {
      if (!isUnauthorized(error)) return errorMessage(error, fallback);
      toast.error("Your session has expired. Please sign in again.");
      router.replace("/auth/login");
      return null;
    },
    [router],
  );

  const fail = useCallback(
    (error: unknown, fallback: string) => {
      const message = explain(error, fallback);
      if (message) toast.error(message);
    },
    [explain],
  );

  useEffect(() => {
    api
      .get<{ projects: Project[] }>("/api/user/allprojects")
      .then(({ data }) =>
        setProjects((current) => {
          // Keep anything analyzed while the list was loading.
          const known = new Set(current.map((p) => p._id));
          return [
            ...current,
            ...(data.projects ?? []).filter((p) => !known.has(p._id)),
          ];
        }),
      )
      .catch((error) => fail(error, "Couldn't load your repositories."))
      .finally(() => setIsLoadingProjects(false));
  }, [fail]);

  // The file list is optional: without it the chat still works.
  useEffect(() => {
    if (!currentId || requestedFiles.current.has(currentId)) return;
    requestedFiles.current.add(currentId);
    api
      .get<{ files: string[] }>(`/api/repo/${currentId}/files`)
      .then(({ data }) =>
        setFiles((current) => ({ ...current, [currentId]: data.files ?? [] })),
      )
      .catch(() => setFiles((current) => ({ ...current, [currentId]: [] })));
  }, [currentId]);

  const analyzeRepo = useCallback(
    async (input: string) => {
      const url = input.trim();
      analysisRequest.current?.abort();
      const request = new AbortController();
      analysisRequest.current = request;

      const update = (change: Partial<Analysis>) => {
        if (analysisRequest.current !== request) return;
        setAnalysis((current) => ({
          ...(current ?? { url, step: "finding" }),
          ...change,
        }));
      };
      setCurrentId(null);
      setAnalysis({ url, step: "finding" });

      try {
        const result = await postLive(
          "/api/repo",
          { url },
          (event) => {
            if (event.type === "tree")
              update({
                step: "reading",
                fileCount: event.count as number,
                reading: event.reading as string[],
              });
            else if (event.type === "writing") update({ step: "writing" });
            else if (event.type === "switch") update({ isBusy: true });
          },
          request.signal,
        );
        const project = (result.project ?? result.data) as Project;
        setProjects((current) => [
          project,
          ...current.filter((p) => p._id !== project._id),
        ]);
        setAnalysis(null);
        // Don't pull the user away if they opened another repo meanwhile.
        setCurrentId((current) => current ?? project._id);
      } catch (error) {
        if (isAbort(error)) return;
        const message = explain(error, "Couldn't analyze this repository.");
        if (message) update({ error: message });
      }
    },
    [explain],
  );

  const cancelAnalysis = () => {
    analysisRequest.current?.abort();
    analysisRequest.current = null;
    setAnalysis(null);
  };

  const sendMessage = async (id: string, question: string) => {
    if (answerRequests.current.has(id)) return;
    const request = new AbortController();
    answerRequests.current.set(id, request);
    setFailed((current) => without(current, id));

    let state: PendingAnswer = {
      question,
      answer: { role: "model", content: "" },
    };
    const update = (change: Partial<PendingAnswer>) => {
      state = { ...state, ...change };
      setPending((current) => ({ ...current, [id]: state }));
    };
    const updateAnswer = (change: Partial<ChatMessage>) =>
      update({ answer: { ...state.answer, ...change } });
    update({});

    const keep = () =>
      setProjects((current) =>
        current.map((p) =>
          p._id === id
            ? {
                ...p,
                chatHistory: [
                  ...p.chatHistory,
                  { role: "user", content: question },
                  state.answer,
                ],
              }
            : p,
        ),
      );

    const onEvent = (event: LiveEvent) => {
      if (event.type === "reading")
        update({ reading: event.files as string[] });
      else if (event.type === "files")
        updateAnswer({ filesUsed: event.files as string[] });
      else if (event.type === "switch") update({ isBusy: true });
      else if (event.type === "text")
        updateAnswer({ content: state.answer.content + event.text });
    };

    try {
      const result = await postLive(
        `/api/user/chat?projectId=${id}`,
        { message: question },
        onEvent,
        request.signal,
      );
      if (result.type === "plain") {
        const data = result.data as { response: string; filesUsed?: string[] };
        updateAnswer({ content: data.response, filesUsed: data.filesUsed });
      }
      keep();
    } catch (error) {
      if (isAbort(error)) {
        // Stopped by the user: keep what is already written.
        if (state.answer.content) keep();
        else
          setFailed((current) => ({
            ...current,
            [id]: { question, error: "You stopped this question." },
          }));
      } else {
        const message = explain(error, "Couldn't get an answer.");
        if (message)
          setFailed((current) => ({
            ...current,
            [id]: { question, error: message },
          }));
      }
    } finally {
      answerRequests.current.delete(id);
      setPending((current) => without(current, id));
    }
  };

  const stopAnswer = (id: string) => answerRequests.current.get(id)?.abort();

  const dismissFailed = (id: string) =>
    setFailed((current) => without(current, id));

  const deleteProject = async (id: string) => {
    stopAnswer(id);
    try {
      await api.delete(`/api/user/chat?projectId=${id}`);
      setProjects((current) => current.filter((p) => p._id !== id));
      setCurrentId((current) => (current === id ? null : current));
      toast.success("Repository removed");
    } catch (error) {
      fail(error, "Couldn't remove this repository.");
    }
  };

  const project = projects.find((p) => p._id === currentId) ?? null;

  return {
    projects,
    isLoadingProjects,
    project,
    files: currentId ? files[currentId] : undefined,
    pending: currentId ? pending[currentId] : undefined,
    failed: currentId ? failed[currentId] : undefined,
    busyIds: Object.keys(pending),
    analysis,
    analyzeRepo,
    cancelAnalysis,
    sendMessage,
    stopAnswer,
    dismissFailed,
    deleteProject,
    openProject: setCurrentId,
  };
}
