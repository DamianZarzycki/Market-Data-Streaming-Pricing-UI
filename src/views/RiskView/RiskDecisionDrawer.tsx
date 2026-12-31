import type { ReactNode } from "react";
import { SideDrawer } from "@/components/layout/SideDrawer";
import { CopyId } from "@/components/ui/CopyId";
import { KeyValueRow } from "@/components/ui/KeyValueRow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { count } from "@/lib/format";
import type { RiskDecision, RiskProfile } from "@/services/riskTypes";
import {
  clockMs,
  duration,
  money,
  multiple,
  percent,
  sharePrice,
  shortTime,
  signed,
} from "./format";
import { barWaitMs, computeUs, noOrderReason } from "./model";
import { Card, DecisionPill, Tag } from "./parts";

function Section({
  title,
  trailing,
  children,
}: {
  title: string;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title}>
      <SectionTitle
        trailing={
          trailing == null ? null : (
            <span className="font-mono text-[10px] text-text-muted">{trailing}</span>
          )
        }
      >
        {title}
      </SectionTitle>
      {children}
    </section>
  );
}

function OrderCard({
  decision,
  profile,
}: {
  decision: RiskDecision;
  profile: RiskProfile | undefined;
}) {
  if (!decision.trade_client_request_id) {
    return (
      <Card>
        <p className="text-sm text-text-muted">
          {noOrderReason(decision, profile?.execution_mode)}
        </p>
      </Card>
    );
  }
  return (
    <Card>
      <KeyValueRow
        label="client_request_id"
        value={<CopyId id={decision.trade_client_request_id} />}
      />
      <KeyValueRow
        label="order_price"
        value={
          decision.order_price != null
            ? sharePrice(decision.order_price, profile?.currency ?? "")
            : decision.action === "CLOSE"
              ? "set by Trade Action"
              : "not a trade yet"
        }
        valueClassName={decision.order_price == null ? "text-text-muted" : undefined}
      />
    </Card>
  );
}

export function RiskDecisionDrawer({
  decision,
  profile,
  collapsed,
  onToggleCollapse,
}: {
  decision: RiskDecision;
  /** Missing until the profiles are read. */
  profile: RiskProfile | undefined;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const currency = profile?.currency ?? "";
  const now = Date.now();
  const rounding = Number(decision.notional) - Number(decision.target_notional);
  const name = profile
    ? `${decision.symbol} · ${profile.market_data_provider.toUpperCase()}`
    : decision.symbol;
  return (
    <SideDrawer
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      collapsedLabel={name}
      ariaLabel="Selected decision"
      title={name}
      subtitle={
        <span className="flex items-center gap-1.5">
          decision_id <CopyId id={decision.decision_id} />
        </span>
      }
      trailing={<DecisionPill decision={decision.decision} />}
    >
      <div className="flex flex-col gap-3.5 px-4 py-3.5">
        <Section title="Decision" trailing={shortTime(decision.emitted_at, now)}>
          <Card>
            <KeyValueRow label="signal_state" value={decision.signal_state} />
            <KeyValueRow label="action" value={decision.action} />
            <KeyValueRow label="bar_time" value={shortTime(decision.bar_time, now)} />
            <KeyValueRow label="price" value={sharePrice(decision.price, currency)} />
            <KeyValueRow label="signal_id" value={<CopyId id={decision.signal_id} />} />
          </Card>
        </Section>

        <Section title="Target vs actual notional">
          <Card>
            <KeyValueRow
              label="target_notional"
              value={money(decision.target_notional, currency, 2)}
            />
            <KeyValueRow
              label="notional (actual)"
              value={money(decision.notional, currency, 2)}
            />
            <KeyValueRow
              label="difference"
              value={
                rounding === 0
                  ? money(0, currency, 2)
                  : `${money(rounding, currency, 2)} lot rounding`
              }
              valueClassName="text-text-muted"
            />
          </Card>
        </Section>

        <Section title="Sizing">
          <Card>
            <KeyValueRow
              label="size (volatility target)"
              value={decision.size == null ? "—" : percent(decision.size)}
            />
            <KeyValueRow
              label="scale (soft drawdown)"
              value={multiple(decision.scale)}
              valueClassName={decision.scale < 1 ? "text-stale" : undefined}
            />
            <KeyValueRow label="fraction" value={percent(decision.fraction)} />
            <KeyValueRow label="target_quantity" value={count(decision.target_quantity)} />
            <KeyValueRow label="order_quantity" value={signed(decision.order_quantity)} />
          </Card>
        </Section>

        <Section title="Reasons" trailing={decision.reasons.length}>
          {decision.reasons.length === 0 ? (
            <p className="text-sm text-text-muted">None: nothing limited this decision.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {decision.reasons.map((reason) => (
                <Tag key={reason}>{reason}</Tag>
              ))}
            </div>
          )}
        </Section>

        <Section title="Latency breakdown">
          <Card>
            <KeyValueRow
              label="signal_received_at"
              value={clockMs(decision.signal_received_at)}
            />
            <KeyValueRow label="wait for bar" value={duration(barWaitMs(decision))} />
            <KeyValueRow label="engine compute" value={`${count(computeUs(decision))} µs`} />
            <KeyValueRow label="emitted_at" value={clockMs(decision.emitted_at)} />
          </Card>
        </Section>

        <Section title="Order" trailing={profile?.execution_mode}>
          <OrderCard decision={decision} profile={profile} />
        </Section>
      </div>
    </SideDrawer>
  );
}
