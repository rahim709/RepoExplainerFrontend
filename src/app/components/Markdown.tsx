"use client";

import * as React from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import hljs from "highlight.js/lib/common";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy to the clipboard.");
    }
  };

  return (
    <button
      onClick={copy}
      className="flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-dim transition-colors hover:text-fog"
    >
      {copied ? <Check size={13} className="text-mint" /> : <Copy size={13} />}
      {copied ? "Copied" : label}
    </button>
  );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const html = React.useMemo(
    () =>
      hljs.getLanguage(language)
        ? hljs.highlight(code, { language }).value // escapes the source
        : null,
    [code, language],
  );

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line py-1 pr-2 pl-4 font-mono text-xs text-dim">
        {language || "text"}
        <CopyButton text={code} label="Copy" />
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">
        {html === null ? (
          <code>{code}</code>
        ) : (
          <code dangerouslySetInnerHTML={{ __html: html }} />
        )}
      </pre>
    </div>
  );
}

const components: Components = {
  h1: ({ children }) => (
    <h2 className="mt-8 mb-3 text-xl font-semibold first:mt-0">{children}</h2>
  ),
  h2: ({ children }) => (
    <h2 className="mt-8 mb-3 text-xl font-semibold first:mt-0">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-6 mb-2 text-lg font-semibold first:mt-0">{children}</h3>
  ),
  p: ({ children }) => <p className="my-3 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => (
    <ul className="my-3 list-disc space-y-1.5 pl-5 marker:text-dim">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-3 list-decimal space-y-1.5 pl-5 marker:text-dim">
      {children}
    </ol>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-2 border-line pl-4 text-dim">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-6 border-line" />,
  table: ({ children }) => (
    <div className="my-5 overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-line bg-surface px-4 py-2.5 text-left font-semibold">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-line/60 px-4 py-2.5 align-top">
      {children}
    </td>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-mint underline underline-offset-2"
    >
      {children}
    </a>
  ),
  code: ({ children }) => (
    <code className="rounded-md bg-raised px-1.5 py-0.5 font-mono text-[0.86em] break-words">
      {children}
    </code>
  ),
  // Fenced blocks: read the inner <code> and render it with highlighting.
  pre: ({ children }) => {
    const props = React.isValidElement<{
      className?: string;
      children?: React.ReactNode;
    }>(children)
      ? children.props
      : {};
    return (
      <CodeBlock
        code={String(props.children ?? "").replace(/\n$/, "")}
        language={/language-([\w+#-]+)/.exec(props.className ?? "")?.[1] ?? ""}
      />
    );
  },
};

export const Markdown = React.memo(function Markdown({
  children,
}: {
  children: string;
}) {
  return (
    <div className="leading-7 break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
});
