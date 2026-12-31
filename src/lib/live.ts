/** An error whose message comes from the backend and can be shown as is. */
export class LiveError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
  }
}

export type LiveEvent = { type: string } & Record<string, unknown>;

/**
 * Posts a request and reports each step while the backend works on it.
 * Resolves with the final event.
 */
export async function postLive(
  url: string,
  body: unknown,
  onEvent: (event: LiveEvent) => void,
  signal?: AbortSignal,
): Promise<LiveEvent> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new LiveError(
      data?.message ?? "The server didn't answer. Please try again.",
      response.status,
    );
  }

  const isLive = response.headers
    .get("content-type")
    ?.includes("application/x-ndjson");
  // Older backends send everything at once.
  if (!isLive || !response.body)
    return { type: "plain", data: await response.json() };

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (buffer + value).split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line) continue;
      const event = JSON.parse(line) as LiveEvent;
      if (event.type === "done") return event;
      if (event.type === "error") throw new LiveError(String(event.message));
      onEvent(event);
    }
  }
  throw new LiveError("The connection was cut off. Please try again.");
}
