import type { ReactNode } from "react";
import { DensityProvider } from "@/layout/DensityContext";
import { TopBar } from "@/layout/TopBar";
import { cn } from "@/lib/cn";
import { navItems } from "@/routes/navigation";

function PanelToggleIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="m16 15-3-3 3-3" />
    </svg>
  );
}

function MockSidebar() {
  return (
    <aside
      className="flex min-h-0 flex-col overflow-hidden border-r border-border bg-surface"
      aria-label="Primary navigation"
    >
      <div className="flex shrink-0 items-center justify-end px-3 py-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded border border-border text-text-muted">
          <PanelToggleIcon />
        </span>
      </div>
      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3 pt-0">
        {navItems.map((item) => (
          <span
            key={item.path}
            className={cn(
              "rounded px-2.5 py-1.5 text-sm text-text-muted",
              item.path === "/strategies" &&
                "bg-surface-alt text-text shadow-[inset_3px_0_0_var(--color-accent)]",
            )}
          >
            {item.label}
          </span>
        ))}
      </nav>
    </aside>
  );
}

/** AppShell at the 1440×900 frame size used by the other wireframes. */
export function MockShell({
  children,
  overlay,
}: {
  children: ReactNode;
  overlay?: ReactNode;
}) {
  return (
    <DensityProvider density="comfortable">
      <div
        className="relative grid h-[900px] w-[1440px] grid-cols-[var(--spacing-sidebar)_1fr] grid-rows-[var(--spacing-topbar)_1fr] overflow-hidden bg-bg"
        data-density="comfortable"
      >
        <TopBar
          className="col-span-2"
          density="comfortable"
          onToggleDensity={() => undefined}
        />
        <MockSidebar />
        <main className="flex min-h-0 flex-col overflow-hidden p-4">
          {children}
        </main>
        {overlay}
      </div>
    </DensityProvider>
  );
}
