import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface ModalFrameProps {
  title: string;
  subtitle: string;
  /** The dialog's max width, e.g. `max-w-[500px]`. */
  widthClass: string;
  children: ReactNode;
  footer: ReactNode;
  onClose: () => void;
}

/**
 * A dialog over the dimmed page. ✕ and a click outside call `onClose`. On a low window
 * the content scrolls, so the footer's buttons are always there.
 */
export function ModalFrame({
  title,
  subtitle,
  widthClass,
  children,
  footer,
  onClose,
}: ModalFrameProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(13,15,20,0.72)] p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "flex max-h-full w-full flex-col overflow-hidden rounded-[10px] border border-border bg-surface",
          widthClass,
        )}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">{title}</h2>
            <p className="text-sm text-text-muted">{subtitle}</p>
          </div>
          <button
            type="button"
            className="cursor-pointer border-none bg-transparent text-base text-text-muted hover:text-text"
            aria-label="Close"
            onClick={onClose}
          >
            ✕
          </button>
        </header>
        <div className="h-px shrink-0 bg-border" />
        <div className="scrollbar-none flex min-h-0 flex-col gap-3.5 overflow-y-auto px-5 py-4">
          {children}
        </div>
        <div className="flex shrink-0 items-center gap-2.5 border-t border-border bg-surface-alt px-5 py-3.5">
          {footer}
        </div>
      </div>
    </div>
  );
}
