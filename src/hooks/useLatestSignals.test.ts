import { describe, expect, it } from "vitest";
import { mergeSignals } from "./useLatestSignals";
import type { StrategySignal } from "@/services/strategyTypes";

function signal(id: string, timestamp: string): StrategySignal {
  return {
    signal_id: id,
    strategy_id: "strategy-1",
    strategy_type: "sma_cross",
    provider: "finnhub",
    symbol: "AAPL",
    interval: "60s",
    bar_index: 1,
    timestamp,
    previous_state: "FLAT",
    state: "LONG",
    state_changed: true,
    price: 100,
    indicators: {},
    metadata: {},
  };
}

describe("mergeSignals", () => {
  it("keeps the live frame ahead of a snapshot that repeats its id", () => {
    const live = signal("live", "2026-12-02T12:00:02Z");
    const older = signal("older", "2026-12-02T12:00:01Z");
    const merged = mergeSignals([live], [live, older]);
    expect(merged.map((item) => item.signal_id)).toEqual(["live", "older"]);
  });

  it("caps the list at the requested length", () => {
    const primary = [signal("a", "2026-12-02T12:00:03Z")];
    const extra = [
      signal("b", "2026-12-02T12:00:02Z"),
      signal("c", "2026-12-02T12:00:01Z"),
    ];
    expect(mergeSignals(primary, extra, 2).map((item) => item.signal_id)).toEqual([
      "a",
      "b",
    ]);
  });
});
