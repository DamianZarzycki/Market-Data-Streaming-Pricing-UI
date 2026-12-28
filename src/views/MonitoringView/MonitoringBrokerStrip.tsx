import { StatusPill } from "@/components/ui/StatusPill";
import { cn } from "@/lib/cn";
import type { MonitoringAlert } from "@/services/monitoringTypes";
import type {
  BrokerQueuesModel,
  QueueRow,
} from "@/views/MonitoringView/deriveBrokerQueues";
import {
  formatClock,
  formatCount,
  formatLatency,
} from "@/views/MonitoringView/formatters";
import { ProbeStatusPill } from "@/views/MonitoringView/ProbeStatusPill";

interface MonitoringBrokerStripProps {
  model: BrokerQueuesModel;
}

export function MonitoringBrokerStrip({ model }: MonitoringBrokerStripProps) {
  return (
    <section
      className="shrink-0 border-b border-border px-4 py-3"
      aria-label="RabbitMQ queues"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">RabbitMQ · trade-action queues</h2>
        <p className="text-sm text-text-muted">
          monitoring-service · management API · counts lag up to ~5 s
          {model.vhost ? ` · vhost ${model.vhost}` : ""}
        </p>
      </div>

      <div className="rounded border border-border bg-surface-alt px-3 py-2.5">
        {model.reported ? (
          <ReportedBroker model={model} />
        ) : (
          <p className="text-sm text-text-muted">
            No RabbitMQ reading from monitoring-service. It reads the queues
            when RABBITMQ_MANAGEMENT_URL is set.
          </p>
        )}
      </div>
    </section>
  );
}

function ReportedBroker({ model }: MonitoringBrokerStripProps) {
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-text-muted">Management API</span>
        <ProbeStatusPill status={model.status} />
        <span className="font-mono tabular-nums text-text-muted">
          {formatLatency(model.responseTimeMs)} · {formatClock(model.lastChecked)}
        </span>
        {model.error ? (
          <span className="min-w-0 break-words text-error">{model.error}</span>
        ) : null}
      </div>

      {model.status === "DOWN" ? null : (
        <div className="grid grid-cols-1 gap-2 min-[900px]:grid-cols-3">
          {model.rows.map((row) => (
            <QueueTile key={row.name} row={row} />
          ))}
        </div>
      )}

      {model.alerts.length > 0 ? (
        <ul
          className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0"
          aria-label="Queue warnings"
        >
          {model.alerts.map((alert, index) => (
            <AlertItem
              key={`${alert.source}-${alert.message}-${index}`}
              alert={alert}
            />
          ))}
        </ul>
      ) : null}
    </>
  );
}

function QueueTile({ row }: { row: QueueRow }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-0.5 rounded border bg-surface px-3 py-2.5",
        row.tone === "warn" ? "border-stale" : "border-border",
      )}
      title={row.role}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium uppercase tracking-[0.03em] text-text-muted">
          {row.label}
        </span>
        {row.growing ? (
          <StatusPill tone="stale" className="text-[10px]">
            growing
          </StatusPill>
        ) : null}
      </div>
      <span
        className={cn(
          "font-mono text-lg font-semibold tabular-nums",
          row.tone === "warn" && "text-stale",
          row.tone === "muted" && "text-text-muted",
        )}
      >
        {row.declared === false ? "—" : formatCount(row.messages)}
      </span>
      <span
        className="truncate font-mono text-[10px] text-text-muted"
        title={row.name}
      >
        {row.name}
      </span>
      <span className="text-[10px] text-text-muted">{row.detail}</span>
    </div>
  );
}

function AlertItem({ alert }: { alert: MonitoringAlert }) {
  const level = (alert.severity ?? alert.level ?? "INFO").toUpperCase();
  const tone =
    level === "ERROR" || level === "FATAL"
      ? "error"
      : level === "WARN" || level === "WARNING"
        ? "stale"
        : "live";
  return (
    <li className="flex items-start gap-2 rounded border border-border bg-surface px-2.5 py-2">
      <StatusPill tone={tone}>{level}</StatusPill>
      <div className="min-w-0">
        <p className="text-sm">{alert.message ?? "—"}</p>
        <p className="font-mono text-[10px] text-text-muted">
          {formatClock(alert.time ?? alert.created_at)}
        </p>
      </div>
    </li>
  );
}
