import type { Book } from "@/domain/types";
import type {
  RiskDecision,
  RiskEquityPoint,
  RiskMetrics,
  RiskProfile,
  RiskProfileWithState,
  RiskWarning,
} from "@/services/riskTypes";

export interface RiskFilterValues {
  status: "ALL" | "ACTIVE" | "PAUSED" | "KILLED";
  mode: "ALL" | "PAPER" | "LIVE";
  warning: "ALL" | RiskWarning;
  symbol: string;
}

export const NO_FILTERS: RiskFilterValues = {
  status: "ALL",
  mode: "ALL",
  warning: "ALL",
  symbol: "",
};

export const WARNING_TEXT: Record<RiskWarning, string> = {
  NO_SIGNAL:
    "Open position without incoming signals. Stop-loss and kill switch cannot trigger until Strategy Service resumes signals.",
  STALE_DATA:
    "The last quote is too old, or there is none. Nothing is bought until quotes come again. Normal while the market is closed.",
  STOP_ACTIVE:
    "The stop-loss fired. Nothing is bought until the strategy leaves its position.",
};

export function isFiltered(filters: RiskFilterValues): boolean {
  return (
    filters.status !== "ALL" ||
    filters.mode !== "ALL" ||
    filters.warning !== "ALL" ||
    filters.symbol.trim() !== ""
  );
}

export function matchesFilters(
  profile: RiskProfileWithState,
  filters: RiskFilterValues,
): boolean {
  return (
    (filters.status === "ALL" || profile.status === filters.status) &&
    (filters.mode === "ALL" || profile.execution_mode === filters.mode) &&
    (filters.warning === "ALL" || profile.state.warnings.includes(filters.warning)) &&
    profile.symbol.toUpperCase().includes(filters.symbol.trim().toUpperCase())
  );
}

/** How soon someone should look at a profile. 0 first: its position is not protected. */
function attention({ status, state }: RiskProfileWithState): number {
  if (state.warnings.includes("NO_SIGNAL")) return 0;
  if (status === "KILLED") return 1;
  if (status === "PAUSED") return 2;
  if (state.warnings.includes("STALE_DATA")) return 3;
  if (state.warnings.includes("STOP_ACTIVE")) return 4;
  return 5;
}

/** Warnings first, then by symbol. The order stays while no warning changes. */
export function sortProfiles(profiles: RiskProfileWithState[]): RiskProfileWithState[] {
  return [...profiles].sort(
    (a, b) =>
      attention(a) - attention(b) ||
      a.symbol.localeCompare(b.symbol) ||
      a.profile_id.localeCompare(b.profile_id),
  );
}

export type DrawdownLevel = "ok" | "soft" | "hard";

/** Which drawdown limit a profile has reached. A KILLED one stays at "hard" until its reset. */
export function drawdownLevel(profile: RiskProfileWithState): DrawdownLevel {
  const { params, state, status } = profile;
  if (status === "KILLED" || state.drawdown <= params.hard) return "hard";
  return state.drawdown <= params.soft ? "soft" : "ok";
}

/** Shares held: what the orders of a LIVE profile add up to, the target of a PAPER one. */
export function heldShares({ state }: RiskProfileWithState): number {
  return state.held_quantity ?? state.target_quantity;
}

/** The soft and hard limits that all profiles have in common, or null when they differ. */
export function commonLimits(
  profiles: RiskProfile[],
): { soft: number; hard: number } | null {
  if (profiles.length === 0) return null;
  const { soft, hard } = profiles[0].params;
  const same = profiles.every(({ params }) => params.soft === soft && params.hard === hard);
  return same ? { soft, hard } : null;
}

export interface EquityChartPoint {
  /** Seconds since 1970, as lightweight-charts wants it. */
  time: number;
  value: number;
}

/**
 * Paper equity in money, oldest first, ending with the engine's own equity after
 * `lastBar`: that decision may not be stored yet when the points are read.
 */
export function equityChartPoints(
  points: RiskEquityPoint[],
  capital: number,
  lastBar: string | null,
  paperEquity: number,
): EquityChartPoint[] {
  const seconds = (iso: string) => Math.floor(Date.parse(iso) / 1000);
  const byTime = new Map(
    points.map((point) => [seconds(point.bar_time), point.paper_equity * capital]),
  );
  if (lastBar) byTime.set(seconds(lastBar), paperEquity * capital);
  return [...byTime]
    .map(([time, value]) => ({ time, value }))
    .sort((a, b) => a.time - b.time);
}

export interface RejectionBar {
  reason: string;
  count: number;
  /** Length of its bar: 1 for the most frequent reason. */
  share: number;
}

/** Rejected decisions by reason, the most frequent first. */
export function rejectionBars(metrics: RiskMetrics): RejectionBar[] {
  const rows = Object.entries(metrics.decisions_rejected_by_reason).sort((a, b) => b[1] - a[1]);
  return rows.map(([reason, count]) => ({ reason, count, share: count / rows[0][1] }));
}

/** Time the engine spent on the decision, in µs. Old decisions have it in `latency_us`. */
export function computeUs(decision: RiskDecision): number {
  return decision.decision_us ?? decision.latency_us;
}

/** How long the signal waited for its bar: the time to the decision, without computing. */
export function barWaitMs(decision: RiskDecision): number {
  const total = Date.parse(decision.emitted_at) - Date.parse(decision.signal_received_at);
  return Math.max(0, total - computeUs(decision) / 1_000);
}

/** Risk-service refuses LIVE for these: their trades need terms that a strategy has not. */
export function needsContractTerms(assetClass: string): boolean {
  return ["FUTURES", "OPTION", "IRS"].includes(assetClass);
}

/** The books a new profile can use. A LIVE one needs a book for its asset class. */
export function booksFor(
  books: Book[],
  mode: RiskProfile["execution_mode"],
  assetClass: string | undefined,
): Book[] {
  return books.filter(
    (book) => book.is_active && (mode === "PAPER" || book.expected_asset_class === assetClass),
  );
}

/** What is missing or wrong in the "Core" part of the create form, or null. */
export function coreProblem(form: {
  strategyId: string;
  bookId: string;
  capital: string;
  lot: string;
}): string | null {
  if (!form.strategyId) return "Select a strategy.";
  if (!form.bookId) return "Select a book.";
  // Without a comma: "100,5" and "100,500" would mean different amounts to different people.
  const capital = form.capital.trim();
  if (!/^\d{1,16}(\.\d{1,2})?$/.test(capital) || Number(capital) === 0) {
    return "Capital must be an amount above 0 without separators, e.g. 100000 or 2500.50.";
  }
  if (!/^\d{1,9}$/.test(form.lot.trim()) || Number(form.lot) === 0) {
    return "Lot must be a whole number, 1 or more.";
  }
  return null;
}

/** Why a decision has no order, for the ORDER section of its details. */
export function noOrderReason(
  decision: RiskDecision,
  mode: RiskProfile["execution_mode"] | undefined,
): string {
  if (mode === "PAPER") return "PAPER profile: decisions are recorded, no order is sent.";
  if (decision.action === "HOLD") return "HOLD: the share count did not change.";
  return "No order was sent for this decision.";
}
