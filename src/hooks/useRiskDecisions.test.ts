import { describe, expect, it } from "vitest";
import type { RiskDecision } from "@/services/riskTypes";
import { mergeDecisions } from "./useRiskDecisions";

function decision(id: string, second: number, order_price: string | null = null): RiskDecision {
  const emitted_at = `2026-12-28T14:32:${String(second).padStart(2, "0")}Z`;
  return { decision_id: id, emitted_at, order_price } as RiskDecision;
}

const ids = (items: RiskDecision[]) => items.map((item) => item.decision_id);

describe("mergeDecisions", () => {
  it("puts a decision that was missed during a reconnect in its place", () => {
    const known = [decision("c", 3), decision("a", 1)];
    expect(ids(mergeDecisions(known, [decision("b", 2)], 10))).toEqual(["c", "b", "a"]);
  });

  it("has a decision of both the list and the stream once", () => {
    const merged = mergeDecisions([decision("a", 1)], [decision("a", 1), decision("b", 2)], 10);
    expect(ids(merged)).toEqual(["b", "a"]);
  });

  it("keeps the newest when there are more than the limit", () => {
    const incoming = [decision("a", 1), decision("c", 3), decision("b", 2)];
    expect(ids(mergeDecisions([], incoming, 2))).toEqual(["c", "b"]);
  });

  it("keeps the order's price, which the list has only once the order is a trade", () => {
    const streamed = decision("a", 1, "189.06");
    const listed = decision("a", 1);
    expect(mergeDecisions([streamed], [listed], 10)[0].order_price).toBe("189.06");
    expect(mergeDecisions([listed], [streamed], 10)[0].order_price).toBe("189.06");
  });
});
