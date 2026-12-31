import type { ArchitecturePart } from "@/hooks/useRepoChat";

const BOX_HEIGHT = 88;
const GAP = 44;
/** Room kept in a row for a line that passes through it. */
const LANE = 0.3;

interface Slot {
  part?: ArchitecturePart;
  /** Slots in the row above with a line to this one. */
  from: Slot[];
  weight: number;
  /** Centre and width, in percent of the diagram. */
  x: number;
  width: number;
}

/** Puts every part below the parts that use it, one row per level. */
function layOut(parts: ArchitecturePart[]): Slot[][] {
  const byName = new Map(parts.map((part) => [part.name, part]));
  const links: [ArchitecturePart, ArchitecturePart][] = [];
  const level = new Map<ArchitecturePart, number>();
  const open = new Set<ArchitecturePart>();
  const order: ArchitecturePart[] = [];

  // Depth first. A link back to a part still being visited would make a circle.
  const visit = (part: ArchitecturePart) => {
    if (level.has(part)) return;
    level.set(part, 0);
    open.add(part);
    for (const name of part.uses) {
      const target = byName.get(name);
      if (!target || open.has(target)) continue;
      links.push([part, target]);
      visit(target);
    }
    open.delete(part);
    order.unshift(part);
  };
  parts.forEach(visit);

  for (const part of order)
    for (const [from, to] of links)
      if (from === part)
        level.set(to, Math.max(level.get(to)!, level.get(part)! + 1));

  const rows: Slot[][] = Array.from(
    { length: Math.max(...level.values()) + 1 },
    () => [],
  );
  const slots = new Map<ArchitecturePart, Slot>();
  const addSlot = (row: number, part?: ArchitecturePart) => {
    const slot = { part, from: [], weight: part ? 1 : LANE, x: 0, width: 0 };
    rows[row].push(slot);
    return slot;
  };
  for (const part of parts) slots.set(part, addSlot(level.get(part)!, part));

  // A link that skips rows gets its own lane, so it never runs behind a box.
  for (const [from, to] of links) {
    let previous: Slot = slots.get(from)!;
    for (let row = level.get(from)! + 1; row < level.get(to)!; row++) {
      const lane: Slot = addSlot(row);
      lane.from.push(previous);
      previous = lane;
    }
    slots.get(to)!.from.push(previous);
  }

  for (const row of rows) {
    // Below the parts that use them, which keeps crossing lines rare.
    const pull = ({ from }: Slot) =>
      from.length ? from.reduce((sum, s) => sum + s.x, 0) / from.length : 50;
    row.sort((a, b) => pull(a) - pull(b));
    const total = row.reduce((sum, slot) => sum + slot.weight, 0);
    let left = 0;
    for (const slot of row) {
      slot.width = (slot.weight / total) * 100;
      slot.x = left + slot.width / 2;
      left += slot.width;
    }
  }
  return rows;
}

export function ArchitectureDiagram({ parts }: { parts: ArchitecturePart[] }) {
  const rows = layOut(parts);
  const height = rows.length * (BOX_HEIGHT + GAP) - GAP;
  const top = (row: number) => row * (BOX_HEIGHT + GAP);

  return (
    <>
      {/* Phones are too narrow for the drawing, so they get a list. */}
      <ul className="space-y-2 md:hidden">
        {parts.map((part) => (
          <li
            key={part.name}
            className="rounded-xl border border-line bg-raised px-4 py-3"
          >
            <p className="font-medium">{part.name}</p>
            <p className="text-sm text-dim">{part.role}</p>
            {part.uses.length > 0 && (
              <p className="mt-1 text-sm text-mint">
                Uses {part.uses.join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>

      <div
        role="img"
        aria-label={`Architecture diagram. ${parts
          .map((part) =>
            part.uses.length
              ? `${part.name} uses ${part.uses.join(", ")}.`
              : `${part.name}.`,
          )
          .join(" ")}`}
        className="relative hidden md:block"
        style={{ height }}
      >
        <svg
          aria-hidden
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full fill-none stroke-mint/50"
        >
          {rows.flatMap((row, r) =>
            row.flatMap((slot, s) => [
              ...slot.from.map((from, f) => {
                const start = top(r) - GAP;
                const middle = start + GAP / 2;
                return (
                  <path
                    key={`${r}-${s}-${f}`}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={1.5}
                    d={`M${from.x} ${start}C${from.x} ${middle} ${slot.x} ${middle} ${slot.x} ${top(r)}`}
                  />
                );
              }),
              !slot.part && (
                <path
                  key={`${r}-${s}-lane`}
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={1.5}
                  d={`M${slot.x} ${top(r)}V${top(r) + BOX_HEIGHT}`}
                />
              ),
            ]),
          )}
        </svg>

        {rows.flatMap((row, r) =>
          row.map(
            ({ part, from, x, width }) =>
              part && (
                <div
                  key={part.name}
                  className="absolute flex -translate-x-1/2 justify-center px-1.5"
                  style={{
                    left: `${x}%`,
                    width: `${width}%`,
                    top: top(r),
                    height: BOX_HEIGHT,
                  }}
                >
                  {from.length > 0 && (
                    <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 border-x-[5px] border-t-[6px] border-x-transparent border-t-mint" />
                  )}
                  <div
                    title={`${part.name}: ${part.role}`}
                    className="flex w-full max-w-56 flex-col justify-center rounded-xl border border-line bg-raised px-3 text-center"
                  >
                    <p className="line-clamp-2 text-sm leading-tight font-semibold break-words">
                      {part.name}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-snug text-dim">
                      {part.role}
                    </p>
                  </div>
                </div>
              ),
          ),
        )}
      </div>
    </>
  );
}
