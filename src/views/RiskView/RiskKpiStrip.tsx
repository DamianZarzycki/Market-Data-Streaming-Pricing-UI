import type { ReactNode } from "react";
import { MetricStrip } from "@/components/layout/MetricStrip";
import { cn } from "@/lib/cn";
import { count, latency } from "@/lib/format";
import type {
  RiskHealth,
  RiskLimits,
  RiskMetrics,
  RiskProfile,
  RiskStreamConnection,
} from "@/services/riskTypes";
import { shortTime } from "./format";

/** Parts of one value, with a dot between them. */
function Parts({ items, title }: { items: ReactNode[]; title?: string }) {
  return (
    <span title={title}>
      {items.map((item, index) => (
        <span key={index}>
          {index > 0 ? <span className="text-text-muted"> · </span> : null}
          {item}
        </span>
      ))}
    </span>
  );
}

function StreamState({ name, connection }: { name: string; connection?: RiskStreamConnection }) {
  const up = connection === "CONNECTED";
  return (
    <span className={cn(connection == null ? "text-text-muted" : up ? "text-live" : "text-error")}>
      {name} {connection == null ? "—" : up ? "UP" : "DOWN"}
    </span>
  );
}

export function RiskKpiStrip({
  profiles,
  limits,
  metrics,
  health,
}: {
  profiles: RiskProfile[];
  limits: RiskLimits | null;
  metrics: RiskMetrics | null;
  health: RiskHealth | null;
}) {
  const withStatus = (status: RiskProfile["status"]) =>
    profiles.filter((profile) => profile.status === status).length;
  const paused = withStatus("PAUSED");
  const killed = withStatus("KILLED");
  const used = limits?.gross_exposure_used;
  const p95 = metrics?.decision_latency_us.p95;

  return (
    // The drawer can be dragged wider, so the columns depend on this panel, not on the window.
    <div className="@container shrink-0">
      <MetricStrip
        ariaLabel="Risk summary"
        columnsClassName="grid-cols-[repeat(5,auto)] @max-[50rem]:grid-cols-[repeat(3,auto)] @max-[36rem]:grid-cols-[repeat(2,auto)]"
        items={[
          {
            label: "Profiles",
            value: (
              <Parts
                items={[
                  `${withStatus("ACTIVE")} Active`,
                  ...(paused ? [<span className="text-stale">{paused} Paused</span>] : []),
                  ...(killed ? [<span className="text-error">{killed} Killed</span>] : []),
                ]}
              />
            ),
          },
          {
            label: "Gross exposure",
            value: limits ? (
              <span title="The targets of all profiles as a multiple of all capital, and its limit">
                {used == null ? "—" : `${used.toFixed(2)}x`}
                <span className="text-text-muted">
                  {` / ${limits.gross_exposure.value.toFixed(2)}x`}
                </span>
              </span>
            ) : (
              "—"
            ),
          },
          {
            label: "Decisions",
            value: metrics ? (
              <Parts
                title={`Since the service started, ${shortTime(metrics.started_at, Date.now())} · ${count(metrics.decisions.WAIT)} WAIT`}
                items={[
                  `${count(metrics.decisions.APPROVE)} APPR`,
                  <span className="text-stale">{count(metrics.decisions.SCALE)} SCALE</span>,
                  <span className="text-error">{count(metrics.decisions.REJECT)} REJ</span>,
                ]}
              />
            ) : (
              "—"
            ),
          },
          { label: "Latency p95", value: latency(p95 == null ? null : p95 / 1_000) },
          {
            label: "Streams",
            value: (
              <Parts
                title="The streams risk-service reads: signals of strategy-service and market data"
                items={[
                  <StreamState name="Signals" connection={health?.signal_stream_connection} />,
                  <StreamState name="Market" connection={health?.price_stream_connection} />,
                ]}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
