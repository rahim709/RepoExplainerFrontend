import { FileCode2, FileCog, FileImage, FileText } from "lucide-react";

const DOCS = /\.(md|mdx|txt|rst|pdf)$|^(license|notice|authors)$/i;
const IMAGES = /\.(png|jpe?g|gif|svg|webp|ico)$/i;
const SETTINGS =
  /^\.|\.(json|ya?ml|toml|ini|cfg|conf|lock|env)$|\.config\.\w+$|^(dockerfile|makefile)$/i;

export function FileIcon({ path }: { path: string }) {
  const name = path.split("/").pop()!;
  const props = { size: 13, className: "shrink-0" };
  if (DOCS.test(name)) return <FileText {...props} />;
  if (IMAGES.test(name)) return <FileImage {...props} />;
  if (SETTINGS.test(name)) return <FileCog {...props} />;
  return <FileCode2 {...props} />;
}
