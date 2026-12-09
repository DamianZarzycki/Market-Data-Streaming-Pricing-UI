/** GET /health from strategy-service. */
export interface StrategyHealth {
  service: string;
  status: string;
  market_data_connection: string;
  accepted: number;
  rejected_quotes: number;
  persistence_queue_depth: number;
  persistence_enqueued: number;
  persistence_persisted: number;
  persistence_dropped: number;
  persistence_errors: number;
  execution_queue_depth: number;
  execution_enqueued: number;
  execution_dropped: number;
  execution_errors: number;
}

/** Client-measured probe, shaped like a monitoring service entry. */
export interface StrategyHealthProbe {
  status: string;
  last_checked: string;
  response_time_ms: number;
  error?: string;
  last_event?: string;
  summary?: string;
}

export interface StrategyBar {
  bucket_start: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface StrategyBarsResponse {
  bars: StrategyBar[];
}

export type StrategyPositionState = "WAIT" | "FLAT" | "LONG";

export interface StrategySignal {
  signal_id: string;
  strategy_id: string;
  strategy_type: string;
  provider: string | null;
  symbol: string;
  interval: string;
  bar_index: number;
  timestamp: string;
  reason?: string | null;
  previous_state: StrategyPositionState;
  state: StrategyPositionState;
  state_changed: boolean;
  price: number;
  indicators: Record<string, number>;
  metadata: Record<string, unknown>;
}

export interface StrategySignalsResponse {
  signals: StrategySignal[];
}

export interface PercentileSummary {
  count: number;
  p50_ms: number | null;
  p95_ms: number | null;
  p99_ms: number | null;
  max_ms: number | null;
}

export interface StrategyCreatePayload {
  type: string;
  symbol: string;
  asset_class: string;
  market_data_provider: string;
  currency: string;
  params: Record<string, number>;
  bar_interval_seconds: number;
  book_id: string | null;
  quantity: string | null;
  execution_mode: "PAPER" | "LIVE";
}

export interface StrategyConfigDto {
  strategy_id: string;
  type: string;
  symbol: string;
  asset_class: string;
  market_data_provider: string;
  currency: string;
  params: Record<string, number>;
  bar_interval_seconds: number;
  book_id: string | null;
  quantity: string | number | null;
  execution_mode: "PAPER" | "LIVE";
  status: "ACTIVE" | "PAUSED" | "DELETED";
}

export interface StrategyStateDto {
  strategy_id: string;
  type: string;
  status: "ACTIVE" | "PAUSED" | "DELETED";
  state: StrategyPositionState;
  reason: string | null;
  bars_processed: number;
  warmup_bars: number;
  warmup_remaining: number;
  indicators: Record<string, number>;
}

export interface StrategyMetrics {
  strategy_id: string;
  window: number;
  signals_published: number;
  strategy_update: PercentileSummary;
  quote_to_signal: PercentileSummary;
}
