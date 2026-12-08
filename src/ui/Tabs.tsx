import { useRef, type ReactNode } from "react";
import { t } from "../lib/i18n";

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

/** ARIA tabs with roving tabindex; ←/→/Home/End move and select. Used inside sheets and
 *  cards, where a long scroll becomes a few short panels. */
export function Tabs({
  idBase,
  label,
  items,
  value,
  onChange,
}: {
  idBase: string;
  label: string;
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (i: number) => {
    refs.current[i]?.focus();
    onChange(items[i].id);
  };
  return (
    <div className="ui-tabs" role="tablist" aria-label={t(label)}>
      {items.map((item, i) => (
        <button
          key={item.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={`${idBase}-tab-${item.id}`}
          aria-selected={value === item.id}
          aria-controls={`${idBase}-panel-${item.id}`}
          tabIndex={value === item.id ? 0 : -1}
          onClick={() => onChange(item.id)}
          onKeyDown={(e) => {
            const n = items.length;
            const next =
              e.key === "ArrowRight"
                ? (i + 1) % n
                : e.key === "ArrowLeft"
                  ? (i - 1 + n) % n
                  : e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? n - 1
                      : null;
            if (next !== null) {
              e.preventDefault();
              move(next);
            }
          }}
        >
          {t(item.label)}
          {item.count != null && item.count > 0 && <span className="ui-tab-count">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({
  idBase,
  id,
  active,
  children,
}: {
  idBase: string;
  id: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className="ui-tab-panel"
      role="tabpanel"
      id={`${idBase}-panel-${id}`}
      aria-labelledby={`${idBase}-tab-${id}`}
      hidden={!active}
      tabIndex={0}
    >
      {active && children}
    </div>
  );
}
