import { useMemo, type ReactNode } from "react";
import { SideDrawer } from "@/components/layout/SideDrawer";
import { Button } from "@/components/ui/Button";
import { CopyId } from "@/components/ui/CopyId";
import { Detail } from "@/components/ui/Detail";
import { ModeBadge } from "@/components/ui/ModeBadge";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { StatusPill } from "@/components/ui/StatusPill";
import { useRiskDecisions } from "@/hooks/useRiskDecisions";
import { EQUITY_DAYS, useRiskEquity } from "@/hooks/useRiskEquity";
import { cn } from "@/lib/cn";
import { count, sentence } from "@/lib/format";
import type { RiskDecision, RiskProfileWithState } from "@/services/riskTypes";
import { EQUITY_CHART_HEIGHT, EquityChart } from "./EquityChart";
import {
  ago,
  limitPercent,
  money,
  narrowTime,
  percent,
  sharePrice,
  shortTime,
  signed,
} from "./format";
import { drawdownLevel, equityChartPoints, heldShares, WARNING_TEXT } from "./model";
import { DecisionPill, LEVEL_TEXT, ProfileStatusPill, ReasonTags, Tag } from "./parts";

const RECENT_DECISIONS = 5;

/** A box above the drawer's sections, for a state that the user should know or act on. */
function Notice({
  tone,
  title,
  trailing,
  action,
  children,
}: {
  tone: "stale" | "error";
  title: ReactNode;
  trailing?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 rounded border px-3 py-2.5 text-sm",
        tone === "error" ? "border-error/50 bg-error/10" : "border-stale/50 bg-stale/10",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        {title}
        {trailing ? (
          <span className="font-mono text-[11px] text-text-muted">{trailing}</span>
        ) : null}
      </div>
      <p>{children}</p>
      {action ? <div className="flex justify-end">{action}</div> : null}
    </div>
  );
}

/** Its warnings, the pause and the kill switch. The kill switch is always shown. */
function StatusSection({
  profile,
  lastSignalAt,
  onReset,
  onResume,
}: {
  profile: RiskProfileWithState;
  lastSignalAt: string | null;
  onReset: () => void;
  onResume: () => void;
}) {
  const { params, state } = profile;
  const now = Date.now();
  return (
    <section aria-label="Status" className="flex flex-col gap-2.5">
      {state.warnings.map((warning) => (
        <Notice
          key={warning}
          tone="stale"
          title={<StatusPill tone="stale">{warning}</StatusPill>}
          trailing={
            warning === "NO_SIGNAL" && lastSignalAt
              ? `Last signal: ${ago(lastSignalAt, now)}`
              : null
          }
        >
          {WARNING_TEXT[warning]}
        </Notice>
      ))}
      {profile.status === "PAUSED" ? (
        <Notice
          tone="stale"
          title={<StatusPill tone="stale">PAUSED</StatusPill>}
          trailing={shortTime(profile.paused_at, now)}
          action={
            <Button variant="primary" className="px-2 py-1" onClick={onResume}>
              Resume
            </Button>
          }
        >
          {sentence(profile.paused_reason ?? "Its open trades did not match its orders")}{" "}
          Nothing is bought until it is resumed. Sells and closes still go.
        </Notice>
      ) : null}
      {profile.status === "KILLED" ? (
        <Notice
          tone="error"
          title={<StatusPill tone="error">KILL SWITCH ON</StatusPill>}
          trailing={shortTime(profile.killed_at, now)}
          action={
            <Button variant="danger" className="px-2 py-1" onClick={onReset}>
              Reset kill switch
            </Button>
          }
        >
          {sentence(profile.killed_reason ?? "The drawdown reached the hard limit")} Every
          signal is rejected until a manual reset.
        </Notice>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded border border-border bg-surface-alt px-3 py-2">
          <div>
            <p className="text-sm font-medium">Kill switch</p>
            <p className="font-mono text-[10px] text-text-muted">
              {percent(state.drawdown)} of the {limitPercent(params.hard)} hard limit
            </p>
          </div>
          <Tag className="shrink-0">NOT TRIGGERED</Tag>
        </div>
      )}
    </section>
  );
}

function ChartText({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex items-center justify-center rounded border border-border bg-surface-alt px-4 text-center text-sm text-text-muted"
      style={{ height: EQUITY_CHART_HEIGHT }}
    >
      {children}
    </div>
  );
}

function EquitySection({ profile }: { profile: RiskProfileWithState }) {
  const { params, state, currency } = profile;
  const capital = Number(profile.capital);
  const { points, failed } = useRiskEquity(profile.profile_id, state.last_bar);
  const chartPoints = useMemo(
    () => points && equityChartPoints(points, capital, state.last_bar, state.paper_equity),
    [points, capital, state.last_bar, state.paper_equity],
  );
  const peak = state.peak_equity * capital;
  return (
    <section aria-label="Paper equity">
      <SectionTitle
        trailing={
          <span className="font-mono text-[10px] text-text-muted">
            {EQUITY_DAYS} d · peak {money(peak, currency)}
          </span>
        }
      >
        Paper equity
      </SectionTitle>
      {!chartPoints ? (
        <ChartText>{failed ? "The paper equity could not be read." : "Loading…"}</ChartText>
      ) : chartPoints.length < 2 ? (
        <ChartText>
          {chartPoints.length === 0
            ? `No bars in the last ${EQUITY_DAYS} days.`
            : "One bar so far. The chart starts with the second one."}
        </ChartText>
      ) : (
        <EquityChart
          points={chartPoints}
          peak={peak}
          soft={params.soft}
          hard={params.hard}
          level={drawdownLevel(profile)}
          currency={currency}
        />
      )}
    </section>
  );
}

/** A small text after a value. */
function Note({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("ml-1.5 text-[10px] font-normal text-text-muted", className)}>
      {children}
    </span>
  );
}

function VitalsSection({ profile }: { profile: RiskProfileWithState }) {
  const { params, state, currency } = profile;
  const capital = Number(profile.capital);
  const level = drawdownLevel(profile);
  const held = heldShares(profile);
  const stop = limitPercent(params.stop);
  return (
    <section aria-label="Risk vitals">
      <SectionTitle>Risk vitals</SectionTitle>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
        <Detail
          label="Paper equity"
          value={money(state.paper_equity * capital, currency)}
          mono
        />
        <Detail label="Peak" value={money(state.peak_equity * capital, currency)} mono />
        <Detail
          label="Drawdown"
          value={
            <>
              {percent(state.drawdown)}
              {level === "ok" ? null : <Note className={LEVEL_TEXT[level]}>{level} hit</Note>}
            </>
          }
          valueClassName={level === "ok" ? undefined : LEVEL_TEXT[level]}
          mono
        />
        <Detail
          label="Volatility (annualized)"
          value={
            state.volatility == null ? (
              <>
                —
                <Note className="text-stale">
                  {state.volatility_returns} / {params.vol_window} bars
                </Note>
              </>
            ) : (
              <>
                {percent(state.volatility)}
                <Note className="text-live">Ready</Note>
              </>
            )
          }
          mono
        />
        <Detail
          label="Stop reference"
          value={
            <span
              title={
                state.stop_reference == null
                  ? undefined
                  : `Stops when a bar closes below ${sharePrice(state.stop_reference * (1 - params.stop), currency)}`
              }
            >
              {state.stop_reference == null ? "—" : sharePrice(state.stop_reference, currency)}
              <Note>{params.trailing ? `trail ${stop}` : `fixed ${stop}`}</Note>
            </span>
          }
          mono
        />
        <Detail
          label="Capital & lot"
          value={
            <>
              {money(capital, currency, Number.isInteger(capital) ? 0 : 2)}
              <Note>lot {count(profile.lot)}</Note>
            </>
          }
          mono
        />
        <Detail
          label="Position"
          value={
            held === state.target_quantity ? (
              <>
                {count(held)}
                <Note>{percent(state.fraction)}</Note>
              </>
            ) : (
              <>
                {count(held)}
                <Note className="text-stale">target {count(state.target_quantity)}</Note>
              </>
            )
          }
          valueClassName={held === state.target_quantity ? undefined : "text-stale"}
          mono
        />
        <Detail label="Mode" value={<ModeBadge mode={profile.execution_mode} />} />
      </div>
    </section>
  );
}

function RecentDecisions({
  decisions,
  loading,
  error,
}: {
  decisions: RiskDecision[];
  loading: boolean;
  error: string | null;
}) {
  const now = Date.now();
  return (
    <section aria-label="Recent decisions">
      <SectionTitle
        trailing={
          <span className="font-mono text-[10px] text-text-muted">last {RECENT_DECISIONS}</span>
        }
      >
        Recent decisions
      </SectionTitle>
      {decisions.length === 0 ? (
        <p className={cn("text-sm", error ? "text-error" : "text-text-muted")}>
          {error ?? (loading ? "Loading…" : "No decisions yet.")}
        </p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-[repeat(4,auto)_minmax(0,1fr)] gap-x-1.5 p-0">
          {decisions.map((decision) => (
            <li
              key={decision.decision_id}
              className="col-span-full grid grid-cols-subgrid items-center border-t border-border py-1 text-sm first:border-t-0"
            >
              <span
                className="font-mono text-[10px] tabular-nums text-text-muted"
                title={shortTime(decision.emitted_at, now)}
              >
                {narrowTime(decision.emitted_at, now)}
              </span>
              <DecisionPill decision={decision.decision} />
              <span>{decision.action}</span>
              <span className="text-right font-mono tabular-nums">
                {signed(decision.order_quantity)}
              </span>
              <span className="flex min-w-0 justify-end">
                <ReasonTags reasons={decision.reasons} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function RiskProfileDrawer({
  profile,
  collapsed,
  onToggleCollapse,
  onEdit,
  onReset,
  onResume,
}: {
  profile: RiskProfileWithState;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onEdit: () => void;
  onReset: () => void;
  onResume: () => void;
}) {
  const recent = useRiskDecisions(RECENT_DECISIONS, profile.profile_id);
  const name = `${profile.symbol} · ${profile.market_data_provider.toUpperCase()}`;
  return (
    <SideDrawer
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      collapsedLabel={name}
      ariaLabel="Selected risk profile"
      title={name}
      subtitle={
        <span className="flex items-center gap-1.5">
          profile_id <CopyId id={profile.profile_id} />
        </span>
      }
      trailing={
        <>
          <ProfileStatusPill status={profile.status} />
          <Button variant="secondary" className="px-2 py-1" onClick={onEdit}>
            Edit
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5 px-4 py-3.5">
        <StatusSection
          profile={profile}
          lastSignalAt={recent.decisions[0]?.signal_received_at ?? null}
          onReset={onReset}
          onResume={onResume}
        />
        <EquitySection profile={profile} />
        <VitalsSection profile={profile} />
        <RecentDecisions
          decisions={recent.decisions}
          loading={recent.loading}
          error={recent.error}
        />
      </div>
    </SideDrawer>
  );
}
