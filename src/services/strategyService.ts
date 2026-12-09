import { ApiError, apiClient } from "@/services/apiClient";
import { endpoints } from "@/services/endpoints";
import type {
  StrategyBar,
  StrategyBarsResponse,
  StrategyConfigDto,
  StrategyCreatePayload,
  StrategyHealth,
  StrategyHealthProbe,
  StrategyMetrics,
  StrategySignal,
  StrategySignalsResponse,
  StrategyStateDto,
} from "@/services/strategyTypes";

/** Monitoring status map key for the direct strategy-service health probe. */
export const STRATEGY_SERVICE_PROBE_KEY = "strategy-service" as const;

function probeErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message || "Strategy service unreachable";
  if (err instanceof Error) return err.message;
  return "Strategy service unreachable";
}

function healthSummary(health: StrategyHealth): string {
  const parts = [
    `Market data ${health.market_data_connection}`,
    `${health.accepted} accepted`,
  ];
  if (health.rejected_quotes > 0) {
    parts.push(`${health.rejected_quotes} rejected`);
  }
  const workerErrors = health.persistence_errors + health.execution_errors;
  if (workerErrors > 0) {
    parts.push(`${workerErrors} worker errors`);
  }
  return parts.join(" · ");
}

/** GET strategy-service /health, including a DOWN probe when the call fails. */
export async function fetchStrategyHealthProbe(): Promise<StrategyHealthProbe> {
  const started = performance.now();
  const checkedAt = new Date().toISOString();
  try {
    const health = await apiClient.get<StrategyHealth>(endpoints.strategy.health);
    return {
      status: health.status || "UP",
      last_checked: checkedAt,
      response_time_ms: Math.round(performance.now() - started),
      last_event: health.market_data_connection,
      summary: healthSummary(health),
    };
  } catch (err) {
    const message = probeErrorMessage(err);
    return {
      status: "DOWN",
      last_checked: checkedAt,
      response_time_ms: Math.round(performance.now() - started),
      error: message,
      summary: message,
    };
  }
}

export async function fetchStrategyBars({
  provider,
  symbol,
  intervalSeconds,
  limit = 200,
}: {
  provider: string;
  symbol: string;
  intervalSeconds: number;
  limit?: number;
}): Promise<StrategyBar[]> {
  const query = new URLSearchParams({
    provider,
    symbol,
    interval_seconds: String(intervalSeconds),
    limit: String(limit),
  });
  const data = await apiClient.get<StrategyBarsResponse>(
    `${endpoints.strategy.bars}?${query}`,
  );
  return data.bars ?? [];
}

export async function fetchStrategySignals(
  strategyId: string,
  limit = 500,
): Promise<StrategySignal[]> {
  const query = new URLSearchParams({
    strategy_id: strategyId,
    limit: String(limit),
  });
  const data = await apiClient.get<StrategySignalsResponse>(
    `${endpoints.strategy.signals}?${query}`,
  );
  return data.signals ?? [];
}

/** Newest signals across every strategy. GET /signals has no strategy filter. */
export async function fetchRecentSignals(limit = 50): Promise<StrategySignal[]> {
  const query = new URLSearchParams({ limit: String(limit) });
  const data = await apiClient.get<StrategySignalsResponse>(
    `${endpoints.strategy.signals}?${query}`,
  );
  return data.signals ?? [];
}

export async function listStrategies(): Promise<StrategyConfigDto[]> {
  const data = await apiClient.get<{ strategies?: StrategyConfigDto[] }>(
    endpoints.strategy.strategies,
  );
  return (data.strategies ?? []).filter((item) => item.status !== "DELETED");
}

export async function createStrategy(
  payload: StrategyCreatePayload,
): Promise<StrategyConfigDto> {
  return apiClient.post<StrategyConfigDto>(endpoints.strategy.strategies, payload);
}

export async function fetchStrategyState(
  strategyId: string,
): Promise<StrategyStateDto> {
  return apiClient.get<StrategyStateDto>(endpoints.strategy.strategyState(strategyId));
}

export async function fetchStrategyMetrics(
  strategyId: string,
): Promise<StrategyMetrics> {
  return apiClient.get<StrategyMetrics>(
    endpoints.strategy.strategyMetrics(strategyId),
  );
}
