import type {
  MonitoringAlert,
  MonitoringQueueReading,
  NormalizedMonitoringStatus,
} from "@/services/monitoringTypes";
import type { ProbeStatus } from "@/views/MonitoringView/deriveMonitoring";
import { formatCount } from "@/views/MonitoringView/formatters";

/**
 * Trade-action's queues in RabbitMQ, as monitoring-service reports them
 * (backend/docs/rabbitmq-migration-plan.md, step 3). The warnings come from
 * the backend; this view only shows them.
 */
export const TRADE_ACTION_QUEUES = [
  {
    name: "trade-action.actions",
    label: "Actions",
    role: "Accepted (202), waiting for trade-action-service",
  },
  {
    name: "trade-action.actions.retry",
    label: "Retry",
    role: "Failed, tried again after 5 s",
  },
  {
    name: "trade-action.actions.dlq",
    label: "Dead letters",
    role: "Given up on; inspect in the management UI",
  },
] as const;

const QUEUE_NAMES: ReadonlySet<string> = new Set(
  TRADE_ACTION_QUEUES.map((queue) => queue.name),
);

export type QueueTone = "ok" | "warn" | "muted";

export interface QueueRow {
  name: string;
  label: string;
  role: string;
  /** null: no reading at all (monitoring-service reported none, or the API is DOWN). */
  declared: boolean | null;
  messages: number | null;
  ready: number | null;
  unacknowledged: number | null;
  consumers: number | null;
  growing: boolean;
  /** warn: the backend raised an alert about this queue. */
  tone: QueueTone;
  /** One line under the count. */
  detail: string;
}

export interface BrokerQueuesModel {
  /** false: monitoring-service sent no `rabbitmq` section. */
  reported: boolean;
  status: ProbeStatus;
  vhost: string | null;
  lastChecked: string | null;
  responseTimeMs: number | null;
  error: string | null;
  rows: QueueRow[];
  /** The backend's alerts about these queues. */
  alerts: MonitoringAlert[];
}

function normalizeStatus(raw: string | undefined): ProbeStatus {
  const value = (raw ?? "").toUpperCase();
  if (value === "UP") return "UP";
  if (value === "DOWN") return "DOWN";
  return "UNKNOWN";
}

function count(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

const ACTIONS_QUEUE = TRADE_ACTION_QUEUES[0].name;

function rowDetail(
  queue: (typeof TRADE_ACTION_QUEUES)[number],
  row: Pick<QueueRow, "declared" | "ready" | "unacknowledged" | "consumers">,
): string {
  if (row.declared === false) {
    return "Not declared: trade-action-service creates it when it connects with TRADE_ACTION_INTAKE=rabbitmq";
  }
  if (queue.name !== ACTIONS_QUEUE || row.declared == null) return queue.role;
  const consumers = row.consumers === 1 ? "consumer" : "consumers";
  return `${formatCount(row.ready)} ready · ${formatCount(row.unacknowledged)} in progress · ${formatCount(row.consumers)} ${consumers}`;
}

function buildRow(
  queue: (typeof TRADE_ACTION_QUEUES)[number],
  reading: MonitoringQueueReading | undefined,
  warned: ReadonlySet<string>,
): QueueRow {
  const declared = reading ? reading.declared : null;
  const counts = {
    declared,
    ready: count(reading?.messages_ready),
    unacknowledged: count(reading?.messages_unacknowledged),
    consumers: count(reading?.consumers),
  };
  return {
    name: queue.name,
    label: queue.label,
    role: queue.role,
    messages: count(reading?.messages),
    ...counts,
    growing: reading?.growing === true,
    tone: declared !== true ? "muted" : warned.has(queue.name) ? "warn" : "ok",
    detail: rowDetail(queue, counts),
  };
}

export function deriveBrokerQueues(
  status: NormalizedMonitoringStatus | null,
): BrokerQueuesModel {
  const broker = status?.rabbitmq ?? null;
  const alerts = (status?.alerts ?? []).filter(
    (alert) => alert.source != null && QUEUE_NAMES.has(alert.source),
  );
  const warned = new Set(alerts.map((alert) => alert.source ?? ""));
  const queues = broker?.queues ?? {};
  return {
    reported: broker != null,
    status: broker ? normalizeStatus(broker.status) : "UNKNOWN",
    vhost: broker?.vhost ?? null,
    lastChecked: broker?.last_checked ?? null,
    responseTimeMs: count(broker?.response_time_ms),
    error: broker?.error ?? null,
    rows: TRADE_ACTION_QUEUES.map((queue) =>
      buildRow(queue, queues[queue.name], warned),
    ),
    alerts,
  };
}
