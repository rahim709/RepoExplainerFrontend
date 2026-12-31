import type { Project } from "@/hooks/useRepoChat";

const list = (items: string[] = []) => items.map((i) => `- ${i}`).join("\n");

export const chatToMarkdown = ({ owner, repoName, chatHistory }: Project) => {
  const url = `https://github.com/${owner}/${repoName}`;
  const parts = [`# ${owner}/${repoName}`, url];

  for (const { role, content, uiData, filesUsed } of chatHistory) {
    if (role === "user") parts.push(`## ${content.replace(/\s+/g, " ")}`);
    else if (uiData)
      parts.push(
        uiData.summary,
        `**Tech stack:** ${uiData.techStack?.join(", ") ?? ""}`,
        `**Architecture:** ${uiData.architecture?.style ?? ""}. ${uiData.architecture?.explanation ?? ""}`,
        list(
          uiData.architecture?.parts?.map(
            ({ name, role, uses }) =>
              `**${name}:** ${role}${uses.length ? ` (uses ${uses.join(", ")})` : ""}`,
          ),
        ),
        `**Key features:**\n\n${list(uiData.keyFeatures)}`,
      );
    else {
      parts.push(content);
      if (filesUsed?.length)
        parts.push(`Files read:\n\n${list(filesUsed.map((f) => `\`${f}\``))}`);
    }
  }
  return `${parts.filter(Boolean).join("\n\n")}\n`;
};

export const downloadChat = (project: Project) => {
  const href = URL.createObjectURL(
    new Blob([chatToMarkdown(project)], { type: "text/markdown" }),
  );
  const link = document.createElement("a");
  link.href = href;
  link.download = `${project.repoName}-explained.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
};
