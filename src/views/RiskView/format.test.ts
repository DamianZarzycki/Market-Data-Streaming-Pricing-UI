import { describe, expect, it } from "vitest";
import {
  ago,
  clockMs,
  duration,
  limitPercent,
  money,
  multiple,
  narrowTime,
  percent,
  sharePrice,
  shortTime,
  signed,
} from "./format";

const NOW = Date.parse("2026-12-28T15:00:00Z");

describe("money", () => {
  it("formats the API's decimal strings", () => {
    expect(money("97674.40", "USD")).toBe("$97,674");
    expect(money(-26.9, "USD", 2)).toBe("-$26.90");
  });

  it("also takes a currency that Intl does not know, or none", () => {
    expect(money("1500", "USDT", 2)).toBe("1,500.00 USDT");
    expect(money(1500, "")).toBe("1,500");
  });

  it("shows four decimals of a price below 10", () => {
    expect(sharePrice("189.10000000", "USD")).toBe("$189.10");
    expect(sharePrice("1.08431", "USD")).toBe("$1.0843");
  });
});

describe("shares and multiples", () => {
  it("never shows a negative zero", () => {
    expect(percent(-0.0001)).toBe("0.0%");
    expect(percent(-0.108)).toBe("-10.8%");
  });

  it("does not round a configured limit to a whole percent", () => {
    expect(limitPercent(-0.1)).toBe("-10%");
    expect(limitPercent(-0.125)).toBe("-12.5%");
    expect(limitPercent(0.07)).toBe("7%");
  });

  it("shows the second decimal of a multiple only when it says something", () => {
    expect([1, 0.5, 0.25, 0].map(multiple)).toEqual(["1.0x", "0.5x", "0.25x", "0.0x"]);
  });

  it("puts a sign on a change", () => {
    expect([303, -1065, 0].map(signed)).toEqual(["+303", "-1,065", "0"]);
  });
});

describe("times", () => {
  it("shows the day only when it is not today, in UTC", () => {
    expect(shortTime("2026-12-28T14:31:07+00:00", NOW)).toBe("14:31:07");
    expect(shortTime("2026-12-26T14:31:07+00:00", NOW)).toBe("26 Dec 14:31");
    // Still the 27th in UTC.
    expect(shortTime("2026-12-28T00:30:00+01:00", NOW)).toBe("27 Dec 23:30");
    expect(shortTime(null, NOW)).toBe("—");
  });

  it("has a shorter form for narrow columns", () => {
    expect(narrowTime("2026-12-28T14:31:07Z", NOW)).toBe("14:31");
    expect(narrowTime("2026-01-05T14:31:07Z", NOW)).toBe("5 Jan");
  });

  it("shows milliseconds from a time with microseconds", () => {
    expect(clockMs("2026-12-28T14:32:00.412345+00:00")).toBe("14:32:00.412");
  });

  it("picks the unit of a duration", () => {
    expect([614, 42_100, 14 * 60_000, 3 * 3_600_000].map(duration)).toEqual([
      "614 ms",
      "42.1 s",
      "14 min",
      "3 h",
    ]);
  });

  it("does not show a negative age when the clocks differ", () => {
    expect(ago("2026-12-28T14:46:00Z", NOW)).toBe("14 min ago");
    expect(ago("2026-12-28T15:00:02Z", NOW)).toBe("just now");
  });
});
