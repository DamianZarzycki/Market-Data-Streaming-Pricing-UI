import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  createChart,
  createSeriesMarkers,
  type CandlestickData,
  type IChartApi,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type MouseEventParams,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { price } from "@/lib/format";
import {
  fetchStrategyBars,
  fetchStrategySignals,
} from "@/services/strategyService";
import type {
  StrategyBar,
  StrategySignal,
} from "@/services/strategyTypes";
import type { Strategy } from "./data";
import { StateText } from "./parts";

const REFRESH_MS = 5_000;

export function CandleChart({ strategy }: { strategy: Strategy }) {
  const [bars, setBars] = useState<StrategyBar[]>([]);
  const [signals, setSignals] = useState<StrategySignal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function refresh(initial = false) {
      if (initial) setLoading(true);
      try {
        const [nextBars, nextSignals] = await Promise.all([
          fetchStrategyBars({
            provider: strategy.market_data_provider,
            symbol: strategy.symbol,
            intervalSeconds: strategy.bar_interval_seconds,
          }),
          fetchStrategySignals(strategy.strategy_id),
        ]);
        if (!active) return;
        setBars(nextBars);
        setSignals(nextSignals);
        setError(null);
        // #region agent log
        const candleTimes = new Set(
          nextBars.map((bar) => Math.floor(new Date(bar.bucket_start).getTime() / 1000)),
        );
        const transitions = nextSignals.filter(
          (signal) =>
            (signal.previous_state === "FLAT" && signal.state === "LONG") ||
            (signal.previous_state === "LONG" && signal.state === "FLAT"),
        );
        const markerCandidates = transitions.length;
        const alignedMarkers = transitions.filter((signal) =>
          candleTimes.has(Math.floor(new Date(signal.timestamp).getTime() / 1000)),
        ).length;
        fetch("http://127.0.0.1:7686/ingest/75800963-0d7d-42fa-a826-cfb2c77ff577", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "ef9c52",
          },
          body: JSON.stringify({
            sessionId: "ef9c52",
            hypothesisId: "E",
            location: "CandleChart.tsx:refresh",
            message: "chart poll result",
            data: {
              strategyId: strategy.strategy_id,
              bars: nextBars.length,
              signals: nextSignals.length,
              markerCandidates,
              alignedMarkers,
              states: nextSignals.slice(0, 5).map((signal) => `${signal.previous_state}->${signal.state}`),
            },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
        // #endregion
        // #region agent log
        const drawnMarkers = nextSignals.filter((signal) => {
          const enters = signal.state === "LONG" && signal.previous_state !== "LONG";
          const exits = signal.previous_state === "LONG" && signal.state === "FLAT";
          if (!enters && !exits) return false;
          const time = Math.floor(new Date(signal.timestamp).getTime() / 1000);
          return nextBars.some(
            (bar) => Math.floor(new Date(bar.bucket_start).getTime() / 1000) === time,
          );
        }).length;
        fetch("http://127.0.0.1:7686/ingest/75800963-0d7d-42fa-a826-cfb2c77ff577", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "ef9c52",
          },
          body: JSON.stringify({
            sessionId: "ef9c52",
            runId: "post-fix",
            hypothesisId: "E",
            location: "CandleChart.tsx:refresh",
            message: "markers after entry rule",
            data: {
              strategyId: strategy.strategy_id,
              signals: nextSignals.length,
              drawnMarkers,
            },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
        // #endregion
      } catch (reason) {
        if (!active) return;
        const message =
          reason instanceof Error ? reason.message : "Could not load chart data.";
        setError(message);
        // #region agent log
        fetch("http://127.0.0.1:7686/ingest/75800963-0d7d-42fa-a826-cfb2c77ff577", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "ef9c52",
          },
          body: JSON.stringify({
            sessionId: "ef9c52",
            hypothesisId: "E",
            location: "CandleChart.tsx:refresh",
            message: "chart poll failed",
            data: { strategyId: strategy.strategy_id, error: message },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
        // #endregion
      } finally {
        if (active && initial) setLoading(false);
      }
    }

    void refresh(true);
    const timer = window.setInterval(() => void refresh(), REFRESH_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [
    strategy.strategy_id,
    strategy.market_data_provider,
    strategy.symbol,
    strategy.bar_interval_seconds,
  ]);

  return (
    <section aria-label="Strategy price chart">
      <SectionTitle
        trailing={
          <span className="font-mono text-[10px] text-text-muted">
            GET /bars · 5s refresh
          </span>
        }
      >
        {strategy.symbol} · {strategy.bar_interval_seconds}s · {strategy.currency}
      </SectionTitle>
      {loading ? (
        <ChartState>Loading candles…</ChartState>
      ) : error ? (
        <ChartState tone="error">{error}</ChartState>
      ) : bars.length === 0 ? (
        <ChartState>No candles available for this provider and interval.</ChartState>
      ) : (
        <Candles bars={bars} signals={signals} strategyId={strategy.strategy_id} />
      )}
    </section>
  );
}

function ChartState({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "error";
}) {
  return (
    <div
      className={`flex h-[220px] items-center justify-center rounded border border-border bg-surface-alt px-4 text-center text-sm ${
        tone === "error" ? "text-down" : "text-text-muted"
      }`}
    >
      {children}
    </div>
  );
}

function Candles({
  bars,
  signals,
  strategyId,
}: {
  bars: StrategyBar[];
  signals: StrategySignal[];
  strategyId: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const markersRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const seriesLengthRef = useRef(0);
  const [hoverTime, setHoverTime] = useState<UTCTimestamp | null>(null);
  const candlesByTime = useMemo(
    () => indexCandles(bars, signals),
    [bars, signals],
  );
  const hover = hoverTime == null ? null : (candlesByTime.get(hoverTime) ?? null);

  const chartData = useMemo<CandlestickData<UTCTimestamp>[]>(
    () =>
      bars.map((bar) => ({
        time: toUtcTimestamp(bar.bucket_start),
        open: Number(bar.open),
        high: Number(bar.high),
        low: Number(bar.low),
        close: Number(bar.close),
      })),
    [bars],
  );
  const markers = useMemo(
    () => toMarkers(signals, new Set(chartData.map((bar) => bar.time))),
    [signals, chartData],
  );

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const chart = createChart(element, {
      width: Math.max(element.clientWidth, 240),
      height: 220,
      layout: {
        background: { type: ColorType.Solid, color: "#1c2330" },
        textColor: "#8b949e",
        fontFamily: "JetBrains Mono, SFMono-Regular, Menlo, monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: "rgba(42, 49, 60, 0.85)" },
        horzLines: { color: "rgba(42, 49, 60, 0.85)" },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.32, bottom: 0.14 },
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: true,
      },
      crosshair: {
        mode: CrosshairMode.Magnet,
        vertLine: {
          color: "rgba(230, 237, 243, 0.45)",
          labelBackgroundColor: "#3b82f6",
        },
        horzLine: {
          color: "rgba(230, 237, 243, 0.28)",
          labelBackgroundColor: "#3b82f6",
        },
      },
      handleScroll: true,
      handleScale: true,
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderUpColor: "#22c55e",
      borderDownColor: "#ef4444",
      wickUpColor: "#22c55e",
      wickDownColor: "#ef4444",
      priceLineVisible: false,
    });
    const seriesMarkers = createSeriesMarkers(series, []);
    chartRef.current = chart;
    seriesRef.current = series;
    markersRef.current = seriesMarkers;
    seriesLengthRef.current = 0;
    setHoverTime(null);

    const onCrosshair = (param: MouseEventParams<Time>) => {
      if (!param.point || typeof param.time !== "number") {
        setHoverTime(null);
        return;
      }
      const time = param.time as UTCTimestamp;
      setHoverTime((current) => (current === time ? current : time));
    };
    chart.subscribeCrosshairMove(onCrosshair);

    const applied = { width: 0, height: 0 };
    const syncSize = (width: number) => {
      const nextWidth = Math.max(Math.round(width), 240);
      const nextHeight = Math.round(Math.min(560, Math.max(220, nextWidth * 0.7)));
      if (applied.width === nextWidth && applied.height === nextHeight) return;
      applied.width = nextWidth;
      applied.height = nextHeight;
      element.style.height = `${nextHeight}px`;
      chart.applyOptions({
        width: nextWidth,
        height: nextHeight,
        rightPriceScale: {
          borderVisible: false,
          scaleMargins: {
            top: Math.min(0.32, 76 / nextHeight),
            bottom: 0.14,
          },
        },
      });
    };
    syncSize(element.clientWidth);

    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) syncSize(entry.contentRect.width);
    });
    observer.observe(element);

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      markersRef.current = null;
    };
  }, [strategyId]);

  useLayoutEffect(() => {
    const series = seriesRef.current;
    const markersApi = markersRef.current;
    const timeScale = chartRef.current?.timeScale();
    if (!series || !markersApi || !timeScale) return;

    const logical = timeScale.getVisibleLogicalRange();
    const timeRange = timeScale.getVisibleRange();
    const keepZoom = !showsFullSeries(logical, seriesLengthRef.current);

    series.setData(chartData);
    markersApi.setMarkers(markers);
    seriesLengthRef.current = chartData.length;

    if (!keepZoom || !timeRange) {
      timeScale.fitContent();
      return;
    }
    timeScale.setVisibleRange(timeRange);
  }, [chartData, markers]);

  return (
    <div className="relative rounded border border-border bg-surface-alt p-2">
      <div className="pointer-events-none absolute left-2 top-1.5 z-10 max-w-[calc(100%-4.5rem)]">
        <CandleReadout
          candle={hover}
          hovering={hoverTime != null}
          total={bars.length}
        />
      </div>
      <div
        ref={containerRef}
        className="w-full min-w-0"
        style={{ height: 220, minHeight: 220 }}
        role="img"
        aria-label="Candlestick chart with strategy entry and exit markers"
      />
    </div>
  );
}

function CandleReadout({
  candle,
  hovering,
  total,
}: {
  candle: HoverCandle | null;
  hovering: boolean;
  total: number;
}) {
  return (
    <div className="rounded border border-border bg-bg/92 px-2 py-1 font-mono text-[11px] leading-tight shadow-sm">
      {!hovering ? (
        <p className="m-0 text-text-muted">Hover a candle to see its time and signal.</p>
      ) : !candle ? (
        <p className="m-0 text-text-muted">No candle under the crosshair.</p>
      ) : (
        <CandleDetails candle={candle} total={total} />
      )}
    </div>
  );
}

function CandleDetails({ candle, total }: { candle: HoverCandle; total: number }) {
  const up = candle.close >= candle.open;
  const indicatorSource =
    candle.signals.find((signal) => signalAction(signal) != null) ??
    candle.signals.find((signal) => signal.state_changed) ??
    candle.signals[0];
  const indicators = indicatorSource
    ? Object.entries(indicatorSource.indicators).slice(0, 4)
    : [];

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="font-semibold text-text">{candle.label}</span>
        <span className="text-text-muted">
          candle {candle.index}/{total}
        </span>
      </div>
      <div className="flex flex-wrap gap-x-2 tabular-nums text-text">
        <span>
          <span className="text-text-muted">O </span>
          {price(candle.open)}
        </span>
        <span>
          <span className="text-text-muted">H </span>
          {price(candle.high)}
        </span>
        <span>
          <span className="text-text-muted">L </span>
          {price(candle.low)}
        </span>
        <span className={up ? "text-positive" : "text-negative"}>
          <span className="text-text-muted">C </span>
          {price(candle.close)}
        </span>
      </div>
      {candle.signals.length === 0 ? (
        <p className="m-0 text-text-muted">No signal on this candle.</p>
      ) : (
        candle.signals.map((signal) => (
          <p key={signal.signal_id} className="m-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <SignalHoverLine signal={signal} />
          </p>
        ))
      )}
      {indicators.length > 0 ? (
        <p className="m-0 flex flex-wrap gap-x-2 text-text-muted">
          {indicators.map(([name, value]) => (
            <span key={name}>
              {name} <span className="text-text tabular-nums">{price(value)}</span>
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}

function SignalHoverLine({ signal }: { signal: StrategySignal }) {
  const action = signalAction(signal);
  return (
    <>
      {action ? (
        <span className={action === "OPEN" ? "font-semibold text-positive" : "font-semibold text-negative"}>
          {action}
        </span>
      ) : null}
      {signal.reason ? <span className="text-text-muted">{signal.reason}</span> : null}
      <StateText state={signal.previous_state} />
      <span className="text-text-muted">→</span>
      <StateText state={signal.state} />
      <span className="text-text-muted">bar {signal.bar_index}</span>
      <span className="tabular-nums text-text">{price(signal.price)}</span>
    </>
  );
}

type HoverCandle = {
  time: UTCTimestamp;
  label: string;
  index: number;
  open: number;
  high: number;
  low: number;
  close: number;
  signals: StrategySignal[];
};

function indexCandles(
  bars: StrategyBar[],
  signals: StrategySignal[],
): Map<UTCTimestamp, HoverCandle> {
  const signalsByTime = new Map<UTCTimestamp, StrategySignal[]>();
  for (const signal of signals) {
    const time = toUtcTimestamp(signal.timestamp);
    const list = signalsByTime.get(time);
    if (list) list.push(signal);
    else signalsByTime.set(time, [signal]);
  }

  const candles = new Map<UTCTimestamp, HoverCandle>();
  bars.forEach((bar, index) => {
    const time = toUtcTimestamp(bar.bucket_start);
    const onCandle = signalsByTime.get(time) ?? [];
    onCandle.sort(
      (left, right) => Number(signalAction(right) != null) - Number(signalAction(left) != null),
    );
    candles.set(time, {
      time,
      label: formatBucket(bar.bucket_start),
      index: index + 1,
      open: Number(bar.open),
      high: Number(bar.high),
      low: Number(bar.low),
      close: Number(bar.close),
      signals: onCandle,
    });
  });
  return candles;
}

function formatBucket(iso: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/.exec(iso);
  if (!match) return iso;
  const utc = /(?:Z|\+00:00)$/.test(iso);
  return utc ? `${match[1]} ${match[2]} UTC` : `${match[1]} ${match[2]}`;
}

function signalAction(signal: StrategySignal): "OPEN" | "CLOSE" | null {
  if (signal.state === "LONG" && signal.previous_state !== "LONG") return "OPEN";
  if (signal.previous_state === "LONG" && signal.state === "FLAT") return "CLOSE";
  return null;
}

function toMarkers(
  signals: StrategySignal[],
  candleTimes: Set<UTCTimestamp>,
): SeriesMarker<UTCTimestamp>[] {
  return signals
    .flatMap((signal): SeriesMarker<UTCTimestamp>[] => {
      const action = signalAction(signal);
      if (!action) return [];
      const time = toUtcTimestamp(signal.timestamp);
      const opens = action === "OPEN";
      return [
        {
          time,
          position: opens ? "belowBar" : "aboveBar",
          color: opens ? "#22c55e" : "#ef4444",
          shape: opens ? "arrowUp" : "arrowDown",
          text: action,
        },
      ];
    })
    .filter((marker) => candleTimes.has(marker.time))
    .sort((left, right) => left.time - right.time);
}

function toUtcTimestamp(value: string): UTCTimestamp {
  return Math.floor(new Date(value).getTime() / 1000) as UTCTimestamp;
}

function showsFullSeries(
  range: { from: number; to: number } | null,
  barCount: number,
): boolean {
  if (!range || barCount < 2) return true;
  return range.to - range.from >= barCount * 0.9;
}
