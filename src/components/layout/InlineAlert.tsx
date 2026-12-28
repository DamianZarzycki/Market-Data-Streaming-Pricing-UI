import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

interface InlineAlertProps {
  message: string;
  /** "stale" for a warning, when the service itself works. */
  tone?: "error" | "stale";
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
}

export function InlineAlert({
  message,
  tone = "error",
  onRetry,
  retryLabel = "Retry",
  action,
}: InlineAlertProps) {
  return (
    <div
      className={cn(
        "shrink-0 border-b border-border bg-surface-alt px-4 py-3 text-base",
        tone === "stale" ? "bg-stale/10 text-stale" : "text-error",
      )}
      role="alert"
    >
      {message}
      {onRetry ? (
        <Button variant="secondary" className="ml-3" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
      {action}
    </div>
  );
}
