import { cn } from "@/lib/cn";
import type { TradeActionQueue } from "@/services/tradeActionTypes";
import { describeQueue } from "@/views/TradeActionView/queueModel";

interface TradeActionQueueBarProps {
  queue: TradeActionQueue | null;
}

export function TradeActionQueueBar({ queue }: TradeActionQueueBarProps) {
  const view = describeQueue(queue);
  const fill = view.fillPct ?? 0;
  const backpressure = Boolean(view.backpressure);
  const fillTone =
    fill >= 70 ? "bg-error" : fill >= 40 ? "bg-stale" : "bg-live";

  return (
    <section
      className="shrink-0 border-b border-border px-4 py-3"
      aria-label="Queue buffer status"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{view.title}</h2>
        <p className="text-sm text-text-muted">{view.subtitle}</p>
      </div>

      <div className="rounded border border-border bg-surface-alt px-3 py-2.5">
        <div
          className={cn(
            "flex flex-wrap gap-6 text-sm",
            view.intake === "memory" && "mb-2",
          )}
        >
          <span className="font-mono tabular-nums">
            Depth{"  "}
            {view.depth}
          </span>
          {view.consumers != null ? (
            <span
              className={cn(
                "font-mono tabular-nums",
                queue?.consumers === 0 ? "text-stale" : "text-text-muted",
              )}
            >
              Consumers{"  "}
              {view.consumers}
            </span>
          ) : null}
          <span className="font-mono tabular-nums text-text-muted">
            Capacity{"  "}
            {view.capacity}
          </span>
          {view.intake === "memory" ? (
            <span
              className={cn(
                "font-mono tabular-nums",
                fill >= 70 ? "text-error" : "text-live",
              )}
            >
              Fill{"  "}
              {view.fillPct == null ? "—" : `${fill}%`}
            </span>
          ) : null}
          <span
            className={cn(
              "font-medium",
              backpressure ? "text-error" : "text-live",
            )}
          >
            Backpressure{"  "}
            {view.backpressure == null ? "—" : backpressure ? "ON" : "OFF"}
          </span>
        </div>

        {view.error ? (
          <p className="mt-2 text-sm text-error">
            Depth unavailable: {view.error}
          </p>
        ) : null}

        {view.intake === "memory" ? (
          <div
            className="h-2 overflow-hidden rounded bg-border"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={fill}
            aria-label="Queue fill percentage"
          >
            <div
              className={cn(
                "h-full rounded transition-[width] duration-300",
                fillTone,
              )}
              style={{ width: `${Math.min(100, Math.max(0, fill))}%` }}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
