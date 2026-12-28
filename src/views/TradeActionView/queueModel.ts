import type { TradeActionQueue } from "@/services/tradeActionTypes";
import { formatCount } from "@/views/TradeActionView/formatters";

export type QueueIntake = "memory" | "rabbitmq";

/** TRADE_ACTION_INTAKE as GET /status reports it; older backends send none (memory). */
export function queueIntake(
  queue: TradeActionQueue | null | undefined,
): QueueIntake {
  return queue?.intake === "rabbitmq" ? "rabbitmq" : "memory";
}

export interface QueueView {
  intake: QueueIntake;
  title: string;
  subtitle: string;
  /** For the status bar: "3 / 100" in memory, "3" in RabbitMQ, "—" without a reading. */
  summary: string;
  depth: string;
  capacity: string;
  /** RabbitMQ only. */
  consumers: string | null;
  /** null: no fill bar (RabbitMQ has no capacity). */
  fillPct: number | null;
  /** null: no reading yet. */
  backpressure: boolean | null;
  /** RabbitMQ only: why there is no depth. */
  error: string | null;
}

const NO_VALUE = "—";

export function describeQueue(queue: TradeActionQueue | null): QueueView {
  const intake = queueIntake(queue);
  const depth = queue ? formatCount(queue.depth) : NO_VALUE;
  if (intake === "rabbitmq") {
    return {
      intake,
      title: "Queue · RabbitMQ",
      subtitle:
        "trade-action.actions · 202 once the broker confirms · 503 while it is down",
      summary: depth,
      depth,
      capacity: "no limit",
      consumers: formatCount(queue?.consumers),
      fillPct: null,
      backpressure: queue ? queue.backpressure : null,
      error: queue?.error ?? null,
    };
  }
  return {
    intake,
    title: "Queue / buffer status",
    subtitle: "in-memory queue.Queue · put(block=False) → 503 when full",
    summary: queue
      ? `${formatCount(queue.depth)} / ${formatCount(queue.capacity)}`
      : NO_VALUE,
    depth,
    capacity: queue ? formatCount(queue.capacity) : NO_VALUE,
    consumers: null,
    fillPct: queue ? (queue.fill_pct ?? 0) : null,
    backpressure: queue ? queue.backpressure : null,
    error: null,
  };
}

/** What the OVERLOAD 503 counter means: both intakes count their refusals there. */
export function overloadHint(intake: QueueIntake): string {
  return intake === "rabbitmq" ? "broker unavailable" : "queue full";
}

export interface ResilienceSignal {
  title: string;
  detail: string;
}

const SHARED_SIGNALS: ResilienceSignal[] = [
  {
    title: "INVALID_ARGUMENT",
    detail: "Invalid action_type or missing client_request_id",
  },
  {
    title: "Idempotency",
    detail: "Duplicate client_request_id is skipped",
  },
  {
    title: "Row lock",
    detail: "CLOSE uses SELECT … FOR UPDATE",
  },
];

export function resilienceSignals(intake: QueueIntake): ResilienceSignal[] {
  if (intake === "rabbitmq") {
    return [
      {
        title: "OK",
        detail:
          "RabbitMQ confirmed it stored the action; it is acknowledged after the trade is saved",
      },
      SHARED_SIGNALS[0],
      {
        title: "UNAVAILABLE",
        detail: "RabbitMQ did not confirm (broker down): 503, the caller sends again",
      },
      {
        title: "Retry / DLQ",
        detail:
          "A failed action is tried again after 5 s; after its last attempt it goes to trade-action.actions.dlq",
      },
      ...SHARED_SIGNALS.slice(1),
    ];
  }
  return [
    {
      title: "OK",
      detail: "Unary submit accepted the action into the worker queue",
    },
    SHARED_SIGNALS[0],
    {
      title: "UNAVAILABLE",
      detail: "Queue full — the worker queue refused the action",
    },
    ...SHARED_SIGNALS.slice(1),
  ];
}
