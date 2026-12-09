import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { cn } from "@/lib/cn";
import {
  BOOK_NAMES,
  CATALOG,
  REPLAY_PRICES,
  replaySmaCross,
  type ReplayStep,
  type Strategy,
} from "./data";
import { price, shortId } from "./format";
import { Detail, StateText } from "./parts";

const inputClass =
  "rounded border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-50";
const selectClass = "bg-bg px-3 py-2";

function ModalFrame({
  title,
  subtitle,
  widthClass,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  widthClass: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[rgba(13,15,20,0.72)] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "flex w-full flex-col overflow-hidden rounded-[10px] border border-border bg-surface",
          widthClass,
        )}
      >
        <header className="flex items-start justify-between gap-3 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">{title}</h2>
            <p className="text-sm text-text-muted">{subtitle}</p>
          </div>
          <span className="text-base text-text-muted" aria-hidden>
            ✕
          </span>
        </header>
        <div className="h-px bg-border" />
        <div className="flex flex-col gap-3.5 px-5 py-4">{children}</div>
        <div className="flex items-center gap-2.5 border-t border-border bg-surface-alt px-5 py-3.5">
          {footer}
        </div>
      </div>
    </div>
  );
}

function GroupTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="-mb-1.5 flex items-baseline justify-between gap-2 border-t border-border pt-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.03em] text-text-muted">
        {children}
      </h3>
      {hint ? <span className="font-mono text-[10px] text-text-muted">{hint}</span> : null}
    </div>
  );
}

function Segmented({
  options,
  value,
  disabled,
}: {
  options: string[];
  value: string;
  disabled?: boolean;
}) {
  return (
    <div
      className={cn(
        "inline-flex w-fit overflow-hidden rounded border border-border",
        disabled && "opacity-50",
      )}
      role="radiogroup"
    >
      {options.map((option) => (
        <span
          key={option}
          role="radio"
          aria-checked={option === value}
          className={cn(
            "border-l border-border px-4 py-1.5 font-mono text-sm first:border-l-0",
            option === value ? "bg-accent text-white" : "bg-bg text-text-muted",
          )}
        >
          {option}
        </span>
      ))}
    </div>
  );
}

function Hint({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "stale" }) {
  return (
    <p className={cn("text-[11px]", tone === "stale" ? "text-stale" : "text-text-muted")}>
      {children}
    </p>
  );
}

export function CreateStrategyModal() {
  const entry = CATALOG.find((item) => item.type === "sma_cross") ?? CATALOG[0];
  const warmupBars = entry.parameters.find((param) => param.name === entry.warmup)?.default;
  return (
    <ModalFrame
      title="Create strategy"
      subtitle="Catalog type, instrument and execution terms · POST /strategies"
      widthClass="max-w-[560px]"
      footer={
        <>
          <Button variant="secondary" title="POST /replay with these params">
            Test on prices…
          </Button>
          <div className="ml-auto flex gap-2.5">
            <Button variant="secondary">Cancel</Button>
            <Button variant="primary">Create strategy</Button>
          </div>
        </>
      }
    >
      <Field label="Strategy type">
        <Select className={selectClass} defaultValue={entry.type}>
          {CATALOG.map((item) => (
            <option key={item.type} value={item.type}>
              {item.type}
            </option>
          ))}
        </Select>
      </Field>
      <Hint>{entry.description}</Hint>

      <GroupTitle hint="from GET /catalog">Parameters</GroupTitle>
      <div className="grid grid-cols-2 gap-3">
        {entry.parameters.map((param) => (
          <Field key={param.name} label={`${param.name}  (${param.constraint})`}>
            <input className={cn(inputClass, "font-mono")} defaultValue={param.default} />
          </Field>
        ))}
      </div>
      <Hint>
        Warm-up: {warmupBars} bars ({entry.warmup}) before the first signal.
      </Hint>

      <GroupTitle>Instrument</GroupTitle>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Symbol">
          <input className={cn(inputClass, "font-mono")} defaultValue="AAPL" />
        </Field>
        <Field label="Asset class">
          <Select className={selectClass} defaultValue="EQUITY">
            <option value="EQUITY">EQUITY</option>
          </Select>
        </Field>
        <Field label="Market data provider">
          <Select className={selectClass} defaultValue="finnhub">
            <option value="finnhub">finnhub</option>
          </Select>
        </Field>
        <Field label="Bar interval (seconds)">
          <input className={cn(inputClass, "font-mono")} defaultValue="60" />
        </Field>
      </div>

      <GroupTitle>Execution</GroupTitle>
      <div className="flex items-center justify-between gap-3">
        <Segmented options={["PAPER", "LIVE"]} value="LIVE" />
        <Hint>PAPER logs actions only · LIVE places trades</Hint>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Book (required)">
          <Select className={selectClass} defaultValue="equity-core">
            <option value="equity-core">Equity Core</option>
          </Select>
        </Field>
        <Field label="Quantity (required)">
          <input className={cn(inputClass, "font-mono")} defaultValue="100" />
        </Field>
        <Field label="Currency">
          <Select className={selectClass} defaultValue="USD">
            <option value="USD">USD</option>
          </Select>
        </Field>
      </div>
      <Hint tone="stale">
        LIVE sends OPEN_TRADE on entry and CLOSE_TRADE on exit to trade-action. Symbol,
        interval and mode cannot change after creation.
      </Hint>
    </ModalFrame>
  );
}

export function EditStrategyModal({ strategy }: { strategy: Strategy }) {
  return (
    <ModalFrame
      title="Edit strategy"
      subtitle={`${strategy.type} · ${strategy.symbol} · PUT /strategies/{id} changes status and params`}
      widthClass="max-w-[520px]"
      footer={
        <div className="ml-auto flex gap-2.5">
          <Button variant="secondary">Cancel</Button>
          <Button variant="primary" disabled>
            Save changes
          </Button>
        </div>
      }
    >
      <div
        className="rounded border border-stale/50 bg-stale/10 px-3 py-2.5 text-sm text-stale"
        role="alert"
      >
        Parameters are locked: this LIVE strategy is LONG, so PUT with new params
        returns 409. Wait for FLAT, or pause it.
      </div>

      <Field label="Status">
        <Segmented options={["ACTIVE", "PAUSED"]} value="ACTIVE" />
      </Field>
      <Hint>
        Pausing freezes state and indicators. It does not close the open LONG position.
      </Hint>

      <GroupTitle>Parameters</GroupTitle>
      <div className="grid grid-cols-2 gap-3">
        {Object.entries(strategy.params).map(([name, value]) => (
          <Field key={name} label={name}>
            <input className={cn(inputClass, "font-mono")} defaultValue={value} disabled />
          </Field>
        ))}
      </div>
      <Hint>When unlocked, new params reset the instance to WAIT and restart warm-up.</Hint>

      <GroupTitle>Fixed after creation</GroupTitle>
      <div className="grid grid-cols-3 gap-3 rounded border border-border bg-surface-alt px-3 py-2.5">
        <Detail label="Symbol" value={strategy.symbol} />
        <Detail label="Bar interval" value={`${strategy.bar_interval_seconds}s`} mono />
        <Detail label="Provider" value={strategy.market_data_provider} />
        <Detail label="Mode" value={strategy.execution_mode} valueClassName="text-up" />
        <Detail
          label="Book"
          value={strategy.book_id ? (BOOK_NAMES[strategy.book_id] ?? shortId(strategy.book_id)) : "—"}
        />
        <Detail label="Quantity" value={strategy.quantity ?? "—"} mono />
      </div>
      <Hint>To change these, create a new strategy and delete this one when FLAT.</Hint>
    </ModalFrame>
  );
}

const CHART_WIDTH = 598;
const CHART_HEIGHT = 150;

function ReplayChart({ steps, warmupBars }: { steps: ReplayStep[]; warmupBars: number }) {
  const padX = 6;
  const padY = 12;
  const series = (key: "fast" | "slow") => steps.map((step) => step.indicators[key] ?? null);
  const prices = steps.map((step) => step.price);
  const fast = series("fast");
  const slow = series("slow");
  const values = [...prices, ...fast, ...slow].filter((value): value is number => value !== null);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const x = (index: number) => padX + (index / (steps.length - 1)) * (CHART_WIDTH - 2 * padX);
  const y = (value: number) => padY + (1 - (value - min) / (max - min)) * (CHART_HEIGHT - 2 * padY);
  const points = (line: (number | null)[]) =>
    line
      .map((value, index) => (value === null ? null : `${x(index).toFixed(1)},${y(value).toFixed(1)}`))
      .filter(Boolean)
      .join(" ");
  const warmupEdge = x(warmupBars - 1);
  const trades = steps.filter((step) => step.state_changed && step.previous_state !== "WAIT");

  return (
    <svg
      width={CHART_WIDTH}
      height={CHART_HEIGHT}
      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      className="block"
      role="img"
      aria-label="Replay price with fast and slow averages"
    >
      <rect x={0} y={0} width={warmupEdge} height={CHART_HEIGHT} className="fill-surface-alt" />
      <line
        x1={warmupEdge}
        x2={warmupEdge}
        y1={0}
        y2={CHART_HEIGHT}
        className="stroke-border"
        strokeDasharray="3 3"
      />
      <text x={8} y={14} className="fill-text-muted font-mono text-[10px]">
        warm-up · {warmupBars} bars
      </text>
      <polyline points={points(prices)} fill="none" className="stroke-text" strokeWidth={1.5} />
      <polyline points={points(fast)} fill="none" className="stroke-accent" strokeWidth={1.25} />
      <polyline points={points(slow)} fill="none" className="stroke-stale" strokeWidth={1.25} />
      {trades.map((step) => (
        <circle
          key={step.bar_index}
          cx={x(step.bar_index)}
          cy={y(step.price)}
          r={4.5}
          className={cn("stroke-bg", step.state === "LONG" ? "fill-live" : "fill-error")}
          strokeWidth={1.5}
        />
      ))}
    </svg>
  );
}

function LegendItem({ swatchClass, label, dot }: { swatchClass: string; label: string; dot?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn(dot ? "size-2 rounded-full" : "h-0.5 w-3", swatchClass)} />
      {label}
    </span>
  );
}

export function ReplayModal({ strategy }: { strategy: Strategy }) {
  const fastWindow = strategy.params.fast_window;
  const slowWindow = strategy.params.slow_window;
  const steps = replaySmaCross(REPLAY_PRICES, fastWindow, slowWindow);
  const changes = steps.filter((step) => step.state_changed);
  const finalState = steps[steps.length - 1].state;

  return (
    <ModalFrame
      title={`Replay · ${strategy.type} · ${strategy.symbol}`}
      subtitle="POST /strategies/{id}/replay · fresh instance, nothing is saved, streamed or traded"
      widthClass="max-w-[640px]"
      footer={
        <div className="ml-auto flex gap-2.5">
          <Button variant="secondary">Close</Button>
        </div>
      }
    >
      <Field label={`Close prices · ${REPLAY_PRICES.length} of max 10,000`}>
        <textarea
          readOnly
          rows={2}
          className={cn(inputClass, "resize-none font-mono text-[11px] leading-relaxed")}
          value={REPLAY_PRICES.join(", ")}
        />
      </Field>
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] text-text-muted">
          params: fast_window {fastWindow} · slow_window {slowWindow}
        </span>
        <Button variant="primary">Run replay</Button>
      </div>

      <div className="grid grid-cols-4 gap-2 rounded border border-border bg-surface-alt px-3 py-2">
        {[
          ["Steps", String(steps.length)],
          ["Warm-up bars", String(slowWindow)],
          ["State changes", String(changes.length)],
          ["Final state", finalState],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <span className="text-[11px] uppercase tracking-[0.03em] text-text-muted">{label}</span>
            <span className="font-mono text-sm tabular-nums">{value}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="overflow-hidden rounded border border-border bg-bg">
          <ReplayChart steps={steps} warmupBars={slowWindow} />
        </div>
        <div className="flex flex-wrap gap-4 text-[11px] text-text-muted">
          <LegendItem swatchClass="bg-text" label="close" />
          <LegendItem swatchClass="bg-accent" label={`fast SMA(${fastWindow})`} />
          <LegendItem swatchClass="bg-stale" label={`slow SMA(${slowWindow})`} />
          <LegendItem swatchClass="bg-live" label="entry → LONG" dot />
          <LegendItem swatchClass="bg-error" label="exit → FLAT" dot />
        </div>
      </div>

      <table className="w-full border-collapse overflow-hidden rounded border border-border text-sm">
        <thead className="bg-surface-alt text-left text-[11px] uppercase tracking-[0.03em] text-text-muted">
          <tr>
            <th className="px-2.5 py-1.5 font-semibold">Bar</th>
            <th className="px-2.5 py-1.5 font-semibold">Change</th>
            <th className="px-2.5 py-1.5 font-semibold">Reason</th>
            <th className="px-2.5 py-1.5 text-right font-semibold">Price</th>
            <th className="px-2.5 py-1.5 text-right font-semibold">Fast</th>
            <th className="px-2.5 py-1.5 text-right font-semibold">Slow</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {changes.map((step) => (
            <tr key={step.bar_index} className="border-t border-border">
              <td className="px-2.5 py-1.5">#{step.bar_index}</td>
              <td className="px-2.5 py-1.5">
                <StateText state={step.previous_state} />
                <span className="px-1 text-text-muted">→</span>
                <StateText state={step.state} />
              </td>
              <td className="px-2.5 py-1.5 text-text-muted">{step.reason}</td>
              <td className="px-2.5 py-1.5 text-right">{price(step.price)}</td>
              <td className="px-2.5 py-1.5 text-right">{price(step.indicators.fast)}</td>
              <td className="px-2.5 py-1.5 text-right">{price(step.indicators.slow)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ModalFrame>
  );
}
