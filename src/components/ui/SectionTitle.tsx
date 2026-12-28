import type { ReactNode } from "react";

/** The title above one section of a drawer. `trailing` sits at its right end. */
export function SectionTitle({
  children,
  trailing,
}: {
  children: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.03em] text-text-muted">
        {children}
      </h3>
      {trailing}
    </div>
  );
}
