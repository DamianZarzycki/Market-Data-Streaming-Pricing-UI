import type { RiskParams } from "@/services/riskTypes";

/** The params of a risk profile that the UI shows. `timezone` is kept as stored. */
export type EditableRiskParams = Omit<RiskParams, "timezone">;
export type RiskParamName = keyof EditableRiskParams;

export interface RiskParamField {
  name: RiskParamName;
  hint: string;
  kind: "value" | "toggle";
  /** Shown, but PUT /profiles/{id} refuses a new value (422). */
  fixed?: boolean;
}

/**
 * The two columns of "Risk Params", as in the Figma frame
 * "Risk Service — Modal Create/Edit Profile".
 */
export const RISK_PARAM_COLUMNS: RiskParamField[][] = [
  [
    { name: "target_vol", hint: "Annualized volatility target", kind: "value" },
    {
      name: "vol_window",
      hint: "Bars in the volatility window",
      kind: "value",
      // The stored volatility state holds the returns of this window.
      fixed: true,
    },
    { name: "cap", hint: "Largest size from volatility", kind: "value" },
    { name: "max_fraction", hint: "Largest share of capital", kind: "value" },
    { name: "stop", hint: "Stop-loss distance", kind: "value" },
    { name: "trailing", hint: "Stop follows the highest price", kind: "toggle" },
  ],
  [
    { name: "soft", hint: "Soft drawdown threshold", kind: "value" },
    { name: "soft_scale", hint: "Size multiplier after soft", kind: "value" },
    { name: "hard", hint: "Hard drawdown, kill switch", kind: "value" },
    { name: "band", hint: "Rebalancing band", kind: "value" },
    { name: "cost", hint: "Cost per unit of turnover", kind: "value" },
  ],
];

export const RISK_PARAM_FIELDS: RiskParamField[] = RISK_PARAM_COLUMNS.flat();

/** The params as the form's inputs hold them. `trailing` has its own toggle. */
export type RiskParamTexts = Record<RiskParamName, string>;

export function riskParamTexts(params: EditableRiskParams): RiskParamTexts {
  return Object.fromEntries(
    RISK_PARAM_FIELDS.map(({ name }) => [name, String(params[name])]),
  ) as RiskParamTexts;
}

/** The typed params as numbers. A text that is not a number becomes NaN. */
export function parseRiskParams(texts: RiskParamTexts, trailing: boolean): EditableRiskParams {
  const values = RISK_PARAM_FIELDS.map(({ name, kind }) => {
    if (kind === "toggle") return [name, trailing];
    const text = texts[name].trim();
    return [name, text === "" ? NaN : Number(text)];
  });
  return Object.fromEntries(values) as EditableRiskParams;
}

/**
 * Why risk-service would refuse these params, or null. The same rules as its own: it
 * answers with one technical message for all of them, after the form was sent.
 */
export function riskParamProblem(params: EditableRiskParams): string | null {
  for (const { name, kind } of RISK_PARAM_FIELDS) {
    if (kind === "value" && !Number.isFinite(params[name])) return `${name} must be a number.`;
  }
  for (const name of ["target_vol", "cap", "max_fraction", "stop"] as const) {
    if (params[name] <= 0) return `${name} must be above 0.`;
  }
  if (!Number.isInteger(params.vol_window) || params.vol_window < 2) {
    return "vol_window must be a whole number, 2 or more.";
  }
  if (params.soft_scale < 0 || params.soft_scale > 1) return "soft_scale must be from 0 to 1.";
  for (const name of ["band", "cost"] as const) {
    if (params[name] < 0) return `${name} cannot be below 0.`;
  }
  if (params.soft >= 0) return "soft must be below 0: it is a loss, e.g. -0.1.";
  if (params.hard > params.soft) return "hard cannot be above soft.";
  return null;
}

/** The params that differ from `saved`, ready for PUT /profiles/{id}. */
export function changedRiskParams(
  saved: EditableRiskParams,
  params: EditableRiskParams,
): Partial<EditableRiskParams> {
  const changed = RISK_PARAM_FIELDS.filter(
    ({ name, fixed }) => !fixed && params[name] !== saved[name],
  );
  return Object.fromEntries(changed.map(({ name }) => [name, params[name]]));
}
