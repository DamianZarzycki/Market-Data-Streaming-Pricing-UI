import { useCallback, useEffect, useRef, useState } from "react";
import { endpoints } from "@/services/endpoints";
import { fetchRiskDecisions, riskErrorMessage } from "@/services/riskService";
import type { RiskDecision } from "@/services/riskTypes";
import { openSharedSseStream } from "@/services/sharedSseClient";
import type { SseStatus } from "@/services/sseClient";

/** Every profile decides when a bar closes, so decisions arrive in bursts. */
const FLUSH_MS = 100;

/**
 * One list, newest first, with every decision once. A decision that is in both lists is
 * taken from `incoming`, unless only the known one has the order's price: the stream has
 * it at once, the list only when the order became a trade.
 */
export function mergeDecisions(
  known: RiskDecision[],
  incoming: RiskDecision[],
  limit: number,
): RiskDecision[] {
  const byId = new Map(known.map((item) => [item.decision_id, item]));
  for (const item of incoming) {
    const before = byId.get(item.decision_id);
    const keep = before?.order_price != null && item.order_price == null;
    if (!keep) byId.set(item.decision_id, item);
  }
  return [...byId.values()]
    .sort((a, b) => Date.parse(b.emitted_at) - Date.parse(a.emitted_at))
    .slice(0, limit);
}

/** The newest decisions, of one profile or of all: the stored ones, then the live stream. */
export function useRiskDecisions(limit: number, profileId?: string) {
  const [decisions, setDecisions] = useState<RiskDecision[]>([]);
  const [status, setStatus] = useState<SseStatus>("CONNECTING");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const readRef = useRef<() => void>(() => {});

  useEffect(() => {
    let active = true;
    let streamStatus: SseStatus = "CONNECTING";
    let arrived: RiskDecision[] = [];
    let flushTimer: number | null = null;

    const read = () => {
      void fetchRiskDecisions(limit, profileId)
        .then((items) => {
          if (!active) return;
          setDecisions((current) => mergeDecisions(current, items, limit));
          setError(null);
        })
        .catch((caught: unknown) => {
          if (active) setError(riskErrorMessage(caught));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    const flush = () => {
      const batch = arrived;
      arrived = [];
      flushTimer = null;
      setDecisions((current) => mergeDecisions(current, batch, limit));
    };

    setDecisions([]);
    setLoading(true);
    readRef.current = read;
    read();

    const dispose = openSharedSseStream<RiskDecision>(endpoints.risk.decisionStream, {
      eventName: "risk_decision",
      onStatusChange: (next) => {
        const previous = streamStatus;
        streamStatus = next;
        if (!active) return;
        setStatus(next);
        // The stream repeats nothing: only a list read after it opened has no gap.
        if (next === "CONNECTED" && previous !== "CONNECTED") read();
      },
      onMessage: (decision) => {
        if (!active || (profileId && decision.profile_id !== profileId)) return;
        arrived.push(decision);
        flushTimer ??= window.setTimeout(flush, FLUSH_MS);
      },
    });

    return () => {
      active = false;
      if (flushTimer != null) window.clearTimeout(flushTimer);
      dispose();
    };
  }, [limit, profileId]);

  const reload = useCallback(() => readRef.current(), []);

  return { decisions, status, loading, error, reload };
}
