import {
  useRef,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

export const DRAWER_MIN_WIDTH = 280;
export const DRAWER_MAX_WIDTH = 960;
export const DRAWER_DEFAULT_WIDTH = 360;

interface WorkspaceLayoutProps {
  ariaLabel: string;
  filters: ReactNode;
  main: ReactNode;
  drawer: ReactNode;
  drawerCollapsed: boolean;
  /** When set together with onDrawerWidthChange, the open drawer can be dragged wider. */
  drawerWidth?: number;
  onDrawerWidthChange?: (width: number) => void;
  /** Leave the main column unframed so the view can render more than one card. */
  plainMain?: boolean;
}

export function WorkspaceLayout({
  ariaLabel,
  filters,
  main,
  drawer,
  drawerCollapsed,
  drawerWidth,
  onDrawerWidthChange,
  plainMain = false,
}: WorkspaceLayoutProps) {
  const columnsRef = useRef<HTMLDivElement>(null);
  const resizable =
    !drawerCollapsed && drawerWidth != null && onDrawerWidthChange != null;

  const resizeTo = (width: number) => {
    if (!onDrawerWidthChange) return;
    const columns = columnsRef.current;
    const layoutMax = columns
      ? Math.max(DRAWER_MIN_WIDTH, columns.clientWidth - 280)
      : DRAWER_MAX_WIDTH;
    onDrawerWidthChange(
      Math.round(
        Math.min(DRAWER_MAX_WIDTH, layoutMax, Math.max(DRAWER_MIN_WIDTH, width)),
      ),
    );
  };

  const onResizePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!resizable || drawerWidth == null) return;
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = drawerWidth;
    const previousCursor = document.body.style.cursor;
    const previousSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMove = (moveEvent: PointerEvent) => {
      resizeTo(startWidth + (startX - moveEvent.clientX));
    };
    const onUp = () => {
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousSelect;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const onResizeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!resizable || drawerWidth == null) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      resizeTo(drawerWidth + 32);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      resizeTo(drawerWidth - 32);
    }
  };

  return (
    <section
      className="grid h-full min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-3 overflow-hidden"
      aria-label={ariaLabel}
    >
      {filters}

      <div
        ref={columnsRef}
        className={cn(
          "grid min-h-0 gap-3",
          drawerCollapsed || resizable
            ? "grid-cols-[minmax(0,1fr)_auto]"
            : "grid-cols-[minmax(0,1fr)_var(--spacing-side-drawer)] max-[1200px]:grid-cols-[minmax(0,1fr)_var(--spacing-side-drawer-sm)]",
        )}
      >
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-col overflow-hidden",
            plainMain ? "gap-3" : "rounded border border-border bg-surface",
          )}
        >
          {main}
        </div>
        <div
          className={cn(
            "relative flex h-full min-h-0",
            drawerCollapsed ? "w-max" : resizable ? "min-w-0" : "w-full min-w-0",
          )}
          style={
            resizable
              ? { width: drawerWidth, minWidth: drawerWidth, maxWidth: drawerWidth }
              : undefined
          }
        >
          {resizable ? (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize details panel"
              aria-valuemin={DRAWER_MIN_WIDTH}
              aria-valuemax={DRAWER_MAX_WIDTH}
              aria-valuenow={drawerWidth}
              tabIndex={0}
              title="Drag to resize the panel"
              className="group absolute inset-y-0 left-0 z-30 flex w-3 -translate-x-1/2 cursor-col-resize touch-none items-center justify-center outline-none"
              onPointerDown={onResizePointerDown}
              onKeyDown={onResizeKeyDown}
            >
              <span className="h-14 w-1 rounded-full bg-border group-hover:bg-accent group-focus-visible:bg-accent" />
            </div>
          ) : null}
          <div className="flex h-full min-h-0 min-w-0 flex-1">{drawer}</div>
        </div>
      </div>
    </section>
  );
}
