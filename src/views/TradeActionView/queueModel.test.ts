import { describe, expect, it } from "vitest";
import type { TradeActionQueue } from "@/services/tradeActionTypes";
import {
  describeQueue,
  overloadHint,
  queueIntake,
  resilienceSignals,
} from "@/views/TradeActionView/queueModel";

const MEMORY: TradeActionQueue = {
  intake: "memory",
  depth: 3,
  capacity: 100,
  fill_pct: 3,
  backpressure: false,
  consumers: null,
  error: null,
};

const RABBITMQ: TradeActionQueue = {
  intake: "rabbitmq",
  depth: 12,
  capacity: null,
  fill_pct: null,
  backpressure: false,
  consumers: 1,
  error: null,
};

describe("queueIntake", () => {
  it("reads TRADE_ACTION_INTAKE from the queue", () => {
    expect(queueIntake(RABBITMQ)).toBe("rabbitmq");
    expect(queueIntake(MEMORY)).toBe("memory");
  });

  it("takes a queue without intake (older backend) or no queue for memory", () => {
    const { intake: _, ...legacy } = MEMORY;
    expect(queueIntake(legacy)).toBe("memory");
    expect(queueIntake(null)).toBe("memory");
  });
});

describe("describeQueue", () => {
  it("shows the in-memory queue with its capacity and fill", () => {
    const view = describeQueue(MEMORY);

    expect(view).toMatchObject({
      intake: "memory",
      summary: "3 / 100",
      depth: "3",
      capacity: "100",
      consumers: null,
      fillPct: 3,
      backpressure: false,
      error: null,
    });
    expect(view.subtitle).toContain("in-memory");
  });

  it("shows the RabbitMQ queue without capacity or fill", () => {
    const view = describeQueue(RABBITMQ);

    expect(view).toMatchObject({
      intake: "rabbitmq",
      summary: "12",
      depth: "12",
      capacity: "no limit",
      consumers: "1",
      fillPct: null,
      backpressure: false,
      error: null,
    });
    expect(view.subtitle).toContain("trade-action.actions");
  });

  it("says why RabbitMQ gave no depth", () => {
    const view = describeQueue({
      ...RABBITMQ,
      depth: null,
      consumers: null,
      error: "not connected to RabbitMQ",
    });

    expect(view.summary).toBe("—");
    expect(view.consumers).toBe("—");
    expect(view.error).toBe("not connected to RabbitMQ");
  });

  it("shows dashes before the first reading", () => {
    const view = describeQueue(null);

    expect(view).toMatchObject({
      intake: "memory",
      summary: "—",
      depth: "—",
      capacity: "—",
      fillPct: null,
      backpressure: null,
    });
  });
});

describe("intake copy", () => {
  it("names what a 503 means", () => {
    expect(overloadHint("memory")).toBe("queue full");
    expect(overloadHint("rabbitmq")).toBe("broker unavailable");
  });

  it("describes the RabbitMQ intake's retry and dead letters", () => {
    const titles = (intake: "memory" | "rabbitmq") =>
      resilienceSignals(intake).map((signal) => signal.title);

    expect(titles("memory")).toEqual([
      "OK",
      "INVALID_ARGUMENT",
      "UNAVAILABLE",
      "Idempotency",
      "Row lock",
    ]);
    expect(titles("rabbitmq")).toEqual([
      "OK",
      "INVALID_ARGUMENT",
      "UNAVAILABLE",
      "Retry / DLQ",
      "Idempotency",
      "Row lock",
    ]);
  });
});
