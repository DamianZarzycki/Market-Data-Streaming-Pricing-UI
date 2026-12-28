import { FilterBar } from "@/components/layout/FilterBar";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { isFiltered, NO_FILTERS, type RiskFilterValues } from "./model";

interface RiskFiltersProps {
  filters: RiskFilterValues;
  onChange: (filters: RiskFilterValues) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

/** Filters of the profiles. Live Decisions shows the decisions of the same profiles. */
export function RiskFilters({
  filters,
  onChange,
  collapsed,
  onToggleCollapse,
}: RiskFiltersProps) {
  return (
    <FilterBar
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      ariaLabel="Risk filters"
      actions={
        <Button
          variant="secondary"
          disabled={!isFiltered(filters)}
          onClick={() => onChange(NO_FILTERS)}
        >
          Clear
        </Button>
      }
    >
      <Field label="Status" orientation="horizontal">
        <Select
          value={filters.status}
          aria-label="Filter by status"
          onChange={(event) =>
            onChange({ ...filters, status: event.target.value as RiskFilterValues["status"] })
          }
        >
          <option value="ALL">All</option>
          <option value="ACTIVE">Active</option>
          <option value="PAUSED">Paused</option>
          <option value="KILLED">Killed</option>
        </Select>
      </Field>

      <Field label="Mode" orientation="horizontal">
        <Select
          value={filters.mode}
          aria-label="Filter by execution mode"
          onChange={(event) =>
            onChange({ ...filters, mode: event.target.value as RiskFilterValues["mode"] })
          }
        >
          <option value="ALL">All</option>
          <option value="PAPER">Paper</option>
          <option value="LIVE">Live</option>
        </Select>
      </Field>

      <Field label="Warning" orientation="horizontal">
        <Select
          value={filters.warning}
          aria-label="Filter by warning"
          onChange={(event) =>
            onChange({ ...filters, warning: event.target.value as RiskFilterValues["warning"] })
          }
        >
          <option value="ALL">All</option>
          <option value="NO_SIGNAL">No signal</option>
          <option value="STALE_DATA">Stale data</option>
          <option value="STOP_ACTIVE">Stop active</option>
        </Select>
      </Field>

      <Field label="Symbol" orientation="horizontal">
        <input
          type="search"
          value={filters.symbol}
          placeholder="Search symbol…"
          aria-label="Search by symbol"
          onChange={(event) => onChange({ ...filters, symbol: event.target.value })}
          className="w-40 rounded border border-border bg-surface-alt px-2.5 py-1.5 text-sm text-text placeholder:text-text-muted focus:border-accent focus:outline-none"
        />
      </Field>
    </FilterBar>
  );
}
