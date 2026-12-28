import { ApiError, apiClient } from "@/services/apiClient";
import { endpoints } from "@/services/endpoints";
import type {
  KillSwitchResetRequest,
  KillSwitchResetResult,
  ResumeProfileRequest,
  RiskDecision,
  RiskEquityPoint,
  RiskHealth,
  RiskLimits,
  RiskMetrics,
  RiskParams,
  RiskProfile,
  RiskProfileCreateRequest,
  RiskProfileListResponse,
  RiskProfileUpdateRequest,
  RiskProfileWithState,
} from "@/services/riskTypes";

/** There are no user accounts yet: every reset is made by this user. */
export const KILL_SWITCH_RESET_BY = "DEFAULT USER";

const READ_TIMEOUT_MS = 10_000;

/** A GET that fails after 10 s, so a hung service does not stop the polling for good. */
function read<T>(url: string): Promise<T> {
  return apiClient.get<T>(url, { signal: AbortSignal.timeout(READ_TIMEOUT_MS) });
}

/** What risk-service said about a failed request, or that it said nothing. */
export function riskErrorMessage(caught: unknown): string {
  // Its own errors are always JSON. Text comes from a proxy that did not reach it.
  const answered = caught instanceof ApiError && typeof caught.body !== "string";
  return answered ? caught.message : "Risk-service did not answer.";
}

export async function listRiskProfiles(): Promise<RiskProfile[]> {
  const data = await apiClient.get<RiskProfileListResponse>(endpoints.risk.profiles);
  return data.profiles ?? [];
}

/** Every profile with the engine's state of it. */
export async function listProfilesWithState(): Promise<RiskProfileWithState[]> {
  const { profiles } = await read<{ profiles: RiskProfileWithState[] }>(endpoints.risk.profiles);
  if (profiles.some((profile) => !profile.state)) {
    throw new ApiError("Risk-service is older than this view: its profiles have no state.", 200);
  }
  return profiles;
}

/** The strategy's risk profile, or null when it has none. */
export async function fetchRiskProfileForStrategy(
  strategyId: string,
): Promise<RiskProfile | null> {
  const profiles = await listRiskProfiles();
  return profiles.find((profile) => profile.strategy_id === strategyId) ?? null;
}

export function fetchRiskLimits(): Promise<RiskLimits> {
  return read<RiskLimits>(endpoints.risk.limits);
}

export function fetchRiskMetrics(): Promise<RiskMetrics> {
  return read<RiskMetrics>(endpoints.risk.metrics);
}

/** Also returns the health of a service that answers 503: it says what does not work. */
export async function fetchRiskHealth(): Promise<RiskHealth> {
  try {
    return await read<RiskHealth>(endpoints.risk.health);
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 503) {
      const body = caught.body as Partial<RiskHealth> | null;
      if (body?.status === "DOWN") return body as RiskHealth;
    }
    throw caught;
  }
}

/** The newest stored decisions, of one profile or of all, newest first. */
export async function fetchRiskDecisions(
  limit: number,
  profileId?: string,
): Promise<RiskDecision[]> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (profileId) query.set("profile_id", profileId);
  const data = await read<{ decisions: RiskDecision[] }>(`${endpoints.risk.decisions}?${query}`);
  return data.decisions;
}

export async function fetchRiskEquity(
  profileId: string,
  days: number,
): Promise<RiskEquityPoint[]> {
  const data = await read<{ points: RiskEquityPoint[] }>(endpoints.risk.equity(profileId, days));
  return data.points;
}

export async function fetchRiskParamDefaults(): Promise<RiskParams> {
  return (await read<{ params: RiskParams }>(endpoints.risk.profileDefaults)).params;
}

/** Register a profile. Signals of its strategy are decided from now on. */
export function createRiskProfile(body: RiskProfileCreateRequest): Promise<RiskProfile> {
  return apiClient.post<RiskProfile>(endpoints.risk.profiles, body);
}

/** Change risk params. A KILLED profile stays KILLED whatever its new `hard` is. */
export async function updateRiskParams(
  profileId: string,
  params: RiskProfileUpdateRequest["params"],
): Promise<RiskProfile> {
  const body: RiskProfileUpdateRequest = { params };
  return apiClient.put<RiskProfile>(endpoints.risk.profile(profileId), body);
}

/** Reset a KILLED profile. 200: stored. 202: in effect, stored once the database is back. */
export async function resetKillSwitch(
  profileId: string,
  justification: string,
): Promise<KillSwitchResetResult> {
  const body: KillSwitchResetRequest = {
    reset_by: KILL_SWITCH_RESET_BY,
    justification: justification.trim(),
  };
  const { status, body: profile } = await apiClient.postWithStatus<RiskProfile>(
    endpoints.risk.killSwitchReset(profileId),
    body,
  );
  return { profile, stored: status !== 202 };
}

/**
 * Resume a PAUSED profile: it is ACTIVE again and holds what its open trades hold.
 * 409 while its orders are in flight: try again a few seconds later.
 */
export async function resumeProfile(profileId: string, justification: string): Promise<RiskProfile> {
  const body: ResumeProfileRequest = {
    reset_by: KILL_SWITCH_RESET_BY,
    justification: justification.trim(),
  };
  return apiClient.post<RiskProfile>(endpoints.risk.resume(profileId), body);
}
