import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A small label with its value below, for drawers and modals. */
export function Detail({
  label,
  value,
  mono,
  valueClassName,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[11px] text-text-muted">{label}</span>
      <span
        className={cn(
          "truncate text-sm font-medium",
          mono && "font-mono text-[12px] tabular-nums",
          valueClassName,
        )}
      >
        {value}
      </span>
    </div>
  );
}
