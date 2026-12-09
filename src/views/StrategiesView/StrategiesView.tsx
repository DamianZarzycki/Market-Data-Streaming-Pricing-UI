import { useEffect, useState } from "react";
import { useDensity } from "@/layout/DensityContext";
import {
  collapsedForDensity,
  useCompactLayout,
} from "@/layout/useCompactLayout";
import { listStrategies } from "@/services/strategyService";
import {
  type Strategy,
  type StrategyStatus,
} from "@/views/StrategiesView/data";
import {
  SelectedStrategyDrawer,
  ServiceInfoDrawer,
} from "@/views/StrategiesView/StrategyDrawers";
import {
  CreateStrategyModal,
  DeleteStrategyModal,
  EditStrategyModal,
  ReplayModal,
  toStrategy,
} from "@/views/StrategiesView/StrategyModals";
import { StrategiesWorkspace } from "@/views/StrategiesView/StrategiesWorkspace";
import {
  DRAWER_DEFAULT_WIDTH,
  DRAWER_MAX_WIDTH,
  DRAWER_MIN_WIDTH,
} from "@/components/layout/WorkspaceLayout";

type Modal = "create" | "delete" | "edit" | "replay";

const DRAWER_WIDTH_KEY = "strategies.drawerWidth";

function readDrawerWidth(): number {
  try {
    const raw = window.localStorage.getItem(DRAWER_WIDTH_KEY);
    const value = raw == null ? DRAWER_DEFAULT_WIDTH : Number(raw);
    if (!Number.isFinite(value)) return DRAWER_DEFAULT_WIDTH;
    return Math.min(DRAWER_MAX_WIDTH, Math.max(DRAWER_MIN_WIDTH, value));
  } catch {
    return DRAWER_DEFAULT_WIDTH;
  }
}

export function StrategiesView() {
  const density = useDensity();
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal | null>(null);
  const [drawerCollapsed, setDrawerCollapsed] = useState(() =>
    collapsedForDensity(density),
  );
  const [drawerWidth, setDrawerWidth] = useState(readDrawerWidth);
  useCompactLayout({ setDrawerCollapsed });

  const changeDrawerWidth = (width: number) => {
    setDrawerWidth(width);
    try {
      window.localStorage.setItem(DRAWER_WIDTH_KEY, String(width));
    } catch {
      // The panel still resizes for this session when storage is blocked.
    }
  };

  useEffect(() => {
    let cancelled = false;
    listStrategies()
      .then((items) => {
        if (cancelled) return;
        const loaded = items.map(toStrategy);
        setStrategies((current) => {
          const known = new Set(loaded.map((item) => item.strategy_id));
          return [...current.filter((item) => !known.has(item.strategy_id)), ...loaded];
        });
        setSelectedId((current) => current ?? loaded[0]?.strategy_id ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = strategies.find((item) => item.strategy_id === selectedId) ?? null;

  const toggleStatus = (strategy: Strategy) => {
    const next: StrategyStatus = strategy.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    setStrategies((current) =>
      current.map((item) =>
        item.strategy_id === strategy.strategy_id ? { ...item, status: next } : item,
      ),
    );
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <StrategiesWorkspace
        strategies={strategies}
        selectedId={selectedId}
        drawerCollapsed={drawerCollapsed}
        drawerWidth={drawerWidth}
        onDrawerWidthChange={changeDrawerWidth}
        onCreate={() => setModal("create")}
        actions={{
          onSelect: (strategyId) => {
            setSelectedId(strategyId);
            setDrawerCollapsed(false);
          },
          onEdit: (strategy) => {
            setSelectedId(strategy.strategy_id);
            setModal("edit");
          },
          onDelete: (strategy) => {
            setSelectedId(strategy.strategy_id);
            setModal("delete");
          },
          onToggleStatus: toggleStatus,
        }}
        drawer={
          selected ? (
            <SelectedStrategyDrawer
              strategy={selected}
              collapsed={drawerCollapsed}
              onToggleCollapse={() => setDrawerCollapsed((value) => !value)}
              onEdit={() => setModal("edit")}
              onReplay={() => setModal("replay")}
            />
          ) : (
            <ServiceInfoDrawer
              collapsed={drawerCollapsed}
              onToggleCollapse={() => setDrawerCollapsed((value) => !value)}
            />
          )
        }
      />

      {modal === "create" ? (
        <CreateStrategyModal
          onClose={() => setModal(null)}
          onCreated={(strategy) => {
            setStrategies((current) => [
              strategy,
              ...current.filter((item) => item.strategy_id !== strategy.strategy_id),
            ]);
            setSelectedId(strategy.strategy_id);
            setDrawerCollapsed(false);
          }}
        />
      ) : null}
      {modal === "edit" && selected ? (
        <EditStrategyModal strategy={selected} onClose={() => setModal(null)} />
      ) : null}
      {modal === "delete" && selected ? (
        <DeleteStrategyModal
          strategy={selected}
          onClose={() => setModal(null)}
          onConfirm={() => {
            setStrategies((current) =>
              current.filter((item) => item.strategy_id !== selected.strategy_id),
            );
            setSelectedId(null);
            setModal(null);
          }}
        />
      ) : null}
      {modal === "replay" && selected ? (
        <ReplayModal strategy={selected} onClose={() => setModal(null)} />
      ) : null}
    </div>
  );
}
