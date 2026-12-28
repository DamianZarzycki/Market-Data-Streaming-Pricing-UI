/** Per-service probe result from monitoring-service (current + future fields). */
export interface MonitoringServiceHealth {
  status?: string;
  last_checked?: string;
  response_time_ms?: number;
  error?: string;
  /** Future enrichment */
  errors_5m?: number;
  last_event?: string;
  last_event_at?: string;
  message?: string;
  summary?: string;
  latency_p50_ms?: number;
  latency_p99_ms?: number;
  ticks_per_min?: number;
  throughput_per_min?: number;
  alerts?: MonitoringAlert[];
}

export interface MonitoringAlert {
  severity?: string;
  level?: string;
  /** What the alert is about, e.g. a RabbitMQ queue name. */
  source?: string;
  message?: string;
  time?: string;
  created_at?: string;
}

/**
 * One RabbitMQ queue as monitoring-service reads it from the management API.
 * `declared` false: the broker has no such queue yet. A count is null until the
 * broker's next statistics round (every ~5 s).
 */
export interface MonitoringQueueReading {
  declared: boolean;
  messages?: number | null;
  messages_ready?: number | null;
  messages_unacknowledged?: number | null;
  consumers?: number | null;
  /** trade-action.actions only: more messages than 30 s ago and never fewer since. */
  growing?: boolean | null;
}

/**
 * monitoring-service's reading of trade-action's queues in RabbitMQ.
 * Absent when monitoring-service has no RABBITMQ_MANAGEMENT_URL, or the reading expired.
 */
export interface MonitoringBrokerReading {
  /** DOWN, with `error`, when the management API did not answer. */
  status?: string;
  last_checked?: string;
  response_time_ms?: number;
  error?: string;
  vhost?: string;
  queues?: Record<string, MonitoringQueueReading>;
}

/** Future environment rollup (not returned by BE today). */
export interface MonitoringEnvironment {
  status?: string;
  message?: string;
  services_up?: number;
  services_total?: number;
  data_window?: string;
  errors_5m?: number;
  errors_by_service?: Record<string, number>;
  last_market_tick?: string;
  last_market_tick_symbol?: string;
  last_market_tick_detail?: string;
  last_valuation?: string;
  last_valuation_detail?: string;
}

/** Future KPI rollup (not returned by BE today). */
export interface MonitoringKpis {
  realized_pnl?: number;
  unrealized_pnl?: number;
  active_trades?: number;
  books?: number;
  errors_5m?: number;
  errors_detail?: string;
  last_market_tick?: string;
  last_market_tick_detail?: string;
  last_valuation?: string;
  last_valuation_detail?: string;
}

/**
 * Current BE: flat map of service-name → health.
 * Future: optional wrapper with environment / kpis / alerts.
 */
export type MonitoringStatusResponse =
  | Record<string, MonitoringServiceHealth>
  | {
      services?: Record<string, MonitoringServiceHealth>;
      environment?: MonitoringEnvironment;
      kpis?: MonitoringKpis;
      alerts?: MonitoringAlert[];
      rabbitmq?: MonitoringBrokerReading;
    };

export interface NormalizedMonitoringStatus {
  services: Record<string, MonitoringServiceHealth>;
  environment: MonitoringEnvironment | null;
  kpis: MonitoringKpis | null;
  alerts: MonitoringAlert[];
  /** Trade-action's RabbitMQ queues; null when monitoring-service did not report them. */
  rabbitmq: MonitoringBrokerReading | null;
  /** Client-measured round-trip for GET /status (ms). */
  probeLatencyMs: number | null;
  fetchedAt: string;
}
