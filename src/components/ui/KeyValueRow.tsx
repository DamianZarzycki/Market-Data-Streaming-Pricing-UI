import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** One line of a drawer card: the label on the left, its value on the right. */
export function KeyValueRow({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-text-muted">{label}</span>
      <span className={cn("font-mono tabular-nums", valueClassName)}>{value}</span>
    </div>
  );
}
