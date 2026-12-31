import { describe, expect, it } from "vitest";
import type { Book } from "@/domain/types";
import type {
  RiskDecision,
  RiskMetrics,
  RiskProfile,
  RiskProfileState,
  RiskProfileWithState,
} from "@/services/riskTypes";
import {
  barWaitMs,
  booksFor,
  commonLimits,
  coreProblem,
  drawdownLevel,
  equityChartPoints,
  heldShares,
  isFiltered,
  matchesFilters,
  needsContractTerms,
  NO_FILTERS,
  noOrderReason,
  rejectionBars,
  sortProfiles,
} from "./model";

function profile(
  symbol: string,
  change: Partial<RiskProfile> = {},
  state: Partial<RiskProfileState> = {},
): RiskProfileWithState {
  return {
    profile_id: `profile-${symbol}`,
    symbol,
    status: "ACTIVE",
    execution_mode: "PAPER",
    params: { soft: -0.1, hard: -0.2 },
    ...change,
    state: { drawdown: 0, target_quantity: 100, held_quantity: null, warnings: [], ...state },
  } as RiskProfileWithState;
}

describe("filters", () => {
  const aapl = profile("AAPL", { execution_mode: "LIVE" }, { warnings: ["STALE_DATA"] });

  it("all have to match", () => {
    expect(matchesFilters(aapl, NO_FILTERS)).toBe(true);
    expect(matchesFilters(aapl, { ...NO_FILTERS, mode: "LIVE", warning: "STALE_DATA" })).toBe(true);
    expect(matchesFilters(aapl, { ...NO_FILTERS, mode: "PAPER", warning: "STALE_DATA" })).toBe(
      false,
    );
    expect(matchesFilters(aapl, { ...NO_FILTERS, status: "KILLED" })).toBe(false);
    expect(matchesFilters(aapl, { ...NO_FILTERS, warning: "NO_SIGNAL" })).toBe(false);
  });

  it("find a part of the symbol in any case", () => {
    expect(matchesFilters(aapl, { ...NO_FILTERS, symbol: " ap " })).toBe(true);
    expect(matchesFilters(aapl, { ...NO_FILTERS, symbol: "msft" })).toBe(false);
  });

  it("do not count spaces as a search", () => {
    expect(isFiltered({ ...NO_FILTERS, symbol: "  " })).toBe(false);
    expect(isFiltered({ ...NO_FILTERS, symbol: "A" })).toBe(true);
    expect(isFiltered({ ...NO_FILTERS, status: "PAUSED" })).toBe(true);
  });
});

it("sorts warnings first, the unprotected positions before all others", () => {
  const profiles = [
    profile("AMD"),
    profile("AMZN", {}, { warnings: ["STOP_ACTIVE"] }),
    profile("COIN", {}, { warnings: ["STALE_DATA"] }),
    profile("META", { status: "PAUSED" }),
    profile("TSLA", { status: "KILLED" }),
    profile("ORCL", {}, { warnings: ["STALE_DATA", "NO_SIGNAL"] }),
    profile("AAPL", {}, { warnings: ["NO_SIGNAL"] }),
    profile("ABNB"),
  ];
  expect(sortProfiles(profiles).map((item) => item.symbol)).toEqual([
    "AAPL",
    "ORCL",
    "TSLA",
    "META",
    "COIN",
    "AMZN",
    "ABNB",
    "AMD",
  ]);
});

it("reaches a drawdown limit at the limit itself, and stays killed until the reset", () => {
  const level = (drawdown: number, status: RiskProfile["status"] = "ACTIVE") =>
    drawdownLevel(profile("AAPL", { status }, { drawdown }));
  expect([-0.09, -0.1, -0.19, -0.2].map((drawdown) => level(drawdown))).toEqual([
    "ok",
    "soft",
    "soft",
    "hard",
  ]);
  expect(level(-0.01, "KILLED")).toBe("hard");
});

it("counts the shares of a LIVE profile by its orders, also when that is zero", () => {
  expect(heldShares(profile("AAPL"))).toBe(100);
  expect(heldShares(profile("AAPL", {}, { held_quantity: 0 }))).toBe(0);
});

it("names the limits in the legend only when all profiles share them", () => {
  const params = { soft: -0.05, hard: -0.2 } as RiskProfile["params"];
  expect(commonLimits([profile("AAPL"), profile("MSFT")])).toEqual({ soft: -0.1, hard: -0.2 });
  expect(commonLimits([profile("AAPL"), profile("MSFT", { params })])).toBeNull();
  expect(commonLimits([])).toBeNull();
});

describe("equityChartPoints", () => {
  const point = (bar_time: string, paper_equity: number) => ({ bar_time, paper_equity, drawdown: 0 });
  const seconds = (iso: string) => Date.parse(iso) / 1000;

  it("are in money, in order, and end with the engine's own equity", () => {
    const points = [point("2026-12-28T14:31:00Z", 1.01), point("2026-12-28T14:30:00Z", 1)];
    expect(equityChartPoints(points, 1000, "2026-12-28T14:32:00Z", 1.02)).toEqual([
      { time: seconds("2026-12-28T14:30:00Z"), value: 1000 },
      { time: seconds("2026-12-28T14:31:00Z"), value: 1010 },
      { time: seconds("2026-12-28T14:32:00Z"), value: 1020 },
    ]);
  });

  it("have each time once: the chart refuses a repeated one", () => {
    const points = [point("2026-12-28T14:31:00.000Z", 1), point("2026-12-28T14:31:00.400Z", 1.01)];
    expect(equityChartPoints(points, 1000, "2026-12-28T14:31:00Z", 1.02)).toEqual([
      { time: seconds("2026-12-28T14:31:00Z"), value: 1020 },
    ]);
  });

  it("are empty before the first bar", () => {
    expect(equityChartPoints([], 1000, null, 1)).toEqual([]);
  });
});

it("compares rejections with the most frequent reason", () => {
  const metrics = (reasons: Record<string, number>) =>
    ({ decisions_rejected_by_reason: reasons }) as RiskMetrics;
  expect(rejectionBars(metrics({ DAILY_LOSS: 10, STOP_LOSS: 40 }))).toEqual([
    { reason: "STOP_LOSS", count: 40, share: 1 },
    { reason: "DAILY_LOSS", count: 10, share: 0.25 },
  ]);
  expect(rejectionBars(metrics({}))).toEqual([]);
});

it("does not count computing as waiting for the bar", () => {
  const decision = {
    signal_received_at: "2026-12-28T14:32:00.000Z",
    emitted_at: "2026-12-28T14:32:00.615Z",
    latency_us: 615_000,
    decision_us: 1_000,
  } as RiskDecision;
  expect(barWaitMs(decision)).toBe(614);
  expect(barWaitMs({ ...decision, decision_us: 700_000 })).toBe(0);
  // A decision from before `decision_us` has the computing time in `latency_us`.
  expect(barWaitMs({ ...decision, decision_us: null, latency_us: 2_000 })).toBe(613);
});

describe("the create form", () => {
  const book = (name: string, expected_asset_class: string, is_active = true) =>
    ({ name, expected_asset_class, is_active }) as Book;
  const books = [book("Equities", "EQUITY"), book("FX", "FX"), book("Old", "EQUITY", false)];

  it("offers a LIVE profile only books of its asset class", () => {
    expect(booksFor(books, "PAPER", "EQUITY").map((item) => item.name)).toEqual(["Equities", "FX"]);
    expect(booksFor(books, "LIVE", "EQUITY").map((item) => item.name)).toEqual(["Equities"]);
    expect(booksFor(books, "LIVE", "BOND")).toEqual([]);
  });

  it("knows the asset classes that risk-service refuses for LIVE", () => {
    const classes = ["EQUITY", "FX", "BOND", "FUTURES", "OPTION", "IRS"];
    expect(classes.filter(needsContractTerms)).toEqual(["FUTURES", "OPTION", "IRS"]);
  });

  const filled = { strategyId: "s", bookId: "b", capital: "100000", lot: "1" };

  it("names the first thing that is missing", () => {
    expect(coreProblem(filled)).toBeNull();
    expect(coreProblem({ ...filled, strategyId: "", bookId: "" })).toBe("Select a strategy.");
    expect(coreProblem({ ...filled, bookId: "" })).toBe("Select a book.");
  });

  it.each(["", "0", "0.00", "-5", "100,000", "1 000", "1.234", "1e5", "abc"])(
    "refuses the capital %j",
    (capital) => {
      expect(coreProblem({ ...filled, capital })).toMatch(/^Capital must be/);
    },
  );

  it.each(["2500.5", " 100000 ", "0.01"])("takes the capital %j", (capital) => {
    expect(coreProblem({ ...filled, capital })).toBeNull();
  });

  it.each(["", "0", "1.5", "-1", "x"])("refuses the lot %j", (lot) => {
    expect(coreProblem({ ...filled, lot })).toMatch(/^Lot must be/);
  });
});

it("says why no order was sent", () => {
  const decision = (action: RiskDecision["action"]) => ({ action }) as RiskDecision;
  expect(noOrderReason(decision("OPEN"), "PAPER")).toMatch(/^PAPER/);
  expect(noOrderReason(decision("HOLD"), "LIVE")).toMatch(/^HOLD/);
  expect(noOrderReason(decision("OPEN"), "LIVE")).toBe("No order was sent for this decision.");
});
