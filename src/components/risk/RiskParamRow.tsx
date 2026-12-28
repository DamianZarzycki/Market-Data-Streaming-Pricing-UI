import toggleOn from "@/assets/toggle-on.svg";
import { cn } from "@/lib/cn";
import type { RiskParamField } from "./riskParams";

/** `trailing`: on is the Figma asset; off has the same geometry with the knob left. */
function RiskToggle({
  checked,
  label,
  disabled,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative h-[18px] w-[34px] shrink-0 cursor-pointer rounded-full border-none bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
    >
      {checked ? (
        <img src={toggleOn} alt="" width={34} height={18} className="block" />
      ) : (
        <span aria-hidden="true" className="block h-[18px] w-[34px] rounded-full bg-border">
          <span className="absolute left-0.5 top-0.5 size-3.5 rounded-full bg-text-muted" />
        </span>
      )}
    </button>
  );
}

/** One row of "Risk Params": name and hint on the left, the control on the right. */
export function RiskParamRow({
  field,
  value,
  trailing,
  disabled,
  onChange,
  onToggle,
}: {
  field: RiskParamField;
  value: string;
  trailing: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
  onToggle: (checked: boolean) => void;
}) {
  return (
    <label className="flex h-8 items-center justify-between gap-3">
      <span className="flex min-w-0 flex-col gap-px">
        <span className="font-mono text-sm font-medium text-text">{field.name}</span>
        <span className="text-[10px] text-text-muted">
          {field.fixed ? "Fixed: the volatility state uses this window" : field.hint}
        </span>
      </span>
      {field.kind === "toggle" ? (
        <RiskToggle
          checked={trailing}
          label={field.name}
          disabled={disabled}
          onChange={onToggle}
        />
      ) : (
        <input
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={value}
          readOnly={field.fixed}
          disabled={disabled && !field.fixed}
          aria-label={field.name}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            "h-[30px] w-24 shrink-0 rounded-[6px] border border-border px-2.5 text-right font-mono text-sm focus:outline-none disabled:opacity-50",
            field.fixed
              ? "cursor-not-allowed bg-surface-alt text-text-muted"
              : "bg-bg text-text focus:border-accent",
          )}
        />
      )}
    </label>
  );
}
