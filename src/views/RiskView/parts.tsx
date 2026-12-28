import type { ReactNode } from "react";
import { StatusPill, type StatusTone } from "@/components/ui/StatusPill";
import { cn } from "@/lib/cn";
import type {
  RiskDecisionResult,
  RiskProfileStatus,
  RiskProfileWithState,
  RiskWarning,
} from "@/services/riskTypes";
import { limitPercent, percent } from "./format";
import { drawdownLevel, WARNING_TEXT, type DrawdownLevel } from "./model";

const STATUS_TONE: Record<RiskProfileStatus, StatusTone> = {
  ACTIVE: "live",
  PAUSED: "stale",
  KILLED: "error",
  DELETED: "muted",
};

const DECISION_TONE: Record<RiskDecisionResult, StatusTone> = {
  APPROVE: "live",
  SCALE: "stale",
  REJECT: "error",
  WAIT: "muted",
};

/** Text of a drawdown, and of what it leaves of the position. */
export const LEVEL_TEXT: Record<DrawdownLevel, string> = {
  ok: "text-text-muted",
  soft: "text-stale",
  hard: "text-error",
};

const LEVEL_FILL: Record<DrawdownLevel, string> = {
  ok: "bg-live",
  soft: "bg-stale",
  hard: "bg-error",
};

export function ProfileStatusPill({ status }: { status: RiskProfileStatus }) {
  return <StatusPill tone={STATUS_TONE[status]}>{status}</StatusPill>;
}

export function DecisionPill({ decision }: { decision: RiskDecisionResult }) {
  return <StatusPill tone={DECISION_TONE[decision]}>{decision}</StatusPill>;
}

/** A small outlined label, e.g. a reason of a decision. */
export function Tag({
  children,
  title,
  className,
}: {
  children: ReactNode;
  title?: string;
  className?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "truncate rounded border border-border bg-surface-alt px-1.5 py-px font-mono text-[10px] text-text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** "+2" after the first of several labels. Hovering it shows all of them. */
function More({ labels }: { labels: string[] }) {
  if (labels.length < 2) return null;
  return (
    <Tag title={labels.join("\n")} className="shrink-0">
      +{labels.length - 1}
    </Tag>
  );
}

/** The first reason, "+N" for the others. The decision's details list each of them. */
export function ReasonTags({ reasons }: { reasons: string[] }) {
  if (reasons.length === 0) return <span className="text-text-muted">—</span>;
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1">
      <Tag title={reasons[0]}>{reasons[0]}</Tag>
      <More labels={reasons} />
    </span>
  );
}

/** The most important warning, "+N" for the others. The drawer explains each of them. */
export function WarningPills({ warnings }: { warnings: RiskWarning[] }) {
  if (warnings.length === 0) return <span className="text-text-muted">—</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <StatusPill tone="stale" title={WARNING_TEXT[warnings[0]]}>
        {warnings[0]}
      </StatusPill>
      <More labels={warnings} />
    </span>
  );
}

/** The box around the lines of one drawer section. */
export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded border border-border bg-surface-alt px-3 py-2.5">
      {children}
    </div>
  );
}

/**
 * How much of the way to the hard limit the drawdown has used. The amber tick is the
 * profile's soft limit, the red one at the end its hard limit.
 */
export function DrawdownBar({ profile }: { profile: RiskProfileWithState }) {
  const { params, state } = profile;
  const level = drawdownLevel(profile);
  const used = Math.min(1, Math.max(0, state.drawdown / params.hard));
  const limits = `soft ${limitPercent(params.soft)} · hard ${limitPercent(params.hard)}`;
  return (
    <div
      className="relative h-2 w-full min-w-24"
      role="img"
      aria-label={`Drawdown ${percent(state.drawdown)}, limits: ${limits}`}
      title={limits}
    >
      <div className="absolute inset-x-0 top-0.5 h-1 overflow-hidden rounded-full bg-border">
        <div
          className={cn("h-full rounded-full", LEVEL_FILL[level])}
          style={{ width: `${used * 100}%` }}
        />
      </div>
      <span
        className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-stale"
        style={{ left: `${(params.soft / params.hard) * 100}%` }}
      />
      <span className="absolute inset-y-0 right-0 w-0.5 bg-error" />
    </div>
  );
}
