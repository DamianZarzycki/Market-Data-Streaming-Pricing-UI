import type { KeyboardEvent, ReactNode } from "react";
import { useDensity } from "@/layout/DensityContext";
import { cn } from "@/lib/cn";

/** Padding of a cell for the current density. */
export function useCellPadding(): string {
  return useDensity() === "compact" ? "px-2 py-1" : "px-3 py-2";
}

/** Not in capitals like other tables: "µs" would become "MS". */
export function Th({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "sticky top-0 z-10 border-b border-border bg-surface-alt text-left text-[11px] font-medium whitespace-nowrap text-text-muted",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
  title,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <td className={cn("align-middle whitespace-nowrap", className)} title={title}>
      {children}
    </td>
  );
}

/** A row that a click, Enter or Space selects. */
export function SelectableRow({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <tr
      tabIndex={0}
      aria-selected={selected}
      onClick={onSelect}
      onKeyDown={(event: KeyboardEvent) => {
        // Not for keys pressed on a button inside the row.
        if (event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onSelect();
      }}
      className={cn(
        // An outline, because the table's borders are painted over a ring.
        "cursor-pointer border-t border-border -outline-offset-1 outline-accent focus-visible:outline-2",
        selected ? "bg-accent/20 outline-1" : "hover:bg-surface-alt/80",
      )}
    >
      {children}
    </tr>
  );
}

export function EmptyTable({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 px-4 py-8 text-center text-text-muted">{children}</div>
  );
}

export function TableFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border px-3 py-1.5 text-[11px] text-text-muted">
      {children}
    </footer>
  );
}
