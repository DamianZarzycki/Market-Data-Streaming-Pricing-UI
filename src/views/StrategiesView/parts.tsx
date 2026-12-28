import { cn } from "@/lib/cn";
import type { StrategyRuntime, StrategyState } from "./data";

const stateClass: Record<StrategyState, string> = {
  LONG: "text-positive",
  FLAT: "text-text-muted",
  WAIT: "text-stale",
};

export function StateText({
  state,
  className,
}: {
  state: StrategyState;
  className?: string;
}) {
  return (
    <span className={cn("font-mono font-semibold", stateClass[state], className)}>
      {state}
    </span>
  );
}

export function WarmupBar({
  processed,
  total,
  className,
}: {
  processed: number;
  total: number;
  className?: string;
}) {
  const ratio = total > 0 ? Math.min(1, processed / total) : 1;
  const done = ratio >= 1;
  return (
    <div
      className={cn("h-1.5 overflow-hidden rounded-full bg-border", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.min(processed, total)}
    >
      <div
        className={cn("h-full rounded-full", done ? "bg-live" : "bg-stale")}
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  );
}

export function StateCell({ runtime }: { runtime: StrategyRuntime }) {
  if (runtime.state !== "WAIT") return <StateText state={runtime.state} />;
  const processed = Math.min(runtime.bars_processed, runtime.warmup_bars);
  return (
    <div className="flex min-w-[6.5rem] flex-col gap-1">
      <div className="flex items-baseline gap-1.5">
        <StateText state="WAIT" />
        <span className="font-mono text-[11px] tabular-nums text-text-muted">
          {processed}/{runtime.warmup_bars}
        </span>
      </div>
      <WarmupBar processed={processed} total={runtime.warmup_bars} />
    </div>
  );
}
