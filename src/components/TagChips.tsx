import type { ReactNode } from "react";

interface Option {
  id: string;
  name: string;
  /** Shown before the name (e.g. a file type icon). */
  icon?: ReactNode;
}

interface Props {
  options: Option[];
  selected: string[];
  onChange: (ids: string[]) => void;
  /** Number shown after each name; options at 0 are dimmed while not selected. */
  counts?: Map<string, number>;
}

/** Multi-select as toggleable chips. Nothing selected = all. */
export function TagChips({ options, selected, onChange, counts }: Props) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => onChange([])}
        className={`chip ${selected.length === 0 ? "border-accent-500 bg-accent-500/20 text-accent-300" : "border-zinc-700 text-zinc-400 hover:border-zinc-500"}`}
      >
        All
      </button>
      {options.map((o) => {
        const on = selected.includes(o.id);
        const n = counts?.get(o.id) ?? 0;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => toggle(o.id)}
            className={`chip ${on ? "border-accent-500 bg-accent-500/20 text-accent-300" : "border-zinc-700 text-zinc-400 hover:border-zinc-500"} ${
              counts && !on && n === 0 ? "opacity-40" : ""
            }`}
          >
            {o.icon}
            {o.name}
            {counts && <span className={on ? "text-accent-300/70" : "text-zinc-500"}>{n}</span>}
          </button>
        );
      })}
    </div>
  );
}
