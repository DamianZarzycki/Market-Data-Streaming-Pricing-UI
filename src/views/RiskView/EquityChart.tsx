import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  AreaSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  LineStyle,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { limitPercent, money } from "./format";
import type { DrawdownLevel, EquityChartPoint } from "./model";

export const EQUITY_CHART_HEIGHT = 160;

// The chart draws on a canvas, so the theme's colours are repeated here.
const EQUITY_COLOR = "#3b82f6";
const SOFT_COLOR = "#f59e0b";
const HARD_COLOR = "#ef4444";

const LAST_POINT_COLOR: Record<DrawdownLevel, string> = {
  ok: EQUITY_COLOR,
  soft: SOFT_COLOR,
  hard: HARD_COLOR,
};

interface Drawn {
  chart: IChartApi;
  equity: ISeriesApi<"Area">;
  softLine: IPriceLine;
  hardLine: IPriceLine;
  lastPoint: ISeriesMarkersPluginApi<Time>;
}

interface EquityChartProps {
  /** Two or more, oldest first. */
  points: EquityChartPoint[];
  /** The peak in money. Both limits are measured from it. */
  peak: number;
  /** The profile's drawdown limits, e.g. -0.1. */
  soft: number;
  hard: number;
  level: DrawdownLevel;
  currency: string;
}

/** Names a dashed line of the chart. On the line itself it would cover the newest days. */
function LineName({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="w-3 border-t border-dashed" style={{ borderColor: color }} />
      <span>{children}</span>
    </span>
  );
}

/**
 * Paper equity, and the two equities at which the drawdown limits are reached. Both lines
 * are always in view, so the way that is left to them can be read.
 */
export function EquityChart({ points, peak, soft, hard, level, currency }: EquityChartProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const drawnRef = useRef<Drawn | null>(null);
  const softEquity = peak * (1 + soft);
  const hardEquity = peak * (1 + hard);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const crosshairLine = {
      color: "rgba(59, 130, 246, 0.45)",
      labelBackgroundColor: EQUITY_COLOR,
    };
    const chart = createChart(box, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "#1c2330" },
        textColor: "#8b949e",
        fontFamily: "JetBrains Mono, SFMono-Regular, Menlo, monospace",
        fontSize: 10,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: "rgba(42, 49, 60, 0.85)" },
      },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.08 } },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
      crosshair: { vertLine: crosshairLine, horzLine: crosshairLine },
      handleScroll: false,
      handleScale: false,
    });
    const equity = chart.addSeries(AreaSeries, {
      lineColor: EQUITY_COLOR,
      topColor: "rgba(59, 130, 246, 0.35)",
      bottomColor: "rgba(59, 130, 246, 0.02)",
      lineWidth: 2,
      priceLineVisible: false,
    });
    const limitLine = (color: string) =>
      equity.createPriceLine({
        price: 0,
        color,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
      });
    drawnRef.current = {
      chart,
      equity,
      softLine: limitLine(SOFT_COLOR),
      hardLine: limitLine(HARD_COLOR),
      lastPoint: createSeriesMarkers(equity, []),
    };
    return () => {
      drawnRef.current = null;
      chart.remove();
    };
  }, []);

  useLayoutEffect(() => {
    const drawn = drawnRef.current;
    if (!drawn) return;
    const values = points.map((point) => point.value);
    drawn.equity.applyOptions({
      priceFormat: {
        type: "custom",
        minMove: 0.01,
        formatter: (value: number) => money(value, currency),
      },
      autoscaleInfoProvider: () => ({
        priceRange: {
          minValue: Math.min(hardEquity, ...values),
          maxValue: Math.max(peak, ...values),
        },
      }),
    });
    drawn.equity.setData(
      points.map(({ time, value }) => ({ time: time as UTCTimestamp, value })),
    );
    drawn.softLine.applyOptions({ price: softEquity });
    drawn.hardLine.applyOptions({ price: hardEquity });
    drawn.lastPoint.setMarkers([
      {
        time: points[points.length - 1].time as UTCTimestamp,
        position: "inBar",
        shape: "circle",
        color: LAST_POINT_COLOR[level],
        size: 0.5,
      },
    ]);
    drawn.chart.timeScale().fitContent();
  }, [points, softEquity, hardEquity, peak, level, currency]);

  const last = points[points.length - 1].value;
  return (
    <figure className="m-0 flex flex-col gap-1.5">
      <div
        ref={boxRef}
        className="w-full min-w-0 overflow-hidden rounded border border-border"
        style={{ height: EQUITY_CHART_HEIGHT }}
        role="img"
        aria-label={`Paper equity from ${money(points[0].value, currency)} to ${money(last, currency)}`}
      />
      <figcaption className="flex justify-between gap-3 font-mono text-[10px] text-text-muted">
        <LineName color={SOFT_COLOR}>
          soft {limitPercent(soft)} at {money(softEquity, currency)}
        </LineName>
        <LineName color={HARD_COLOR}>
          hard {limitPercent(hard)} at {money(hardEquity, currency)}
        </LineName>
      </figcaption>
    </figure>
  );
}
