import { RiskParamRow } from "./RiskParamRow";
import { RISK_PARAM_COLUMNS, type RiskParamTexts } from "./riskParams";

/** The "Risk Params" part of the create and the edit form, in its two columns. */
export function RiskParamFields({
  hint,
  texts,
  trailing,
  windowFixed = false,
  disabled,
  onTexts,
  onTrailing,
}: {
  /** Shown at the right end of the title. */
  hint: string;
  texts: RiskParamTexts;
  trailing: boolean;
  /** An existing profile keeps its `vol_window`. */
  windowFixed?: boolean;
  disabled: boolean;
  onTexts: (texts: RiskParamTexts) => void;
  onTrailing: (trailing: boolean) => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[13px] font-semibold text-text">Risk Params</h3>
        <span className="text-[11px] text-text-muted">{hint}</span>
      </div>
      <div className="flex gap-8">
        {RISK_PARAM_COLUMNS.map((column) => (
          <div key={column[0].name} className="flex min-w-0 flex-1 flex-col gap-1.5">
            {column.map((field) => (
              <RiskParamRow
                key={field.name}
                field={{ ...field, fixed: field.fixed && windowFixed }}
                value={texts[field.name]}
                trailing={trailing}
                disabled={disabled}
                onChange={(text) => onTexts({ ...texts, [field.name]: text })}
                onToggle={onTrailing}
              />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
