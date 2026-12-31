/** Lifecycle status of a risk profile in risk-service. */
export type RiskProfileStatus = "ACTIVE" | "PAUSED" | "KILLED" | "DELETED";

/** One risk profile (the fields the UI reads). */
export interface RiskProfile {
  profile_id: string;
  strategy_id: string;
  symbol: string;
  market_data_provider: string;
  currency: string;
  lot: number;
  execution_mode: "PAPER" | "LIVE";
  status: RiskProfileStatus;
  /** Set while KILLED: when the kill switch turned on, and why. */
  killed_at: string | null;
  killed_reason: string | null;
  /** Set while PAUSED: its open trades did not match its orders. It buys nothing. */
  paused_at: string | null;
  paused_reason: string | null;
  capital: string;
  params: RiskParams;
  created_at: string;
}

/** `risk_profiles.params`, as GET /profiles returns them. */
export interface RiskParams {
  target_vol: number;
  vol_window: number;
  cap: number;
  max_fraction: number;
  stop: number;
  trailing: boolean;
  soft: number;
  soft_scale: number;
  hard: number;
  band: number;
  cost: number;
  /** Exchange time zone for DAILY_LOSS. Not edited in the UI. */
  timezone: string;
}

/**
 * NO_SIGNAL: holds a position without signals, so no stop-loss and no kill switch.
 * STALE_DATA: the last quote is too old, or there is none. STOP_ACTIVE: the stop-loss
 * fired. With the last two nothing is bought.
 */
export type RiskWarning = "NO_SIGNAL" | "STALE_DATA" | "STOP_ACTIVE";

/** Follows the strategy's signal, not the shares: IN_POSITION also while nothing is bought. */
export type RiskStopStatus = "FLAT" | "IN_POSITION" | "STOPPED";

/** What the live engine holds for a profile now. Equities are multiples of its capital. */
export interface RiskProfileState {
  /** Start of the last bar in the state. Null before the first one. */
  last_bar: string | null;
  paper_equity: number;
  peak_equity: number;
  drawdown: number;
  /** What the drawdown leaves of a position: 1, `soft_scale`, or 0. */
  scale: number;
  fraction: number;
  target_quantity: number;
  /** Shares the orders of a LIVE profile add up to. Null for PAPER, which sends none. */
  held_quantity: number | null;
  stop: RiskStopStatus;
  stop_reference: number | null;
  /** Annualized. Null until `volatility_returns` reaches `params.vol_window`. */
  volatility: number | null;
  volatility_returns: number;
  warnings: RiskWarning[];
}

/** One profile of GET /profiles. Other requests return a profile without `state`. */
export interface RiskProfileWithState extends RiskProfile {
  state: RiskProfileState;
}

/** Body of PUT /profiles/{id}: only the keys sent change. Nothing else can change there. */
export interface RiskProfileUpdateRequest {
  params: Partial<Omit<RiskParams, "timezone">>;
}

/** Body of POST /profiles. Symbol, provider and currency come from the strategy. */
export interface RiskProfileCreateRequest {
  strategy_id: string;
  book_id: string;
  capital: string;
  lot: number;
  execution_mode: "PAPER" | "LIVE";
  params: Omit<RiskParams, "timezone">;
}

export interface RiskProfileListResponse {
  profiles: RiskProfile[];
}

/** One bar of GET /profiles/{id}/equity. */
export interface RiskEquityPoint {
  bar_time: string;
  paper_equity: number;
  drawdown: number;
}

export type RiskDecisionResult = "WAIT" | "APPROVE" | "SCALE" | "REJECT";
export type RiskOrderAction = "OPEN" | "INCREASE" | "REDUCE" | "CLOSE" | "HOLD";

/** One stored decision, from GET /decisions or its stream. Decimals are strings. */
export interface RiskDecision {
  decision_id: string;
  profile_id: string;
  strategy_id: string;
  symbol: string;
  signal_id: string;
  bar_time: string;
  /** Close of the bar. The share count comes from it. */
  price: string;
  signal_state: "WAIT" | "FLAT" | "LONG";
  decision: RiskDecisionResult;
  action: RiskOrderAction;
  reasons: string[];
  /** Share of the capital from the volatility target. Null while it is not known. */
  size: number | null;
  scale: number;
  fraction: number;
  target_quantity: number;
  /** Change of the target. The order, when one is sent, is this many shares. */
  order_quantity: number;
  target_notional: string;
  notional: string;
  paper_equity: number;
  drawdown: number;
  /** From receiving the signal to emitting the decision, with the wait for the bar. */
  latency_us: number;
  /** Time spent computing. Null in old decisions: their `latency_us` is that time. */
  decision_us: number | null;
  signal_received_at: string;
  emitted_at: string;
  /** `client_request_id` of the order. Null: none was sent. */
  trade_client_request_id: string | null;
  /** Null for a CLOSE, and in the list until the order became a trade. */
  order_price: string | null;
}

export interface RiskLimit {
  value: number;
  /** Null: the value comes from the service's settings, not from its table. */
  updated_by: string | null;
  updated_at: string | null;
}

/** GET /limits: the service-wide limits the engine applies. */
export interface RiskLimits {
  /** Multiple of all capital together, like `gross_exposure_used`. */
  gross_exposure: RiskLimit;
  daily_loss: RiskLimit;
  stale_after_seconds: RiskLimit;
  /** Null without a profile. */
  gross_exposure_used: number | null;
}

/** GET /metrics (the fields the UI reads). Every counter starts at zero at `started_at`. */
export interface RiskMetrics {
  started_at: string;
  decisions: Record<RiskDecisionResult, number>;
  decisions_rejected_by_reason: Record<string, number>;
  decision_latency_us: { count: number; p50: number | null; p95: number | null; p99: number | null };
}

export type RiskStreamConnection = "CONNECTED" | "DISCONNECTED" | "RECONNECTING";

/** GET /health (the fields the UI reads). */
export interface RiskHealth {
  status: "UP" | "DOWN";
  /** One line per failed check. */
  reasons: string[];
  signal_stream_connection: RiskStreamConnection;
  signal_stream_reconnects: number;
  price_stream_connection: RiskStreamConnection;
  price_stream_reconnects: number;
  persistence_queue_depth: number;
}

/** Body of POST /profiles/{id}/kill-switch/reset. Both are written to AuditLogs. */
export interface KillSwitchResetRequest {
  reset_by: string;
  justification: string;
}

/** Body of POST /profiles/{id}/resume, the same fields. Both are written to AuditLogs. */
export type ResumeProfileRequest = KillSwitchResetRequest;

/** `stored` false (HTTP 202): in effect, stored once risk-service's database is back. */
export interface KillSwitchResetResult {
  profile: RiskProfile;
  stored: boolean;
}
