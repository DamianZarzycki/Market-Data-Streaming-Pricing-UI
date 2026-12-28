import { useEffect, useState } from "react";
import { EditRiskParamsModal } from "@/components/risk/EditRiskParamsModal";
import { ResetKillSwitchModal } from "@/components/risk/ResetKillSwitchModal";
import { ResumeProfileModal } from "@/components/risk/ResumeProfileModal";
import { useDrawerWidth } from "@/hooks/useDrawerWidth";
import { useRiskProfile } from "@/hooks/useRiskProfile";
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

type Modal =
  | "create"
  | "delete"
  | "edit"
  | "replay"
  | "kill-switch"
  | "resume"
  | "risk-profile";

export function StrategiesView() {
  const density = useDensity();
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal | null>(null);
  const [drawerCollapsed, setDrawerCollapsed] = useState(() =>
    collapsedForDensity(density),
  );
  const [drawerWidth, changeDrawerWidth] = useDrawerWidth("strategies.drawerWidth");
  useCompactLayout({ setDrawerCollapsed });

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
  const [riskProfile, setRiskProfile] = useRiskProfile(selected?.strategy_id ?? null);
  const riskSubject = selected ? `${selected.type} · ${selected.symbol}` : "";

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
              riskProfile={riskProfile}
              onResetKillSwitch={() => setModal("kill-switch")}
              onResumeProfile={() => setModal("resume")}
              onEditRiskProfile={() => setModal("risk-profile")}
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
      {/* Open until closed: after a 202 the profile is ACTIVE while the note still shows. */}
      {modal === "kill-switch" && selected && riskProfile ? (
        <ResetKillSwitchModal
          subject={riskSubject}
          profile={riskProfile}
          onClose={() => setModal(null)}
          onReset={setRiskProfile}
        />
      ) : null}
      {modal === "resume" && selected && riskProfile ? (
        <ResumeProfileModal
          subject={riskSubject}
          profile={riskProfile}
          onClose={() => setModal(null)}
          onResumed={setRiskProfile}
        />
      ) : null}
      {modal === "risk-profile" && selected && riskProfile ? (
        <EditRiskParamsModal
          subject={riskSubject}
          profile={riskProfile}
          onClose={() => setModal(null)}
          onSaved={setRiskProfile}
        />
      ) : null}
    </div>
  );
}
