import type { ReactNode } from "react";
import { t } from "../lib/i18n";

export interface FilterOption {
  id: string;
  label: string;
  count?: number;
  icon?: ReactNode;
}

/** A row of toggle chips that filters a list. `single` makes it behave like a segmented
 *  choice (exactly one selected); otherwise any combination, none = everything. */
export function FilterChips({
  label,
  options,
  selected,
  onChange,
  single = false,
  clearLabel,
}: {
  label: string;
  options: FilterOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  single?: boolean;
  /** Multi-select only: a leading "All" chip that clears the filter. */
  clearLabel?: string;
}) {
  const toggle = (id: string) => {
    if (single) onChange([id]);
    else onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };
  return (
    <div className="filter-chips" role="group" aria-label={t(label)}>
      {clearLabel && !single && (
        <button type="button" className="filter-chip" aria-pressed={selected.length === 0} onClick={() => onChange([])}>
          {t(clearLabel)}
        </button>
      )}
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className="filter-chip"
          aria-pressed={selected.includes(o.id)}
          onClick={() => toggle(o.id)}
          disabled={o.count === 0 && !selected.includes(o.id)}
        >
          {o.icon}
          <span>{t(o.label)}</span>
          {o.count != null && <span className="filter-count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
