import { describe, expect, it } from "vitest";
import type { RiskParams } from "@/services/riskTypes";
import {
  RISK_PARAM_FIELDS,
  changedRiskParams,
  parseRiskParams,
  riskParamProblem,
  riskParamTexts,
  type EditableRiskParams,
  type RiskParamTexts,
} from "./riskParams";

const SAVED: RiskParams = {
  target_vol: 0.1,
  vol_window: 20,
  cap: 1,
  max_fraction: 1,
  stop: 0.08,
  trailing: true,
  soft: -0.1,
  soft_scale: 0.5,
  hard: -0.2,
  band: 0.05,
  cost: 0.0005,
  timezone: "America/New_York",
};

/** The form's texts, with some typed over. */
function typed(updates: Partial<RiskParamTexts> = {}): RiskParamTexts {
  return { ...riskParamTexts(SAVED), ...updates };
}

function changes(updates: Partial<RiskParamTexts>, trailing = true) {
  return changedRiskParams(SAVED, parseRiskParams(typed(updates), trailing));
}

describe("changedRiskParams", () => {
  it("sends nothing while the form holds the saved values", () => {
    expect(changes({})).toEqual({});
  });

  it("sends only the keys that changed, as numbers", () => {
    expect(changes({ hard: " -0.25 ", stop: "0.08" }, false)).toEqual({
      hard: -0.25,
      trailing: false,
    });
  });

  it("never sends vol_window: PUT refuses a new window", () => {
    expect(changes({ vol_window: "30" })).toEqual({});
  });

  it("counts a text that is not a number as one change", () => {
    expect(Object.keys(changes({ target_vol: "" }))).toEqual(["target_vol"]);
  });
});

describe("riskParamProblem", () => {
  const problem = (updates: Partial<RiskParamTexts>) =>
    riskParamProblem(parseRiskParams(typed(updates), true));

  it("accepts the defaults", () => {
    expect(problem({})).toBeNull();
  });

  it("names the first value that is not a number", () => {
    expect(problem({ cap: "", cost: "abc" })).toBe("cap must be a number.");
    expect(problem({ band: "1e" })).toBe("band must be a number.");
    expect(problem({ stop: "Infinity" })).toBe("stop must be a number.");
  });

  // Every rule of risk-service's ProfileParams: the first value is refused, the second is not.
  it.each<[keyof EditableRiskParams, string, string]>([
    ["target_vol", "0", "0.01"],
    ["cap", "0", "0.01"],
    ["max_fraction", "-1", "2"],
    ["stop", "0", "1.5"],
    ["vol_window", "1", "2"],
    ["vol_window", "2.5", "3"],
    ["soft_scale", "-0.1", "0"],
    ["soft_scale", "1.1", "1"],
    ["band", "-0.01", "0"],
    ["cost", "-0.01", "0"],
    ["soft", "0", "-0.01"],
    ["hard", "-0.09", "-0.1"],
  ])("%s: refuses %s and accepts %s", (name, refused, accepted) => {
    expect(problem({ [name]: refused })).toMatch(new RegExp(`^${name} `));
    expect(problem({ [name]: accepted })).toBeNull();
  });
});

it("shows the eleven params of the Figma form", () => {
  expect(RISK_PARAM_FIELDS.map((field) => field.name)).toEqual([
    "target_vol",
    "vol_window",
    "cap",
    "max_fraction",
    "stop",
    "trailing",
    "soft",
    "soft_scale",
    "hard",
    "band",
    "cost",
  ]);
});
