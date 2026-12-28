import { cn } from "@/lib/cn";

/** A choice between a few short options, all of them visible. */
export function Segmented({
  options,
  value,
  ariaLabel,
  disabled,
  onChange,
}: {
  options: string[];
  value: string;
  ariaLabel?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
}) {
  return (
    <div
      className={cn(
        "inline-flex w-fit overflow-hidden rounded border border-border",
        disabled && "opacity-50",
      )}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={option === value}
          disabled={disabled}
          onClick={onChange ? () => onChange(option) : undefined}
          className={cn(
            "cursor-pointer border-l border-border px-4 py-1.5 font-mono text-sm first:border-l-0 disabled:cursor-not-allowed",
            option === value ? "bg-accent text-white" : "bg-bg text-text-muted",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
