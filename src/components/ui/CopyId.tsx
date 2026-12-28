import { useEffect, useState, type MouseEvent } from "react";
import { cn } from "@/lib/cn";

/** lucide-style "copy" icon, or "check" right after a copy. */
function CopyIcon({ copied }: { copied: boolean }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0", copied && "text-live")}
    >
      {copied ? (
        <path d="M20 6 9 17l-5-5" />
      ) : (
        <>
          <rect width="14" height="14" x="8" y="8" rx="2" />
          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
        </>
      )}
    </svg>
  );
}

/** An id that a click copies whole. It is shown shortened, "8f3a…c21d", unless `full`. */
export function CopyId({ id, full = false }: { id: string; full?: boolean }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1_500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = (event: MouseEvent) => {
    event.stopPropagation(); // The id often sits in a row that a click selects.
    // Browsers offer the clipboard only on https and localhost.
    void navigator.clipboard?.writeText(id).then(
      () => setCopied(true),
      () => {},
    );
  };

  return (
    <button
      type="button"
      onClick={copy}
      title={copied ? "Copied" : `Copy ${id}`}
      aria-label={copied ? "Copied" : `Copy ${id}`}
      className="inline-flex min-w-0 cursor-pointer items-center gap-1 border-none bg-transparent p-0 font-mono text-[10px] text-text-muted hover:text-text"
    >
      <span className="truncate">{full ? id : `${id.slice(0, 4)}…${id.slice(-4)}`}</span>
      <CopyIcon copied={copied} />
    </button>
  );
}
