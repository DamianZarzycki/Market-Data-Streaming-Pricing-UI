import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ExecutionMode, StrategyRuntime, StrategyState } from "./data";

const stateClass: Record<StrategyState, string> = {
  LONG: "text-positive",
  FLAT: "text-text-muted",
  WAIT: "text-stale",
};

export function ModeBadge({ mode }: { mode: ExecutionMode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border px-1.5 py-px font-mono text-[10px] font-semibold tracking-[0.04em]",
        mode === "LIVE"
          ? "border-up/40 bg-up/10 text-up"
          : "border-border bg-surface-alt text-text-muted",
      )}
      title={
        mode === "LIVE"
          ? "LIVE: entry/exit send OPEN_TRADE / CLOSE_TRADE to trade-action"
          : "PAPER: entry/exit are only logged"
      }
    >
      {mode}
    </span>
  );
}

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

export function SectionTitle({
  children,
  trailing,
}: {
  children: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.03em] text-text-muted">
        {children}
      </h3>
      {trailing}
    </div>
  );
}

export function Detail({
  label,
  value,
  mono,
  valueClassName,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[11px] text-text-muted">{label}</span>
      <span
        className={cn(
          "truncate text-sm font-medium",
          mono && "font-mono text-[12px] tabular-nums",
          valueClassName,
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function KeyValueRow({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-text-muted">{label}</span>
      <span className={cn("font-mono tabular-nums", valueClassName)}>{value}</span>
    </div>
  );
}

export function ApiMap({ lines }: { lines: string[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1 rounded border border-border bg-surface-alt p-2.5 font-mono text-[11px] text-accent">
      {lines.map((line) => (
        <li key={line} className="truncate">
          {line}
        </li>
      ))}
    </ul>
  );
}
