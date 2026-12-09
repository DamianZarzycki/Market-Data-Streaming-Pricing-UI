export type StrategyType =
  | "bollinger_reversion"
  | "donchian_breakout"
  | "ema_cross"
  | "rsi_reversion"
  | "sma_cross";
export type ExecutionMode = "PAPER" | "LIVE";
export type StrategyStatus = "ACTIVE" | "PAUSED";
export type StrategyState = "WAIT" | "FLAT" | "LONG";

/** GET /strategies item (StrategyResponse). */
export interface Strategy {
  strategy_id: string;
  type: StrategyType;
  symbol: string;
  asset_class: string;
  market_data_provider: string;
  currency: string;
  params: Record<string, number>;
  bar_interval_seconds: number;
  book_id: string | null;
  quantity: string | null;
  execution_mode: ExecutionMode;
  status: StrategyStatus;
}

/** GET /strategies/{id}/state (StrategyStateResponse). */
export interface StrategyRuntime {
  strategy_id: string;
  type: StrategyType;
  status: StrategyStatus;
  state: StrategyState;
  reason: string | null;
  bars_processed: number;
  warmup_bars: number;
  warmup_remaining: number;
  indicators: Record<string, number>;
}

/** SignalUpdateEvent from GET /signals, /signals/latest and /signals/stream. */
export interface SignalEvent {
  signal_id: string;
  strategy_id: string;
  strategy_type: StrategyType;
  symbol: string;
  interval: string;
  provider: string | null;
  timestamp: string;
  bar_index: number;
  previous_state: StrategyState;
  state: StrategyState;
  state_changed: boolean;
  price: number;
  indicators: Record<string, number>;
}

export interface ReplayStep {
  bar_index: number;
  previous_state: StrategyState;
  state: StrategyState;
  state_changed: boolean;
  price: number;
  indicators: Record<string, number>;
  reason: string | null;
}

export interface CatalogParam {
  name: string;
  default: number;
  constraint: string;
}

export interface CatalogEntry {
  type: StrategyType;
  description: string;
  parameters: CatalogParam[];
  warmup: string;
}

const EQUITY_CORE_BOOK_ID = "b7e1c2d3-4f5a-4b6c-8d7e-9f0a1b2c3d4e";

export const BOOK_NAMES: Record<string, string> = {
  [EQUITY_CORE_BOOK_ID]: "Equity Core",
};

export const STRATEGIES: Strategy[] = [
  {
    strategy_id: "3f2a9c1e-7b4d-4e8a-9c21-5d6e7f8a9b01",
    type: "sma_cross",
    symbol: "AAPL",
    asset_class: "EQUITY",
    market_data_provider: "finnhub",
    currency: "USD",
    params: { fast_window: 10, slow_window: 30 },
    bar_interval_seconds: 60,
    book_id: EQUITY_CORE_BOOK_ID,
    quantity: "100",
    execution_mode: "LIVE",
    status: "ACTIVE",
  },
  {
    strategy_id: "8b1d4e7a-2c3f-4a5b-8d9e-0f1a2b3c4d02",
    type: "ema_cross",
    symbol: "MSFT",
    asset_class: "EQUITY",
    market_data_provider: "finnhub",
    currency: "USD",
    params: { fast_span: 12, slow_span: 26 },
    bar_interval_seconds: 60,
    book_id: null,
    quantity: null,
    execution_mode: "PAPER",
    status: "ACTIVE",
  },
  {
    strategy_id: "c4e5f6a7-b8c9-4d0e-9f1a-2b3c4d5e6f03",
    type: "rsi_reversion",
    symbol: "EURUSD",
    asset_class: "FX",
    market_data_provider: "twelve_data",
    currency: "USD",
    params: { period: 14, oversold: 30, overbought: 70 },
    bar_interval_seconds: 300,
    book_id: null,
    quantity: null,
    execution_mode: "PAPER",
    status: "ACTIVE",
  },
  {
    strategy_id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c04",
    type: "donchian_breakout",
    symbol: "TSLA",
    asset_class: "EQUITY",
    market_data_provider: "finnhub",
    currency: "USD",
    params: { window: 20 },
    bar_interval_seconds: 60,
    book_id: EQUITY_CORE_BOOK_ID,
    quantity: "50",
    execution_mode: "LIVE",
    status: "ACTIVE",
  },
  {
    strategy_id: "9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c05",
    type: "bollinger_reversion",
    symbol: "NVDA",
    asset_class: "EQUITY",
    market_data_provider: "finnhub",
    currency: "USD",
    params: { window: 20, k: 2 },
    bar_interval_seconds: 60,
    book_id: null,
    quantity: null,
    execution_mode: "PAPER",
    status: "PAUSED",
  },
  {
    strategy_id: "6f5e4d3c-2b1a-4f9e-8d7c-6b5a4f3e2d06",
    type: "sma_cross",
    symbol: "GBPUSD",
    asset_class: "FX",
    market_data_provider: "twelve_data",
    currency: "USD",
    params: { fast_window: 5, slow_window: 20 },
    bar_interval_seconds: 60,
    book_id: null,
    quantity: null,
    execution_mode: "PAPER",
    status: "ACTIVE",
  },
  {
    strategy_id: "2d3e4f5a-6b7c-4d8e-9f0a-1b2c3d4e5f07",
    type: "rsi_reversion",
    symbol: "AMZN",
    asset_class: "EQUITY",
    market_data_provider: "alpha_vantage",
    currency: "USD",
    params: { period: 14, oversold: 25, overbought: 75 },
    bar_interval_seconds: 60,
    book_id: EQUITY_CORE_BOOK_ID,
    quantity: "25",
    execution_mode: "LIVE",
    status: "PAUSED",
  },
];

export const LIVE_LONG_ID = STRATEGIES[0].strategy_id;
export const WARMING_UP_ID = STRATEGIES[2].strategy_id;

function runtime(
  strategy: Strategy,
  state: StrategyState,
  reason: string,
  barsProcessed: number,
  warmupBars: number,
  indicators: Record<string, number>,
): StrategyRuntime {
  return {
    strategy_id: strategy.strategy_id,
    type: strategy.type,
    status: strategy.status,
    state,
    reason,
    bars_processed: barsProcessed,
    warmup_bars: warmupBars,
    warmup_remaining: Math.max(0, warmupBars - barsProcessed),
    indicators,
  };
}

const [aapl, msft, eurusd, tsla, nvda, gbpusd, amzn] = STRATEGIES;

export const RUNTIME: Record<string, StrategyRuntime> = {
  [aapl.strategy_id]: runtime(aapl, "LONG", "hold", 412, 30, {
    fast: 188.71,
    slow: 187.64,
  }),
  [msft.strategy_id]: runtime(msft, "FLAT", "hold", 412, 26, {
    fast: 421.18,
    slow: 422.05,
  }),
  [eurusd.strategy_id]: runtime(eurusd, "WAIT", "warming_up", 9, 15, {}),
  [tsla.strategy_id]: runtime(tsla, "FLAT", "hold", 412, 21, {
    channel_upper: 251.8,
    channel_lower: 243.1,
  }),
  [nvda.strategy_id]: runtime(nvda, "FLAT", "hold", 188, 20, {
    mid: 141.22,
    std: 1.84,
  }),
  [gbpusd.strategy_id]: runtime(gbpusd, "LONG", "entry", 96, 20, {
    fast: 1.2718,
    slow: 1.2701,
  }),
  [amzn.strategy_id]: runtime(amzn, "FLAT", "hold", 233, 15, { rsi: 48.6 }),
};

function signal(
  strategy: Strategy,
  timestamp: string,
  barIndex: number,
  previous: StrategyState,
  state: StrategyState,
  price: number,
  indicators: Record<string, number> = {},
): SignalEvent {
  return {
    signal_id: `${strategy.strategy_id.slice(0, 8)}-${barIndex}`,
    strategy_id: strategy.strategy_id,
    strategy_type: strategy.type,
    symbol: strategy.symbol,
    interval: `${strategy.bar_interval_seconds}s`,
    provider: strategy.market_data_provider,
    timestamp,
    bar_index: barIndex,
    previous_state: previous,
    state,
    state_changed: previous !== state,
    price,
    indicators,
  };
}

/** GET /signals/latest — one event per strategy. */
export const LATEST: Record<string, SignalEvent> = {
  [aapl.strategy_id]: signal(aapl, "2026-11-25T14:32:00Z", 411, "LONG", "LONG", 188.42),
  [msft.strategy_id]: signal(msft, "2026-11-25T14:32:00Z", 411, "FLAT", "FLAT", 421.4),
  [eurusd.strategy_id]: signal(eurusd, "2026-11-25T14:30:00Z", 8, "WAIT", "WAIT", 1.0842),
  [tsla.strategy_id]: signal(tsla, "2026-11-25T14:32:00Z", 411, "FLAT", "FLAT", 246.35),
  [nvda.strategy_id]: signal(nvda, "2026-11-25T13:05:00Z", 187, "FLAT", "FLAT", 142.1),
  [gbpusd.strategy_id]: signal(gbpusd, "2026-11-25T14:32:00Z", 95, "FLAT", "LONG", 1.2724),
  [amzn.strategy_id]: signal(amzn, "2026-11-25T12:41:00Z", 232, "FLAT", "FLAT", 186.2),
};

/** GET /signals?strategy_id=…&limit=50 — newest first. */
export const RECENT_SIGNALS: Record<string, SignalEvent[]> = {
  [aapl.strategy_id]: [
    signal(aapl, "2026-11-25T14:32:00Z", 411, "LONG", "LONG", 188.42),
    signal(aapl, "2026-11-25T14:31:00Z", 410, "LONG", "LONG", 188.17),
    signal(aapl, "2026-11-25T14:30:00Z", 409, "LONG", "LONG", 188.05),
    signal(aapl, "2026-11-25T14:28:00Z", 407, "LONG", "LONG", 187.91),
    signal(aapl, "2026-11-25T14:27:00Z", 406, "FLAT", "LONG", 187.95),
  ],
  [eurusd.strategy_id]: [
    signal(eurusd, "2026-11-25T14:30:00Z", 8, "WAIT", "WAIT", 1.0842),
    signal(eurusd, "2026-11-25T14:25:00Z", 7, "WAIT", "WAIT", 1.0839),
    signal(eurusd, "2026-11-25T14:20:00Z", 6, "WAIT", "WAIT", 1.0845),
    signal(eurusd, "2026-11-25T14:15:00Z", 5, "WAIT", "WAIT", 1.0851),
    signal(eurusd, "2026-11-25T14:10:00Z", 4, "WAIT", "WAIT", 1.0848),
  ],
};

/** GET /health. */
export const HEALTH = {
  service: "strategy-service",
  status: "UP",
  market_data_connection: "CONNECTED",
  accepted: 128_431,
  rejected_quotes: 17,
  persistence_queue_depth: 0,
  persistence_enqueued: 9_912,
  persistence_persisted: 9_912,
  persistence_dropped: 0,
  persistence_errors: 0,
  execution_queue_depth: 0,
  execution_enqueued: 14,
  execution_dropped: 0,
  execution_errors: 0,
};

/** GET /metrics. */
export const METRICS = {
  service: "strategy-service",
  window: 10_000,
  quotes_processed: 128_431,
  bars_closed: 2_874,
  signals_published: 9_912,
  strategy_update: { count: 9_912, p50_ms: 0.04, p95_ms: 0.11, p99_ms: 0.19, max_ms: 1.32 },
  quote_to_signal: { count: 9_912, p50_ms: 2.8, p95_ms: 6.9, p99_ms: 11.4, max_ms: 38.0 },
};

/** GET /catalog, with each JSON schema flattened to its fields. */
export const CATALOG: CatalogEntry[] = [
  {
    type: "bollinger_reversion",
    description: "Go long on a close below the lower band and flat on a close above the midline.",
    parameters: [
      { name: "window", default: 20, constraint: "≥ 2" },
      { name: "k", default: 2, constraint: "> 0" },
    ],
    warmup: "window",
  },
  {
    type: "donchian_breakout",
    description: "Go long on a close above the prior channel and flat on a close below it.",
    parameters: [{ name: "window", default: 20, constraint: "≥ 1" }],
    warmup: "window + 1",
  },
  {
    type: "ema_cross",
    description: "Go long when the fast EMA crosses above the slow EMA.",
    parameters: [
      { name: "fast_span", default: 12, constraint: "≥ 1" },
      { name: "slow_span", default: 26, constraint: "> fast_span" },
    ],
    warmup: "slow_span",
  },
  {
    type: "rsi_reversion",
    description: "Go long when RSI falls below oversold and flat when it rises above overbought.",
    parameters: [
      { name: "period", default: 14, constraint: "≥ 1" },
      { name: "oversold", default: 30, constraint: "0–100" },
      { name: "overbought", default: 70, constraint: "> oversold" },
    ],
    warmup: "period + 1",
  },
  {
    type: "sma_cross",
    description: "Go long when the fast SMA crosses above the slow SMA.",
    parameters: [
      { name: "fast_window", default: 10, constraint: "≥ 1" },
      { name: "slow_window", default: 30, constraint: "> fast_window" },
    ],
    warmup: "slow_window",
  },
];

export const REPLAY_PRICES: number[] = [
  189.2, 189.05, 188.9, 189.1, 188.7, 188.55, 188.6, 188.3, 188.1, 188.25,
  187.9, 187.8, 187.95, 187.6, 187.4, 187.55, 187.2, 187.05, 187.15, 186.8,
  186.7, 186.85, 186.5, 186.3, 186.45, 186.1, 185.95, 186.05, 185.8, 185.6,
  185.9, 186.3, 186.7, 186.95, 187.4, 187.7, 188.05, 188.3, 188.6, 188.85,
  189.1, 189.3, 189.2, 189.45, 189.6, 188.9, 188.2, 187.5, 186.9, 186.4,
  186.0, 185.8, 185.9, 186.2, 186.8, 187.6, 188.4, 189.1, 189.7, 190.2,
];

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Same rules as SmaCross + PositionStateMachine, so the mock replay matches POST /replay. */
export function replaySmaCross(
  prices: number[],
  fastWindow: number,
  slowWindow: number,
): ReplayStep[] {
  let state: StrategyState = "WAIT";
  let previousFast: number | null = null;
  let previousSlow: number | null = null;

  return prices.map((price, index) => {
    const seen = index + 1;
    const fast = seen >= fastWindow ? mean(prices.slice(seen - fastWindow, seen)) : null;
    const slow = seen >= slowWindow ? mean(prices.slice(seen - slowWindow, seen)) : null;
    const indicators: Record<string, number> = {};
    if (fast !== null) indicators.fast = fast;
    if (slow !== null) indicators.slow = slow;

    const previous = state;
    let reason: string;
    if (fast === null || slow === null) {
      reason = "warming_up";
    } else {
      const entered =
        previousFast !== null && previousSlow !== null && previousFast <= previousSlow && fast > slow;
      const exited =
        previousFast !== null && previousSlow !== null && previousFast >= previousSlow && fast < slow;
      previousFast = fast;
      previousSlow = slow;
      if (entered) {
        state = "LONG";
        reason = "entry";
      } else if (exited) {
        state = "FLAT";
        reason = "exit";
      } else {
        state = state === "WAIT" ? "FLAT" : state;
        reason = "hold";
      }
    }

    return {
      bar_index: index,
      previous_state: previous,
      state,
      state_changed: previous !== state,
      price,
      indicators,
      reason,
    };
  });
}
