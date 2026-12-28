import { cn } from "@/lib/cn";
import { count, price } from "@/lib/format";
import type { RiskDecision } from "@/services/riskTypes";
import { shortTime, signed } from "./format";
import { DecisionPill, ReasonTags } from "./parts";
import { EmptyTable, SelectableRow, TableFooter, Td, Th, useCellPadding } from "./tableCells";

const SIGNAL_TEXT: Record<RiskDecision["signal_state"], string> = {
  LONG: "text-positive",
  FLAT: "text-text-muted",
  WAIT: "text-stale",
};

export function RiskDecisionsTable({
  decisions,
  total,
  loading,
  selectedId,
  onSelect,
}: {
  /** The decisions of the profiles that match the filters, newest first. */
  decisions: RiskDecision[];
  total: number;
  loading: boolean;
  selectedId: string | null;
  onSelect: (decision: RiskDecision) => void;
}) {
  const cellPad = useCellPadding();
  const right = cn(cellPad, "text-right");
  const now = Date.now();

  if (decisions.length === 0) {
    return (
      <EmptyTable>
        {total > 0
          ? "None of the newest decisions matches the filters."
          : loading
            ? "Loading decisions…"
            : "No decisions yet. Each signal of a strategy with a risk profile gives one."}
      </EmptyTable>
    );
  }

  return (
    <>
      <div className="scrollbar-none min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse text-sm" aria-label="Live decisions">
          <thead>
            <tr>
              <Th className={cellPad}>Time</Th>
              <Th className={cellPad}>Symbol</Th>
              <Th className={cellPad}>Signal</Th>
              <Th className={cellPad}>Decision</Th>
              <Th className={cellPad}>Action</Th>
              <Th className={right}>Qty (Δ)</Th>
              <Th className={right}>Price</Th>
              <Th className={cellPad}>Reasons</Th>
              <Th className={right}>Latency (µs)</Th>
            </tr>
          </thead>
          <tbody>
            {decisions.map((decision) => (
              <SelectableRow
                key={decision.decision_id}
                selected={decision.decision_id === selectedId}
                onSelect={() => onSelect(decision)}
              >
                <Td className={cn(cellPad, "font-mono tabular-nums")}>
                  {shortTime(decision.emitted_at, now)}
                </Td>
                <Td className={cn(cellPad, "font-semibold")}>{decision.symbol}</Td>
                <Td className={cn(cellPad, "font-mono", SIGNAL_TEXT[decision.signal_state])}>
                  {decision.signal_state}
                </Td>
                <Td className={cellPad}>
                  <DecisionPill decision={decision.decision} />
                </Td>
                <Td
                  className={cn(cellPad, decision.action === "HOLD" && "text-text-muted")}
                >
                  {decision.action}
                </Td>
                <Td className={cn(right, "font-mono tabular-nums")}>
                  {count(decision.target_quantity)}{" "}
                  <span className="text-text-muted">({signed(decision.order_quantity)})</span>
                </Td>
                <Td className={cn(right, "font-mono tabular-nums")}>
                  {price(Number(decision.price))}
                </Td>
                <Td className={cellPad}>
                  <ReasonTags reasons={decision.reasons} />
                </Td>
                <Td className={cn(right, "font-mono tabular-nums")}>
                  {count(decision.latency_us)}
                </Td>
              </SelectableRow>
            ))}
          </tbody>
        </table>
      </div>
      <TableFooter>
        <span>Newest first · hover +N to see every reason</span>
        <span>
          {decisions.length < total
            ? `Showing ${decisions.length} of the newest ${total}`
            : `Newest ${total}`}
        </span>
      </TableFooter>
    </>
  );
}
