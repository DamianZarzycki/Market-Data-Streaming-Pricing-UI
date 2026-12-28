import type { StrategySignal } from "@/services/strategyTypes";
import type { SseStatus } from "@/services/sseClient";
import { StatusPill, type StatusTone } from "@/components/ui/StatusPill";
import { cn } from "@/lib/cn";
import { clock, price } from "@/lib/format";
import type { Strategy } from "./data";
import { StateText } from "./parts";

export function signalStreamPill(status: SseStatus): { tone: StatusTone; label: string } {
  switch (status) {
    case "CONNECTED":
      return { tone: "live", label: "Signals LIVE" };
    case "RECONNECTING":
      return { tone: "stale", label: "Signals RECONNECTING" };
    case "ERROR":
      return { tone: "error", label: "Signals ERROR" };
    default:
      return { tone: "stale", label: "Signals CONNECTING" };
  }
}

export function RecentSignalsPanel({
  signals,
  strategies,
  status,
  onSelect,
}: {
  signals: StrategySignal[];
  strategies: Strategy[];
  status: SseStatus;
  onSelect: (strategyId: string) => void;
}) {
  const known = new Set(strategies.map((item) => item.strategy_id));
  const streamPill = signalStreamPill(status);

  return (
    <section
      aria-label="Recent signals"
      className="flex h-64 shrink-0 flex-col overflow-hidden rounded border border-border bg-surface"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-2">
        <h2 className="text-sm font-semibold">Recent signals</h2>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-text-muted">GET /signals/stream</span>
          <StatusPill tone={streamPill.tone} title="GET /signals/stream">
            {streamPill.label}
          </StatusPill>
        </div>
      </div>
      {signals.length === 0 ? (
        <p className="m-0 px-3 pb-3 text-sm text-text-muted">No signals yet.</p>
      ) : (
        <ul className="scrollbar-none m-0 min-h-0 flex-1 list-none overflow-auto p-0">
          {signals.map((item) => {
            const selectable = known.has(item.strategy_id);
            return (
              <li key={item.signal_id} className="border-t border-border first:border-t-0">
                <button
                  type="button"
                  disabled={!selectable}
                  onClick={() => onSelect(item.strategy_id)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3 py-1.5 text-left",
                    item.state_changed && "bg-surface-alt",
                    selectable
                      ? "cursor-pointer hover:bg-accent/10"
                      : "cursor-default",
                  )}
                >
                  <span className="w-16 shrink-0 font-mono text-[11px] tabular-nums text-text-muted">
                    {clock(item.timestamp)}
                  </span>
                  <span className="w-36 shrink-0 truncate text-sm font-semibold">
                    {item.strategy_type}
                  </span>
                  <span className="w-16 shrink-0 font-mono text-sm">{item.symbol}</span>
                  <span className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
                    {item.state_changed ? (
                      <>
                        <StateText state={item.previous_state} />
                        <span className="text-text-muted">→</span>
                        <StateText state={item.state} />
                      </>
                    ) : (
                      <StateText state={item.state} className="font-normal" />
                    )}
                  </span>
                  <span className="shrink-0 font-mono text-sm tabular-nums">
                    {price(item.price)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
