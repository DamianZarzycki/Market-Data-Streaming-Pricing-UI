import { useEffect, useRef, useState } from "react";
import { endpoints } from "@/services/endpoints";
import { openSharedSseStream } from "@/services/sharedSseClient";
import { fetchRecentSignals } from "@/services/strategyService";
import type { StrategySignal } from "@/services/strategyTypes";
import type { SseStatus } from "@/services/sseClient";

export const LATEST_SIGNALS_LIMIT = 50;

/**
 * Newest-first merge. `primary` wins when a signal_id appears in both lists,
 * so a live frame that arrived during a snapshot fetch stays at the top.
 */
export function mergeSignals(
  primary: StrategySignal[],
  extra: StrategySignal[],
  limit = LATEST_SIGNALS_LIMIT,
): StrategySignal[] {
  const seen = new Set<string>();
  const merged: StrategySignal[] = [];
  for (const item of [...primary, ...extra]) {
    if (seen.has(item.signal_id)) continue;
    seen.add(item.signal_id);
    merged.push(item);
    if (merged.length >= limit) break;
  }
  return merged;
}

export function useLatestSignals(limit = LATEST_SIGNALS_LIMIT): {
  signals: StrategySignal[];
  status: SseStatus;
} {
  const [signals, setSignals] = useState<StrategySignal[]>([]);
  const [status, setStatus] = useState<SseStatus>("CONNECTING");
  const limitRef = useRef(limit);
  limitRef.current = limit;

  useEffect(() => {
    let active = true;
    let streamStatus: SseStatus = "CONNECTING";

    const refresh = () => {
      void fetchRecentSignals(limitRef.current)
        .then((items) => {
          if (!active) return;
          setSignals((current) => mergeSignals(current, items, limitRef.current));
        })
        .catch(() => {});
    };

    refresh();

    const dispose = openSharedSseStream<StrategySignal>(endpoints.strategy.signalStream, {
      eventName: "signal_update",
      onStatusChange: (next) => {
        const previous = streamStatus;
        streamStatus = next;
        if (!active) return;
        setStatus(next);
        if (next === "CONNECTED" && previous === "RECONNECTING") {
          refresh();
        }
      },
      onMessage: (event) => {
        if (!active) return;
        setSignals((current) => mergeSignals([event], current, limitRef.current));
      },
    });

    return () => {
      active = false;
      dispose();
    };
  }, []);

  return { signals, status };
}
