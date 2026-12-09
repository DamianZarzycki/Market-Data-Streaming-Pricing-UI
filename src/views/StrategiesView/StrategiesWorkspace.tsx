import type { ReactNode } from "react";
import { MetricStrip } from "@/components/layout/MetricStrip";
import { PanelHeader } from "@/components/layout/PanelHeader";
import { WorkspaceLayout } from "@/components/layout/WorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { StatusPill } from "@/components/ui/StatusPill";
import { useLatestSignals } from "@/hooks/useLatestSignals";
import { cn } from "@/lib/cn";
import {
  HEALTH,
  LATEST,
  METRICS,
  RUNTIME,
  type Strategy,
} from "./data";
import { clock, count, latency, paramsSummary, price } from "./format";
import { ModeBadge, StateCell } from "./parts";
import { RecentSignalsPanel } from "./RecentSignalsPanel";

function StrategiesToolbar({ onCreate }: { onCreate: () => void }) {
  return (
    <div
      className="flex flex-wrap items-center gap-4 rounded border border-border bg-surface px-3 py-2"
      role="region"
      aria-label="Strategies toolbar"
    >
      <Button variant="primary" onClick={onCreate}>
        + New strategy
      </Button>

      <Field label="Type" orientation="horizontal">
        <Select defaultValue="ALL" aria-label="Filter by strategy type">
          <option value="ALL">All types</option>
        </Select>
      </Field>

      <Field label="Mode" orientation="horizontal">
        <Select defaultValue="ALL" aria-label="Filter by execution mode">
          <option value="ALL">All modes</option>
        </Select>
      </Field>

      <Field label="Status" orientation="horizontal">
        <Select defaultValue="ALL" aria-label="Filter by status">
          <option value="ALL">All statuses</option>
        </Select>
      </Field>

      <Field label="Search" orientation="horizontal" className="min-w-[14rem] flex-1">
        <input
          type="search"
          placeholder="Symbol or strategy ID…"
          aria-label="Search strategies"
          readOnly
          className="min-w-0 flex-1 rounded border border-border bg-surface-alt px-2.5 py-1.5 text-sm text-text placeholder:text-text-muted"
        />
      </Field>
    </div>
  );
}

function StrategiesSummary({ strategies }: { strategies: Strategy[] }) {
  const active = strategies.filter((item) => item.status === "ACTIVE").length;
  const paused = strategies.length - active;
  const long = strategies.filter((item) => RUNTIME[item.strategy_id]?.state === "LONG");
  const liveLong = long.filter((item) => item.execution_mode === "LIVE").length;
  const warming = strategies.filter((item) => RUNTIME[item.strategy_id]?.state === "WAIT").length;

  return (
    <MetricStrip
      ariaLabel="Strategy summary"
      columnsClassName="grid-cols-6"
      items={[
        { label: "Strategies", value: `${active} active · ${paused} paused` },
        {
          label: "Long",
          value: `${long.length} (${liveLong} LIVE)`,
          className: "text-positive",
        },
        { label: "Warming up", value: String(warming), className: "text-stale" },
        { label: "Signals published", value: count(METRICS.signals_published) },
        { label: "Quote → signal p95", value: latency(METRICS.quote_to_signal.p95_ms) },
        {
          label: "Market data",
          value: HEALTH.market_data_connection,
          className: "text-live",
        },
      ]}
    />
  );
}

interface RowActions {
  onSelect: (strategyId: string) => void;
  onEdit: (strategy: Strategy) => void;
  onDelete: (strategy: Strategy) => void;
  onToggleStatus: (strategy: Strategy) => void;
}

function StrategiesTable({
  strategies,
  selectedId,
  actions,
}: {
  strategies: Strategy[];
  selectedId: string | null;
  actions: RowActions;
}) {
  const cellPad = "px-2.5 py-2";
  return (
    <div className="scrollbar-none min-h-0 flex-1 overflow-auto">
      <table className="w-full border-collapse text-base">
        <thead className="sticky top-0 z-10 bg-surface-alt">
          <tr className="text-left text-sm text-text-muted">
            <Th className={cellPad}>Strategy</Th>
            <Th className={cellPad}>Symbol</Th>
            <Th className={cellPad}>Mode</Th>
            <Th className={cellPad}>Status</Th>
            <Th className={cellPad}>State</Th>
            <Th className={cellPad}>Last bar</Th>
            <Th className={cn(cellPad, "text-right")}>Price</Th>
            <Th className={cn(cellPad, "sticky right-0 bg-surface-alt text-right")}>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {strategies.map((strategy) => (
            <StrategyRow
              key={strategy.strategy_id}
              strategy={strategy}
              selected={strategy.strategy_id === selectedId}
              cellPad={cellPad}
              actions={actions}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StrategyRow({
  strategy,
  selected,
  cellPad,
  actions,
}: {
  strategy: Strategy;
  selected: boolean;
  cellPad: string;
  actions: RowActions;
}) {
  const runtime = RUNTIME[strategy.strategy_id] ?? {
    strategy_id: strategy.strategy_id,
    type: strategy.type,
    status: strategy.status,
    state: "WAIT" as const,
    reason: "warming_up",
    bars_processed: 0,
    warmup_bars: 1,
    warmup_remaining: 1,
    indicators: {},
  };
  const latest = LATEST[strategy.strategy_id];
  const lockedLong = strategy.execution_mode === "LIVE" && runtime.state === "LONG";
  const muted = selected ? "text-text/80" : "text-text-muted";

  return (
    <tr
      className={cn(
        "cursor-pointer border-t border-border",
        selected
          ? "bg-accent/20 text-text ring-1 ring-inset ring-accent"
          : "hover:bg-surface-alt/80",
      )}
      onClick={() => actions.onSelect(strategy.strategy_id)}
    >
      <Td className={cellPad}>
        <span className="font-semibold">{strategy.type}</span>
        <span className={cn("ml-2 font-mono text-[11px]", muted)}>
          {paramsSummary(strategy.params)}
        </span>
      </Td>
      <Td className={cellPad}>
        <span className="font-semibold">{strategy.symbol}</span>
        <span className={cn("ml-2 font-mono text-[11px]", muted)}>
          {strategy.bar_interval_seconds}s
        </span>
      </Td>
      <Td className={cellPad}>
        <ModeBadge mode={strategy.execution_mode} />
      </Td>
      <Td className={cellPad}>
        <StatusPill tone={strategy.status === "ACTIVE" ? "live" : "stale"}>
          {strategy.status}
        </StatusPill>
      </Td>
      <Td className={cellPad}>
        <StateCell runtime={runtime} />
      </Td>
      <Td className={cn(cellPad, "font-mono text-sm tabular-nums", muted)}>
        {clock(latest?.timestamp)}
      </Td>
      <Td className={cn(cellPad, "text-right font-mono tabular-nums")}>
        {price(latest?.price)}
      </Td>
      <Td
        className={cn(
          cellPad,
          "sticky right-0 text-right",
          selected ? "bg-accent/20" : "bg-surface",
        )}
      >
        <div className="inline-flex gap-2" onClick={(event) => event.stopPropagation()}>
          <Button
            variant="secondary"
            className="px-2 py-1 text-sm"
            onClick={() => actions.onToggleStatus(strategy)}
          >
            {strategy.status === "ACTIVE" ? "Pause" : "Resume"}
          </Button>
          <Button
            variant="secondary"
            className="px-2 py-1 text-sm"
            onClick={() => actions.onEdit(strategy)}
          >
            Edit
          </Button>
          <Button
            variant="danger"
            className="px-2 py-1 text-sm"
            disabled={lockedLong}
            title={lockedLong ? "409 · LIVE strategy is LONG" : undefined}
            onClick={() => actions.onDelete(strategy)}
          >
            Delete
          </Button>
        </div>
      </Td>
    </tr>
  );
}

function Th({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <th className={cn("text-sm font-semibold uppercase tracking-[0.03em]", className)}>
      {children}
    </th>
  );
}

function Td({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cn("align-middle whitespace-nowrap", className)}>{children}</td>;
}

export function StrategiesWorkspace({
  strategies,
  selectedId,
  drawer,
  drawerCollapsed,
  drawerWidth,
  onDrawerWidthChange,
  onCreate,
  actions,
}: {
  strategies: Strategy[];
  selectedId: string | null;
  drawer: ReactNode;
  drawerCollapsed: boolean;
  drawerWidth: number;
  onDrawerWidthChange: (width: number) => void;
  onCreate: () => void;
  actions: RowActions;
}) {
  const { signals, status } = useLatestSignals();

  return (
    <WorkspaceLayout
      ariaLabel="Strategy service"
      plainMain
      drawerCollapsed={drawerCollapsed}
      drawerWidth={drawerWidth}
      onDrawerWidthChange={onDrawerWidthChange}
      filters={<StrategiesToolbar onCreate={onCreate} />}
      main={
        <>
          <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded border border-border bg-surface">
            <PanelHeader
              title="Strategies"
              description="Catalog strategies run on every closed bar · WAIT / FLAT / LONG · PAPER logs, LIVE trades"
              actions={
                <>
                  <Button variant="secondary">Refresh</Button>
                  <StatusPill tone="live" title="GET /health">
                    GET /health UP
                  </StatusPill>
                </>
              }
            />
            <StrategiesSummary strategies={strategies} />
            <StrategiesTable
              strategies={strategies}
              selectedId={selectedId}
              actions={actions}
            />
          </section>
          <RecentSignalsPanel
            signals={signals}
            strategies={strategies}
            status={status}
            onSelect={actions.onSelect}
          />
        </>
      }
      drawer={drawer}
    />
  );
}
