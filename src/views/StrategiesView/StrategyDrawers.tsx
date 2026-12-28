import { useEffect, useState } from "react";
import { SideDrawer } from "@/components/layout/SideDrawer";
import { RISK_PARAM_FIELDS } from "@/components/risk/riskParams";
import { ApiMap } from "@/components/ui/ApiMap";
import { Button } from "@/components/ui/Button";
import { Detail } from "@/components/ui/Detail";
import { KeyValueRow } from "@/components/ui/KeyValueRow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { StatusPill } from "@/components/ui/StatusPill";
import { cn } from "@/lib/cn";
import { clock, count, latency, price } from "@/lib/format";
import { shortId } from "@/lib/shortId";
import type { RiskProfile } from "@/services/riskTypes";
import { fetchStrategySignals, fetchStrategyState } from "@/services/strategyService";
import type { StrategySignal } from "@/services/strategyTypes";
import {
  BOOK_NAMES,
  CATALOG,
  HEALTH,
  METRICS,
  type Strategy,
  type StrategyRuntime,
  type StrategyType,
} from "./data";
import { StateText, WarmupBar } from "./parts";
import { CandleChart } from "./CandleChart";

function RiskProfileSection({
  profile,
  onEdit,
}: {
  profile: RiskProfile;
  onEdit: () => void;
}) {
  return (
    <section aria-label="Risk profile">
      <SectionTitle
        trailing={
          <Button variant="secondary" className="px-2 py-0.5 text-[11px]" onClick={onEdit}>
            Edit
          </Button>
        }
      >
        Risk profile
      </SectionTitle>
      <div className="grid grid-cols-3 gap-3">
        {RISK_PARAM_FIELDS.map((field) => (
          <Detail
            key={field.name}
            label={field.name}
            value={String(profile.params[field.name])}
            mono
          />
        ))}
      </div>
      <p className="mt-2 text-[11px] text-text-muted">
        Only risk params can change. They apply from the next signal; capital, lot, mode
        and book stay as registered.
      </p>
    </section>
  );
}

function PausedSection({
  profile,
  onResume,
}: {
  profile: RiskProfile;
  onResume: () => void;
}) {
  return (
    <section aria-label="Paused">
      <SectionTitle
        trailing={
          <Button variant="primary" className="px-2 py-0.5 text-[11px]" onClick={onResume}>
            Resume
          </Button>
        }
      >
        Paused
      </SectionTitle>
      <div className="flex flex-col gap-1.5 rounded border border-stale/50 bg-stale/10 px-3 py-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <StatusPill tone="stale">PAUSED</StatusPill>
          <span className="font-mono text-[11px] text-text-muted">
            {profile.paused_at ? clock(profile.paused_at) : "—"}
          </span>
        </div>
        <p className="text-stale">
          {profile.paused_reason ?? "Its open trades did not match its orders."}
        </p>
        <p className="text-[11px] text-text-muted">
          Risk-service buys nothing for this strategy until it is resumed. Sells and closes
          still go.
        </p>
      </div>
    </section>
  );
}

function KillSwitchSection({
  profile,
  onReset,
}: {
  profile: RiskProfile;
  onReset: () => void;
}) {
  return (
    <section aria-label="Kill switch">
      <SectionTitle
        trailing={
          <Button variant="danger" className="px-2 py-0.5 text-[11px]" onClick={onReset}>
            Reset kill switch
          </Button>
        }
      >
        Kill switch
      </SectionTitle>
      <div className="flex flex-col gap-1.5 rounded border border-error/50 bg-error/10 px-3 py-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <StatusPill tone="error">KILLED</StatusPill>
          <span className="font-mono text-[11px] text-text-muted">
            {profile.killed_at ? clock(profile.killed_at) : "—"}
          </span>
        </div>
        <p className="text-error">{profile.killed_reason ?? "Drawdown reached the hard limit."}</p>
        <p className="text-[11px] text-text-muted">
          Risk-service rejects every signal of this strategy and opens nothing until a
          manual reset.
        </p>
      </div>
    </section>
  );
}

function PositionSection({
  strategy,
  runtime,
  signals,
}: {
  strategy: Strategy;
  runtime: StrategyRuntime;
  signals: StrategySignal[];
}) {
  const lastChange = signals.find((item) => item.state_changed);
  const warmed = Math.min(runtime.bars_processed, runtime.warmup_bars);
  const minutesLeft = Math.round(
    (runtime.warmup_remaining * strategy.bar_interval_seconds) / 60,
  );

  return (
    <section aria-label="Position state">
      <SectionTitle
        trailing={
          <span className="font-mono text-[10px] text-text-muted">GET /state</span>
        }
      >
        Position state
      </SectionTitle>
      <div className="flex flex-col gap-2.5 rounded border border-border bg-surface-alt px-3 py-2.5">
        <div className="flex items-end justify-between gap-3">
          <StateText state={runtime.state} className="text-xl leading-none" />
          <span className="font-mono text-[11px] text-text-muted">
            reason: {runtime.reason ?? "—"}
          </span>
        </div>
        <p className="text-sm text-text-muted">
          {runtime.state === "WAIT"
            ? `Needs ${runtime.warmup_remaining} more closed bars (≈ ${minutesLeft} min) before the first signal.`
            : lastChange
              ? `${lastChange.previous_state} → ${lastChange.state} at ${clock(lastChange.timestamp)} · ${price(lastChange.price)} · bar #${lastChange.bar_index}`
              : "No state change in the recent signals."}
        </p>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] text-text-muted">
            <span>Warm-up</span>
            <span className="font-mono tabular-nums">
              {warmed} / {runtime.warmup_bars} bars
            </span>
          </div>
          <WarmupBar processed={warmed} total={runtime.warmup_bars} />
        </div>
      </div>
    </section>
  );
}

function IndicatorsSection({
  strategy,
  runtime,
}: {
  strategy: Strategy;
  runtime: StrategyRuntime;
}) {
  const entries = Object.entries(runtime.indicators);
  return (
    <section aria-label="Indicators">
      <SectionTitle>Indicators</SectionTitle>
      {entries.length === 0 ? (
        <div className="rounded border border-dashed border-border px-3 py-2.5 text-sm text-text-muted">
          Not ready. {strategy.type} reads its first value after{" "}
          {runtime.warmup_bars} closes ({warmupRule(strategy)}).
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {entries.map(([name, value]) => (
            <Detail key={name} label={name} value={price(value)} mono />
          ))}
        </div>
      )}
    </section>
  );
}

function warmupRule(strategy: Strategy): string {
  return CATALOG.find((entry) => entry.type === strategy.type)?.warmup ?? "";
}

function ParametersSection({
  strategy,
  runtime,
  onEdit,
  onReplay,
}: {
  strategy: Strategy;
  runtime: StrategyRuntime;
  onEdit: () => void;
  onReplay: () => void;
}) {
  const lockedLong = strategy.execution_mode === "LIVE" && runtime.state === "LONG";
  return (
    <section aria-label="Parameters">
      <SectionTitle
        trailing={
          <div className="flex gap-1.5">
            <Button variant="secondary" className="px-2 py-0.5 text-[11px]" onClick={onEdit}>
              Edit
            </Button>
            <Button variant="secondary" className="px-2 py-0.5 text-[11px]" onClick={onReplay}>
              Replay
            </Button>
          </div>
        }
      >
        Parameters
      </SectionTitle>
      <div className="grid grid-cols-3 gap-3">
        {Object.entries(strategy.params).map(([name, value]) => (
          <Detail key={name} label={name} value={String(value)} mono />
        ))}
      </div>
      <p className={cn("mt-2 text-[11px]", lockedLong ? "text-stale" : "text-text-muted")}>
        {lockedLong
          ? "Locked while LIVE and LONG (PUT and DELETE return 409). Pause still works and keeps the position open."
          : "Saving new params discards the instance: state returns to WAIT and warm-up restarts."}
      </p>
    </section>
  );
}

function ExecutionSection({ strategy }: { strategy: Strategy }) {
  const live = strategy.execution_mode === "LIVE";
  return (
    <section aria-label="Execution">
      <SectionTitle>Execution</SectionTitle>
      <div className="grid grid-cols-3 gap-3">
        <Detail
          label="Mode"
          value={strategy.execution_mode}
          valueClassName={live ? "text-up" : undefined}
        />
        <Detail
          label="Book"
          value={strategy.book_id ? (BOOK_NAMES[strategy.book_id] ?? shortId(strategy.book_id)) : "—"}
        />
        <Detail label="Quantity" value={strategy.quantity ?? "—"} mono />
        <Detail label="Provider" value={strategy.market_data_provider} />
        <Detail label="Asset class" value={strategy.asset_class} />
        <Detail label="Currency" value={strategy.currency} />
      </div>
      <p className="mt-2 text-[11px] text-text-muted">
        {live
          ? "Entry sends OPEN_TRADE and exit sends CLOSE_TRADE to trade-action."
          : "Entry and exit are logged only. No orders are sent."}
      </p>
    </section>
  );
}

function actionFor(item: StrategySignal): string | null {
  if (item.state === "LONG" && item.previous_state !== "LONG") return "OPEN_TRADE";
  if (item.previous_state === "LONG" && item.state === "FLAT") return "CLOSE_TRADE";
  return null;
}

function RecentSignalsSection({
  strategy,
  signals,
}: {
  strategy: Strategy;
  signals: StrategySignal[];
}) {
  const live = strategy.execution_mode === "LIVE";
  return (
    <section aria-label="Recent signals">
      <SectionTitle
        trailing={
          <span className="font-mono text-[10px] text-text-muted">GET /signals</span>
        }
      >
        Recent signals
      </SectionTitle>
      {signals.length === 0 ? (
        <p className="m-0 text-sm text-text-muted">No signals yet.</p>
      ) : (
      <ul className="m-0 flex list-none flex-col overflow-hidden rounded border border-border p-0">
        {signals.map((item) => (
          <li
            key={item.signal_id}
            className={cn(
              "flex items-center justify-between gap-2 border-t border-border px-2.5 py-1.5 first:border-t-0",
              item.state_changed && "bg-surface-alt",
            )}
          >
            <span className="font-mono text-[11px] tabular-nums text-text-muted">
              {clock(item.timestamp)}
            </span>
            <span className="flex flex-1 items-center gap-1.5 text-sm">
              {item.state_changed ? (
                <>
                  <StateText state={item.previous_state} />
                  <span className="text-text-muted">→</span>
                  <StateText state={item.state} />
                  {actionFor(item) ? (
                    <span className="rounded bg-bg px-1 font-mono text-[10px] text-text-muted">
                      {actionFor(item)}
                      {live ? "" : " · paper"}
                    </span>
                  ) : null}
                </>
              ) : (
                <StateText state={item.state} className="font-normal" />
              )}
            </span>
            <span className="font-mono text-sm tabular-nums">{price(item.price)}</span>
          </li>
        ))}
      </ul>
      )}
    </section>
  );
}

export function SelectedStrategyDrawer({
  strategy,
  collapsed,
  onToggleCollapse,
  onEdit,
  onReplay,
  riskProfile,
  onResetKillSwitch,
  onResumeProfile,
  onEditRiskProfile,
}: {
  strategy: Strategy;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onEdit: () => void;
  onReplay: () => void;
  riskProfile: RiskProfile | null;
  onResetKillSwitch: () => void;
  onResumeProfile: () => void;
  onEditRiskProfile: () => void;
}) {
  const killed = riskProfile?.status === "KILLED";
  const paused = riskProfile?.status === "PAUSED";
  const [runtime, setRuntime] = useState<StrategyRuntime>(() => ({
    strategy_id: strategy.strategy_id,
    type: strategy.type,
    status: strategy.status,
    state: "WAIT",
    reason: "warming_up",
    bars_processed: 0,
    warmup_bars: 1,
    warmup_remaining: 1,
    indicators: {},
  }));
  const [signals, setSignals] = useState<StrategySignal[]>([]);

  useEffect(() => {
    let active = true;
    const load = () => {
      void fetchStrategySignals(strategy.strategy_id, 50)
        .then((items) => {
          if (active) setSignals(items);
        })
        .catch(() => {
          if (active) setSignals([]);
        });
      void fetchStrategyState(strategy.strategy_id)
        .then((state) => {
          if (!active || state.status === "DELETED") return;
          setRuntime({
            strategy_id: state.strategy_id,
            type: state.type as StrategyType,
            status: state.status,
            state: state.state,
            reason: state.reason,
            bars_processed: state.bars_processed,
            warmup_bars: state.warmup_bars,
            warmup_remaining: state.warmup_remaining,
            indicators: state.indicators,
          });
        })
        .catch(() => {});
    };
    load();
    const timer = window.setInterval(load, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [strategy.strategy_id, strategy.status, strategy.type]);

  return (
    <SideDrawer
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      collapsedLabel={`${strategy.type} · ${strategy.symbol}`}
      ariaLabel="Selected strategy"
      title={`${strategy.type} · ${strategy.symbol}`}
      subtitle={`${shortId(strategy.strategy_id)} · ${strategy.execution_mode} · ${strategy.bar_interval_seconds}s bars`}
      trailing={
        <div className="flex items-center gap-1.5">
          {killed ? <StatusPill tone="error">KILLED</StatusPill> : null}
          {paused ? <StatusPill tone="stale">PAUSED</StatusPill> : null}
          <StatusPill tone={strategy.status === "ACTIVE" ? "live" : "stale"}>
            {strategy.status}
          </StatusPill>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5 px-4 py-3.5">
        {killed && riskProfile ? (
          <KillSwitchSection profile={riskProfile} onReset={onResetKillSwitch} />
        ) : null}
        {paused && riskProfile ? (
          <PausedSection profile={riskProfile} onResume={onResumeProfile} />
        ) : null}
        <CandleChart strategy={strategy} />
        <PositionSection strategy={strategy} runtime={runtime} signals={signals} />
        <IndicatorsSection strategy={strategy} runtime={runtime} />
        <div className="h-px bg-border" />
        <ParametersSection
          strategy={strategy}
          runtime={runtime}
          onEdit={onEdit}
          onReplay={onReplay}
        />
        <ExecutionSection strategy={strategy} />
        {riskProfile ? (
          <RiskProfileSection profile={riskProfile} onEdit={onEditRiskProfile} />
        ) : null}
        <div className="h-px bg-border" />
        <RecentSignalsSection strategy={strategy} signals={signals} />
      </div>
    </SideDrawer>
  );
}

const SERVICE_API_MAP = [
  "GET  /health · /metrics · /catalog",
  "GET  POST  /strategies",
  "GET  PUT  DELETE  /strategies/{id}",
  "GET  /strategies/{id}/state",
  "POST /strategies/{id}/replay · /replay",
  "GET  /signals · /signals/latest",
  "GET  /bars",
  "GET  /signals/stream  (SSE)",
];

export function ServiceInfoDrawer({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  return (
    <SideDrawer
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      collapsedLabel="Strategy service"
      ariaLabel="Strategy service info"
      title="Strategy service"
      subtitle="strategy-service :8009 · select a row for its state"
      trailing={<StatusPill tone="live">{HEALTH.status}</StatusPill>}
    >
      <div className="flex flex-col gap-3.5 px-4 py-3.5">
        <section aria-label="What this means">
          <SectionTitle>What this means</SectionTitle>
          <p className="rounded border border-accent/50 bg-accent/10 px-3 py-2.5 text-sm leading-relaxed">
            Each strategy reads closed bars for one symbol and keeps a position
            state: <b>WAIT</b> while warming up, <b>FLAT</b> out of the market,{" "}
            <b>LONG</b> while holding. LIVE strategies send trades to Trade
            Action. PAPER strategies only log them.
          </p>
        </section>

        <section aria-label="Technical vitals">
          <SectionTitle
            trailing={
              <span className="font-mono text-[10px] text-text-muted">GET /health</span>
            }
          >
            Technical vitals
          </SectionTitle>
          <div className="flex flex-col gap-1.5 rounded border border-border bg-surface-alt px-3 py-2.5">
            <KeyValueRow
              label="Market data stream"
              value={HEALTH.market_data_connection}
              valueClassName="text-live"
            />
            <KeyValueRow
              label="Quotes accepted / rejected"
              value={`${count(HEALTH.accepted)} / ${count(HEALTH.rejected_quotes)}`}
            />
            <KeyValueRow
              label="Persistence queue · dropped"
              value={`${HEALTH.persistence_queue_depth} · ${HEALTH.persistence_dropped}`}
            />
            <KeyValueRow
              label="Execution queue · errors"
              value={`${HEALTH.execution_queue_depth} · ${HEALTH.execution_errors}`}
            />
          </div>
        </section>

        <section aria-label="Latency">
          <SectionTitle
            trailing={
              <span className="font-mono text-[10px] text-text-muted">
                GET /metrics · last {count(METRICS.window)}
              </span>
            }
          >
            Latency
          </SectionTitle>
          <table className="w-full border-collapse overflow-hidden rounded border border-border text-sm">
            <thead className="bg-surface-alt text-[11px] text-text-muted">
              <tr>
                <th className="px-2.5 py-1 text-left font-medium"> </th>
                <th className="px-2 py-1 text-right font-medium">p50</th>
                <th className="px-2 py-1 text-right font-medium">p95</th>
                <th className="px-2.5 py-1 text-right font-medium">p99</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {(
                [
                  ["Strategy update", METRICS.strategy_update],
                  ["Quote → signal", METRICS.quote_to_signal],
                ] as const
              ).map(([label, summary]) => (
                <tr key={label} className="border-t border-border">
                  <td className="px-2.5 py-1.5 font-sans text-text-muted">{label}</td>
                  <td className="px-2 py-1.5 text-right">{latency(summary.p50_ms)}</td>
                  <td className="px-2 py-1.5 text-right">{latency(summary.p95_ms)}</td>
                  <td className="px-2.5 py-1.5 text-right">{latency(summary.p99_ms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-label="Catalog">
          <SectionTitle
            trailing={
              <span className="font-mono text-[10px] text-text-muted">GET /catalog</span>
            }
          >
            Catalog · {CATALOG.length} types
          </SectionTitle>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {CATALOG.map((entry) => (
              <li
                key={entry.type}
                className="rounded border border-border bg-surface-alt px-2.5 py-1.5"
              >
                <p className="font-mono text-[11px] font-semibold">{entry.type}</p>
                <p className="truncate text-[11px] text-text-muted" title={entry.description}>
                  {entry.description}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="API map">
          <SectionTitle>API map</SectionTitle>
          <ApiMap lines={SERVICE_API_MAP} />
        </section>
      </div>
    </SideDrawer>
  );
}
