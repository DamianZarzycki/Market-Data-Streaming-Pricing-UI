import { useCallback, useEffect, useState, type ReactNode } from "react";
import { InlineAlert } from "@/components/layout/InlineAlert";
import { PanelHeader } from "@/components/layout/PanelHeader";
import { WorkspaceLayout } from "@/components/layout/WorkspaceLayout";
import { EditRiskParamsModal } from "@/components/risk/EditRiskParamsModal";
import { ResetKillSwitchModal } from "@/components/risk/ResetKillSwitchModal";
import { ResumeProfileModal } from "@/components/risk/ResumeProfileModal";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { useDrawerWidth } from "@/hooks/useDrawerWidth";
import { useRiskDecisions } from "@/hooks/useRiskDecisions";
import { useRiskOverview } from "@/hooks/useRiskOverview";
import { useDensity } from "@/layout/DensityContext";
import { collapsedForDensity, useCompactLayout } from "@/layout/useCompactLayout";
import { cn } from "@/lib/cn";
import { sentence } from "@/lib/format";
import { streamLabel, streamTone } from "@/lib/streamStatus";
import type { RiskDecision } from "@/services/riskTypes";
import { listStrategies } from "@/services/strategyService";
import { CreateProfileModal } from "./CreateProfileModal";
import { isFiltered, matchesFilters, NO_FILTERS, sortProfiles } from "./model";
import { RiskDecisionDrawer } from "./RiskDecisionDrawer";
import { RiskDecisionsTable } from "./RiskDecisionsTable";
import { RiskFilters } from "./RiskFilters";
import { RiskInsightsDrawer } from "./RiskInsightsDrawer";
import { RiskKpiStrip } from "./RiskKpiStrip";
import { RiskProfileDrawer } from "./RiskProfileDrawer";
import { RiskProfilesTable } from "./RiskProfilesTable";

/** Rows of Live Decisions. The service returns at most 200. */
const LIVE_DECISIONS = 100;

type Tab = "profiles" | "decisions";
type Modal = "create" | "edit" | "reset" | "resume";

function TabButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={cn(
        "cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-3.5 py-2 text-sm font-semibold text-text-muted hover:text-text",
        selected && "border-b-accent text-text",
      )}
    >
      {children}
    </button>
  );
}

/** The type of each strategy by its id. Empty without strategy-service: only names miss. */
function useStrategyTypes() {
  const [types, setTypes] = useState<Record<string, string>>({});
  const reload = useCallback(() => {
    listStrategies()
      .then((items) =>
        setTypes(Object.fromEntries(items.map((item) => [item.strategy_id, item.type]))),
      )
      .catch(() => {});
  }, []);
  useEffect(reload, [reload]);
  return [types, reload] as const;
}

export function RiskView() {
  const density = useDensity();
  const overview = useRiskOverview();
  const { profiles, limits, metrics, health, refresh, applyProfile } = overview;
  const live = useRiskDecisions(LIVE_DECISIONS);
  const [strategyTypes, reloadStrategyTypes] = useStrategyTypes();
  const [tab, setTab] = useState<Tab>("profiles");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** The object, not its id: it stays open when newer decisions push it off the list. */
  const [openDecision, setOpenDecision] = useState<RiskDecision | null>(null);
  const [modal, setModal] = useState<Modal | null>(null);
  const [filtersCollapsed, setFiltersCollapsed] = useState(() => collapsedForDensity(density));
  const [drawerCollapsed, setDrawerCollapsed] = useState(() => collapsedForDensity(density));
  const [drawerWidth, changeDrawerWidth] = useDrawerWidth("risk.drawerWidth");
  useCompactLayout({ setFiltersCollapsed, setDrawerCollapsed });

  // A decision changed its profile's state and the counters.
  const newestId = live.decisions[0]?.decision_id;
  useEffect(() => {
    if (newestId) void refresh();
  }, [newestId, refresh]);

  const visible = sortProfiles(profiles.filter((profile) => matchesFilters(profile, filters)));
  const visibleIds = new Set(visible.map((profile) => profile.profile_id));
  const decisions = isFiltered(filters)
    ? live.decisions.filter((decision) => visibleIds.has(decision.profile_id))
    : live.decisions;
  const selected = profiles.find((profile) => profile.profile_id === selectedId) ?? null;
  const decision =
    live.decisions.find((item) => item.decision_id === openDecision?.decision_id) ?? openDecision;
  const unprotected = profiles.filter((profile) =>
    profile.state.warnings.includes("NO_SIGNAL"),
  ).length;
  const loading = overview.loading || live.loading;
  const failed = overview.error !== null || live.error !== null;
  const toggleDrawer = () => setDrawerCollapsed((value) => !value);

  const reload = () => {
    void refresh(true);
    live.reload();
    reloadStrategyTypes();
  };

  const strategyType = selected && strategyTypes[selected.strategy_id];
  const subject = selected
    ? `${strategyType ?? selected.market_data_provider.toUpperCase()} · ${selected.symbol}`
    : "";

  let drawer: ReactNode;
  if (tab === "profiles" && selected) {
    drawer = (
      <RiskProfileDrawer
        key={selected.profile_id}
        profile={selected}
        collapsed={drawerCollapsed}
        onToggleCollapse={toggleDrawer}
        onEdit={() => setModal("edit")}
        onReset={() => setModal("reset")}
        onResume={() => setModal("resume")}
      />
    );
  } else if (tab === "decisions" && decision) {
    drawer = (
      <RiskDecisionDrawer
        decision={decision}
        profile={profiles.find((profile) => profile.profile_id === decision.profile_id)}
        collapsed={drawerCollapsed}
        onToggleCollapse={toggleDrawer}
      />
    );
  } else {
    drawer = (
      <RiskInsightsDrawer
        subject={tab === "profiles" ? "profile" : "decision"}
        limits={limits}
        metrics={metrics}
        health={health}
        collapsed={drawerCollapsed}
        onToggleCollapse={toggleDrawer}
      />
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <WorkspaceLayout
        ariaLabel="Risk service"
        drawerCollapsed={drawerCollapsed}
        drawerWidth={drawerWidth}
        onDrawerWidthChange={changeDrawerWidth}
        filters={
          <RiskFilters
            filters={filters}
            onChange={setFilters}
            collapsed={filtersCollapsed}
            onToggleCollapse={() => setFiltersCollapsed((value) => !value)}
          />
        }
        main={
          <>
            <PanelHeader
              title="Risk Service"
              description="SSE /decisions/stream — sizing, stops, drawdown, kill switch"
              actions={
                <>
                  <StatusPill tone={streamTone(live.status, failed, loading)}>
                    {streamLabel(live.status, failed, loading)}
                  </StatusPill>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSelectedId(null);
                      setOpenDecision(null);
                      setDrawerCollapsed(false);
                    }}
                  >
                    Global Limits
                  </Button>
                  <Button variant="primary" onClick={() => setModal("create")}>
                    + New Profile
                  </Button>
                  <Button variant="secondary" onClick={reload} disabled={loading}>
                    {loading ? "Refreshing…" : "Refresh"}
                  </Button>
                </>
              }
            />

            {overview.error ? (
              <InlineAlert
                message={
                  profiles.length > 0
                    ? `${sentence(overview.error)} The table shows the last known values.`
                    : overview.error
                }
                onRetry={reload}
              />
            ) : null}
            {health?.status === "DOWN" ? (
              <InlineAlert message={`Risk-service is DOWN: ${health.reasons.join(" · ")}`} />
            ) : null}
            {tab === "decisions" && live.error ? (
              <InlineAlert
                message={`The stored decisions could not be read: ${live.error}`}
                onRetry={live.reload}
              />
            ) : null}
            {unprotected > 0 ? (
              <InlineAlert
                tone="stale"
                message={
                  `${unprotected} ${unprotected === 1 ? "profile has" : "profiles have"} an ` +
                  "open position with NO_SIGNAL — stop-loss and kill switch are inactive until " +
                  "signals resume."
                }
                action={
                  filters.warning === "NO_SIGNAL" ? null : (
                    <Button
                      variant="secondary"
                      className="ml-3"
                      onClick={() => {
                        setFilters({ ...NO_FILTERS, warning: "NO_SIGNAL" });
                        setFiltersCollapsed(false);
                        setTab("profiles");
                      }}
                    >
                      Filter affected
                    </Button>
                  )
                }
              />
            ) : null}

            <RiskKpiStrip profiles={profiles} limits={limits} metrics={metrics} health={health} />

            <div
              role="tablist"
              aria-label="Risk views"
              className="flex shrink-0 border-b border-border px-2"
            >
              <TabButton selected={tab === "profiles"} onClick={() => setTab("profiles")}>
                Risk Profiles ({profiles.length})
              </TabButton>
              <TabButton selected={tab === "decisions"} onClick={() => setTab("decisions")}>
                Live Decisions (SSE)
              </TabButton>
            </div>

            {tab === "profiles" ? (
              <RiskProfilesTable
                profiles={visible}
                total={profiles.length}
                loading={overview.loading}
                strategyTypes={strategyTypes}
                selectedId={selectedId}
                onSelect={(profileId) => {
                  setSelectedId(profileId === selectedId ? null : profileId);
                  setDrawerCollapsed(false);
                }}
              />
            ) : (
              <RiskDecisionsTable
                decisions={decisions}
                total={live.decisions.length}
                loading={live.loading}
                selectedId={decision?.decision_id ?? null}
                onSelect={(item) => {
                  setOpenDecision(item.decision_id === decision?.decision_id ? null : item);
                  setDrawerCollapsed(false);
                }}
              />
            )}
          </>
        }
        drawer={drawer}
      />

      {modal === "create" ? (
        <CreateProfileModal
          takenStrategyIds={new Set(profiles.map((profile) => profile.strategy_id))}
          onClose={() => setModal(null)}
          onCreated={(profile) => {
            setFilters(NO_FILTERS);
            setTab("profiles");
            setSelectedId(profile.profile_id);
            setDrawerCollapsed(false);
            void refresh();
            reloadStrategyTypes();
          }}
        />
      ) : null}
      {modal === "edit" && selected ? (
        <EditRiskParamsModal
          subject={subject}
          profile={selected}
          onClose={() => setModal(null)}
          onSaved={applyProfile}
        />
      ) : null}
      {/* Open until closed: after a 202 the profile is ACTIVE while the note still shows. */}
      {modal === "reset" && selected ? (
        <ResetKillSwitchModal
          subject={subject}
          profile={selected}
          onClose={() => setModal(null)}
          onReset={applyProfile}
        />
      ) : null}
      {modal === "resume" && selected ? (
        <ResumeProfileModal
          subject={subject}
          profile={selected}
          onClose={() => setModal(null)}
          onResumed={applyProfile}
        />
      ) : null}
    </div>
  );
}
