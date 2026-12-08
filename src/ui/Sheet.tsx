import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { t } from "../lib/i18n";
import { Icon } from "./Icon";

/** Modal sheet on the native <dialog>: focus is trapped and restored, Esc closes, the
 *  page behind is inert. Bottom sheet below 760px, side panel above. The entrance
 *  animation (200 ms) runs only under prefers-reduced-motion: no-preference (CSS). */
export function Sheet({
  open,
  onClose,
  title,
  eyebrow,
  size = "full",
  children,
  actions,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  /** "full": tall content sheet (asset detail); "compact": short note (ⓘ caveats). */
  size?: "full" | "compact";
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`sheet sheet-${size}${className ? ` ${className}` : ""}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="sheet-body">
        <span className="sheet-grabber" aria-hidden="true" />
        <header className="sheet-head">
          <div>
            {eyebrow && <p className="sheet-eyebrow">{eyebrow}</p>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <div className="sheet-actions">
            {actions}
            <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={onClose} aria-label={t("Close")}>
              <Icon name="close" size={18} />
            </button>
          </div>
        </header>
        {open && <div className="sheet-content">{children}</div>}
      </div>
    </dialog>
  );
}

/** ⓘ: the screen's caveat, one tap away instead of always on screen. */
export function InfoButton({ title, children, label }: { title: string; children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="info-button"
        onClick={() => setOpen(true)}
        aria-label={t(label ?? title)}
        aria-haspopup="dialog"
      >
        <Icon name="info" size={18} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t(title)} size="compact">
        {children}
      </Sheet>
    </>
  );
}
