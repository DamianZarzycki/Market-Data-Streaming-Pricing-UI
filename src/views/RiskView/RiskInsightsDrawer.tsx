import { SideDrawer } from "@/components/layout/SideDrawer";
import { ApiMap } from "@/components/ui/ApiMap";
import { KeyValueRow } from "@/components/ui/KeyValueRow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { count } from "@/lib/format";
import type {
  RiskHealth,
  RiskLimit,
  RiskLimits,
  RiskMetrics,
  RiskStreamConnection,
} from "@/services/riskTypes";
import { limitPercent, shortTime } from "./format";
import { rejectionBars } from "./model";
import { Card } from "./parts";

const API_LINES = [
  "GET  POST  /profiles",
  "PUT  /profiles/{id}",
  "POST /profiles/{id}/kill-switch/reset",
  "POST /profiles/{id}/resume",
  "GET  /profiles/{id}/equity",
  "GET  /decisions · /decisions/stream  (SSE)",
  "GET  /limits · /metrics · /health",
];

function LimitsSection({ limits }: { limits: RiskLimits | null }) {
  const source = (limit: RiskLimit) =>
    limit.updated_by
      ? `Set by ${limit.updated_by}, ${shortTime(limit.updated_at, Date.now())}`
      : "From the service's settings";
  const row = (label: string, limit: RiskLimit, text: string) => (
    <KeyValueRow label={label} value={<span title={source(limit)}>{text}</span>} />
  );
  return (
    <section aria-label="Global limits">
      <SectionTitle
        trailing={<span className="font-mono text-[10px] text-text-muted">all profiles</span>}
      >
        Global limits
      </SectionTitle>
      <Card>
        {limits ? (
          <>
            {row(
              "GROSS_EXPOSURE",
              limits.gross_exposure,
              `${limits.gross_exposure.value.toFixed(2)}x`,
            )}
            {row("DAILY_LOSS", limits.daily_loss, limitPercent(limits.daily_loss.value))}
            {row(
              "STALE_AFTER",
              limits.stale_after_seconds,
              `${limits.stale_after_seconds.value}s`,
            )}
          </>
        ) : (
          <p className="text-sm text-text-muted">Not read yet.</p>
        )}
      </Card>
    </section>
  );
}

function RejectionsSection({ metrics }: { metrics: RiskMetrics | null }) {
  const bars = metrics ? rejectionBars(metrics) : [];
  return (
    <section aria-label="Rejections by reason">
      <SectionTitle
        trailing={
          metrics ? (
            <span
              className="font-mono text-[10px] text-text-muted"
              title={`Since the service started, ${shortTime(metrics.started_at, Date.now())}`}
            >
              {count(metrics.decisions.REJECT)} total
            </span>
          ) : null
        }
      >
        Rejections by reason
      </SectionTitle>
      <Card>
        {bars.length === 0 ? (
          <p className="text-sm text-text-muted">
            {metrics
              ? `None since the service started, ${shortTime(metrics.started_at, Date.now())}.`
              : "Not read yet."}
          </p>
        ) : (
          bars.map((bar) => (
            <div
              key={bar.reason}
              className="grid grid-cols-[8rem_minmax(0,1fr)_auto] items-center gap-2 text-sm"
            >
              <span className="font-mono text-[11px] text-text-muted">{bar.reason}</span>
              <span className="h-1 overflow-hidden rounded-full bg-border" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-error"
                  style={{ width: `${bar.share * 100}%` }}
                />
              </span>
              <span className="min-w-8 text-right font-mono tabular-nums">
                {count(bar.count)}
              </span>
            </div>
          ))
        )}
      </Card>
    </section>
  );
}

const CONNECTION_TEXT: Record<RiskStreamConnection, string> = {
  CONNECTED: "Connected",
  RECONNECTING: "Reconnecting",
  DISCONNECTED: "Disconnected",
};

function StreamRow({
  label,
  connection,
  reconnects,
}: {
  label: string;
  connection: RiskStreamConnection;
  reconnects: number;
}) {
  return (
    <KeyValueRow
      label={label}
      value={
        <>
          <span className="mr-2 text-[10px] text-text-muted">
            {count(reconnects)} {reconnects === 1 ? "reconnect" : "reconnects"}
          </span>
          <span className={connection === "CONNECTED" ? "text-live" : "text-error"}>
            {CONNECTION_TEXT[connection]}
          </span>
        </>
      }
    />
  );
}

function StreamsSection({ health }: { health: RiskHealth | null }) {
  return (
    <section aria-label="Streams and API map" className="flex flex-col gap-1.5">
      <SectionTitle>Streams &amp; API map</SectionTitle>
      <Card>
        {health ? (
          <>
            <StreamRow
              label="Signals SSE"
              connection={health.signal_stream_connection}
              reconnects={health.signal_stream_reconnects}
            />
            <StreamRow
              label="Market Data SSE"
              connection={health.price_stream_connection}
              reconnects={health.price_stream_reconnects}
            />
            <KeyValueRow
              label="Persistence queue"
              value={
                <>
                  <span className="mr-2 text-[10px] text-text-muted">pending</span>
                  {count(health.persistence_queue_depth)}
                </>
              }
            />
          </>
        ) : (
          <p className="text-sm text-text-muted">GET /health did not answer.</p>
        )}
      </Card>
      <ApiMap lines={API_LINES} />
    </section>
  );
}

/** The right panel while nothing is selected: what holds for all profiles together. */
export function RiskInsightsDrawer({
  subject,
  limits,
  metrics,
  health,
  collapsed,
  onToggleCollapse,
}: {
  /** What a click in the table next to it selects. */
  subject: "profile" | "decision";
  limits: RiskLimits | null;
  metrics: RiskMetrics | null;
  health: RiskHealth | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  return (
    <SideDrawer
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      collapsedLabel="Risk Insights"
      ariaLabel="Risk insights"
      title="Risk Insights"
      subtitle={`Select a ${subject} for details`}
    >
      <div className="flex flex-col gap-3.5 px-4 py-3.5">
        <div className="flex flex-col gap-1 rounded border border-dashed border-border px-4 py-3 text-center">
          <p className="text-sm font-semibold">No {subject} selected</p>
          <p className="text-sm text-text-muted">
            {subject === "profile"
              ? "Click a row in Risk Profiles to inspect its drawdown, stop and recent decisions."
              : "Click a row in Live Decisions to inspect its sizing, reasons and latency."}
          </p>
        </div>
        <LimitsSection limits={limits} />
        <RejectionsSection metrics={metrics} />
        <StreamsSection health={health} />
      </div>
    </SideDrawer>
  );
}
