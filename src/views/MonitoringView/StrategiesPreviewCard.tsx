import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { RUNTIME, STRATEGIES } from "@/views/StrategiesView/data";

export function StrategiesPreviewCard() {
  const navigate = useNavigate();
  const active = STRATEGIES.filter((item) => item.status === "ACTIVE").length;
  const paused = STRATEGIES.length - active;
  const long = STRATEGIES.filter(
    (item) => RUNTIME[item.strategy_id]?.state === "LONG",
  ).length;
  const warming = STRATEGIES.filter(
    (item) => RUNTIME[item.strategy_id]?.state === "WAIT",
  ).length;

  return (
    <section
      className="mx-4 mt-3 shrink-0 rounded border border-border bg-surface-alt p-3"
      aria-label="Strategies preview"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">Strategies</h2>
          <p className="truncate text-[11px] text-text-muted">
            Signals · WAIT / FLAT / LONG · PAPER or LIVE
          </p>
        </div>
        <StatusPill tone="live">LIVE</StatusPill>
      </div>
      <div className="mt-2 flex flex-wrap gap-4 font-mono text-[11px] tabular-nums">
        <span>
          {active} active · {paused} paused
        </span>
        <span className="text-positive">{long} LONG</span>
        <span className="text-stale">{warming} warming</span>
      </div>
      <div className="mt-2 flex justify-end">
        <Button
          variant="primary"
          className="px-2 py-1 text-[11px]"
          onClick={() => navigate("/strategies")}
        >
          Open →
        </Button>
      </div>
    </section>
  );
}
