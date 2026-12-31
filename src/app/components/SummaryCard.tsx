import type { RepoSummary } from "@/hooks/useRepoChat";
import { cn } from "@/lib/utils";
import { ArchitectureDiagram } from "./ArchitectureDiagram";

const LEVELS = ["low", "medium", "high"];

export function SummaryCard({ data }: { data: RepoSummary }) {
  const level = LEVELS.indexOf(data.complexity?.toLowerCase() ?? "");
  const parts = data.architecture?.parts ?? [];

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="p-6 md:p-8">
        <h2 className="font-display text-3xl font-bold tracking-tight break-words md:text-4xl">
          {data.projectName}
        </h2>
        <p className="mt-4 text-lg leading-relaxed">{data.summary}</p>
        <ul className="mt-6 flex flex-wrap gap-2">
          {data.techStack?.map((tech) => (
            <li
              key={tech}
              className="rounded-lg bg-mint/12 px-3 py-1 text-sm font-medium text-mint"
            >
              {tech}
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-line p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div>
            <h3 className="text-sm text-dim">Architecture</h3>
            <p className="mt-1 text-lg font-semibold">
              {data.architecture?.style}
            </p>
          </div>
          {level >= 0 && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-dim">Complexity</span>
              <span className="flex gap-1" aria-hidden>
                {LEVELS.map((name, i) => (
                  <span
                    key={name}
                    className={cn(
                      "h-1.5 w-6 rounded-full",
                      i <= level ? "bg-mint" : "bg-line",
                    )}
                  />
                ))}
              </span>
              <span className="font-medium">{data.complexity}</span>
            </div>
          )}
        </div>
        <p className="mt-3 leading-relaxed text-dim">
          {data.architecture?.explanation}
        </p>
        {parts.length > 1 && (
          <div className="mt-6">
            <ArchitectureDiagram parts={parts} />
          </div>
        )}
      </div>

      {Boolean(data.keyFeatures?.length) && (
        <div className="border-t border-line p-6 md:p-8">
          <h3 className="text-sm text-dim">Key features</h3>
          <ul className="mt-3 grid list-disc gap-x-10 gap-y-2 pl-4 leading-relaxed marker:text-mint md:grid-cols-2">
            {data.keyFeatures?.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
