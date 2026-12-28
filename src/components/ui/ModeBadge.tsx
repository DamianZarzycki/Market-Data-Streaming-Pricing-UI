import { cn } from "@/lib/cn";

/** PAPER or LIVE: whether a strategy's orders reach trade-action. */
export function ModeBadge({ mode }: { mode: "PAPER" | "LIVE" }) {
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
