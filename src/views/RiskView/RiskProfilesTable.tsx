import { CopyId } from "@/components/ui/CopyId";
import { ModeBadge } from "@/components/ui/ModeBadge";
import { cn } from "@/lib/cn";
import { count } from "@/lib/format";
import type { RiskProfileWithState, RiskStopStatus } from "@/services/riskTypes";
import { limitPercent, money, multiple, percent, shortTime } from "./format";
import { commonLimits, drawdownLevel, heldShares } from "./model";
import { DrawdownBar, LEVEL_TEXT, ProfileStatusPill, WarningPills } from "./parts";
import { EmptyTable, SelectableRow, TableFooter, Td, Th, useCellPadding } from "./tableCells";

const STOP_LABEL: Record<RiskStopStatus, string> = {
  IN_POSITION: "IN POS",
  STOPPED: "STOPPED",
  FLAT: "FLAT",
};

const STOP_TEXT: Record<RiskStopStatus, string> = {
  IN_POSITION: "text-text",
  STOPPED: "text-stale",
  FLAT: "text-text-muted",
};

/** Shares held. A LIVE profile that does not hold its target shows both numbers. */
function Position({ profile }: { profile: RiskProfileWithState }) {
  const held = heldShares(profile);
  const target = profile.state.target_quantity;
  return (
    <>
      <div className="font-mono text-base tabular-nums">
        {held === target ? (
          count(held)
        ) : (
          <span
            className="text-stale"
            title={`Its orders add up to ${count(held)} shares, the engine's target is ${count(target)}`}
          >
            {count(held)} / {count(target)}
          </span>
        )}
      </div>
      <div className="font-mono text-[11px] tabular-nums text-text-muted">
        {percent(profile.state.fraction)}
      </div>
    </>
  );
}

function ProfileRow({
  profile,
  strategyType,
  selected,
  cellPad,
  onSelect,
}: {
  profile: RiskProfileWithState;
  strategyType: string | undefined;
  selected: boolean;
  cellPad: string;
  onSelect: () => void;
}) {
  const { state } = profile;
  const level = drawdownLevel(profile);
  const killed = profile.status === "KILLED";
  const right = cn(cellPad, "text-right");
  return (
    <SelectableRow selected={selected} onSelect={onSelect}>
      <Td className={cellPad}>
        <div className="flex items-baseline gap-1.5">
          <span className="text-base font-semibold">{profile.symbol}</span>
          <span className="text-[10px] uppercase text-text-muted">
            {profile.market_data_provider}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
          {strategyType ? <span>{strategyType}</span> : null}
          <CopyId id={profile.profile_id} />
        </div>
      </Td>
      <Td className={cellPad}>
        <div className="flex items-center gap-1.5">
          <ProfileStatusPill status={profile.status} />
          <ModeBadge mode={profile.execution_mode} />
        </div>
      </Td>
      <Td className={cellPad}>
        <WarningPills warnings={state.warnings} />
      </Td>
      <Td className={right}>
        <Position profile={profile} />
      </Td>
      <Td className={right}>
        <div className="mb-0.5 font-mono tabular-nums">
          <span className="text-base">
            {money(state.paper_equity * Number(profile.capital), profile.currency)}
          </span>
          <span className={cn("ml-2 text-[11px]", LEVEL_TEXT[level])}>
            {percent(state.drawdown)}
          </span>
        </div>
        <DrawdownBar profile={profile} />
      </Td>
      <Td className={right}>
        <div className={cn("text-[11px]", killed ? "text-text-muted" : STOP_TEXT[state.stop])}>
          {killed ? "—" : STOP_LABEL[state.stop]}
        </div>
        <div className={cn("font-mono text-[11px] tabular-nums", LEVEL_TEXT[level])}>
          {multiple(state.scale)}
        </div>
      </Td>
      <Td
        className={cn(
          right,
          "font-mono tabular-nums",
          state.warnings.includes("STALE_DATA") && "text-stale",
        )}
      >
        {shortTime(state.last_bar, Date.now())}
      </Td>
    </SelectableRow>
  );
}

function Tick({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("h-2.5 w-0.5", className)} aria-hidden="true" />
      {label}
    </span>
  );
}

export function RiskProfilesTable({
  profiles,
  total,
  loading,
  strategyTypes,
  selectedId,
  onSelect,
}: {
  /** The profiles that match the filters, in the order to show them. */
  profiles: RiskProfileWithState[];
  total: number;
  loading: boolean;
  /** Type of each strategy by its id, e.g. "sma_cross". */
  strategyTypes: Record<string, string>;
  selectedId: string | null;
  onSelect: (profileId: string) => void;
}) {
  const cellPad = useCellPadding();
  const right = cn(cellPad, "text-right");
  const limits = commonLimits(profiles);

  if (profiles.length === 0) {
    return (
      <EmptyTable>
        {total > 0
          ? "No profile matches the filters."
          : loading
            ? "Loading risk profiles…"
            : "No risk profiles. A strategy trades only when it has one."}
      </EmptyTable>
    );
  }

  return (
    <>
      <div className="scrollbar-none min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse text-sm" aria-label="Risk profiles">
          <thead>
            <tr>
              <Th className={cellPad}>Symbol / Strategy</Th>
              <Th className={cellPad}>Status / Mode</Th>
              <Th className={cellPad}>Warning</Th>
              <Th className={right}>Position</Th>
              <Th className={right}>Paper equity / DD</Th>
              <Th className={right}>Stop / Scale</Th>
              <Th className={right}>Last bar</Th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((profile) => (
              <ProfileRow
                key={profile.profile_id}
                profile={profile}
                strategyType={strategyTypes[profile.strategy_id]}
                selected={profile.profile_id === selectedId}
                cellPad={cellPad}
                onSelect={() => onSelect(profile.profile_id)}
              />
            ))}
          </tbody>
        </table>
      </div>
      <TableFooter>
        <span>
          Showing {profiles.length} of {total} · warnings first
        </span>
        <span className="flex gap-3 font-mono">
          <Tick
            className="bg-stale"
            label={limits ? `soft ${limitPercent(limits.soft)}` : "soft limit"}
          />
          <Tick
            className="bg-error"
            label={limits ? `hard ${limitPercent(limits.hard)}` : "hard limit"}
          />
        </span>
      </TableFooter>
    </>
  );
}
