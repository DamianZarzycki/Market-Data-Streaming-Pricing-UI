import { useEffect, useState, type FormEvent } from "react";
import {
  parseRiskParams,
  riskParamProblem,
  riskParamTexts,
  type RiskParamTexts,
} from "@/components/risk/riskParams";
import { RiskParamFields } from "@/components/risk/RiskParamFields";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { inputClass } from "@/components/ui/inputClass";
import { ModalFrame } from "@/components/ui/ModalFrame";
import { Segmented } from "@/components/ui/Segmented";
import type { Book } from "@/domain/types";
import { cn } from "@/lib/cn";
import { shortId } from "@/lib/shortId";
import { listBooks } from "@/services/booksService";
import {
  createRiskProfile,
  fetchRiskParamDefaults,
  riskErrorMessage,
} from "@/services/riskService";
import type { RiskProfile } from "@/services/riskTypes";
import { listStrategies } from "@/services/strategyService";
import type { StrategyConfigDto } from "@/services/strategyTypes";
import { booksFor, coreProblem, needsContractTerms } from "./model";

const fieldClass = cn(inputClass, "min-w-0 w-full font-mono focus:border-accent focus:outline-none");
const readOnlyClass = cn(fieldClass, "bg-surface-alt text-text-muted");

interface Choices {
  strategies: StrategyConfigDto[];
  books: Book[];
}

/** The answer of a service, or an error that names it. */
async function from<T>(service: string, answer: Promise<T>): Promise<T> {
  try {
    return await answer;
  } catch {
    throw new Error(`${service} did not answer. Close this form and open it again.`);
  }
}

export function CreateProfileModal({
  takenStrategyIds,
  onClose,
  onCreated,
}: {
  /** Strategies that already have a risk profile: one is the most they can have. */
  takenStrategyIds: Set<string>;
  onClose: () => void;
  onCreated: (profile: RiskProfile) => void;
}) {
  const [choices, setChoices] = useState<Choices | null>(null);
  const [strategyId, setStrategyId] = useState("");
  /** Null until a book is chosen: the strategy's own one is taken. */
  const [chosenBookId, setChosenBookId] = useState<string | null>(null);
  const [capital, setCapital] = useState("");
  const [lot, setLot] = useState("1");
  const [chosenMode, setChosenMode] = useState<RiskProfile["execution_mode"]>("PAPER");
  const [texts, setTexts] = useState<RiskParamTexts | null>(null);
  const [trailing, setTrailing] = useState(true);
  const [showProblem, setShowProblem] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      from("Strategy-service", listStrategies()),
      from("Books-service", listBooks()),
      from("Risk-service", fetchRiskParamDefaults()),
    ])
      .then(([strategies, books, defaults]) => {
        if (!active) return;
        setChoices({ strategies, books });
        setTexts(riskParamTexts(defaults));
        setTrailing(defaults.trailing);
      })
      .catch((caught: Error) => {
        if (active) setError(caught.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const strategies =
    choices?.strategies.filter((item) => !takenStrategyIds.has(item.strategy_id)) ?? [];
  const strategy = strategies.find((item) => item.strategy_id === strategyId);
  const paperOnly = strategy != null && needsContractTerms(strategy.asset_class);
  const mode = paperOnly ? "PAPER" : chosenMode;
  const books = booksFor(choices?.books ?? [], mode, strategy?.asset_class);
  const wantedBookId = chosenBookId ?? strategy?.book_id ?? "";
  const bookId = books.some((book) => book.book_id === wantedBookId) ? wantedBookId : "";
  const params = texts && parseRiskParams(texts, trailing);
  const problem =
    coreProblem({ strategyId: strategy ? strategyId : "", bookId, capital, lot }) ??
    (params && riskParamProblem(params));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setShowProblem(true);
    if (submitting || problem || !params) return;
    setSubmitting(true);
    setError(null);
    try {
      const profile = await createRiskProfile({
        strategy_id: strategyId,
        book_id: bookId,
        capital: capital.trim(),
        lot: Number(lot),
        execution_mode: mode,
        params,
      });
      onCreated(profile);
      onClose();
    } catch (caught) {
      setError(riskErrorMessage(caught));
      setSubmitting(false);
    }
  };

  return (
    <ModalFrame
      title="New risk profile"
      subtitle="POST /profiles · a strategy trades only when it has one"
      widthClass="max-w-[720px]"
      onClose={onClose}
      footer={
        <div className="ml-auto flex gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="create-risk-profile"
            disabled={submitting || !choices}
          >
            {submitting ? "Creating…" : "Create profile"}
          </Button>
        </div>
      }
    >
      <form
        id="create-risk-profile"
        className="flex flex-col gap-3"
        onSubmit={(event) => void submit(event)}
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[13px] font-semibold text-text">Core</h3>
          <span className="text-[11px] text-text-muted">
            Symbol, provider and currency come from the strategy
          </span>
        </div>
        <div className="grid grid-cols-4 gap-3">
          <Field label="Strategy" className="col-span-2 min-w-0">
            <Select
              className={fieldClass}
              value={strategy ? strategyId : ""}
              disabled={submitting || strategies.length === 0}
              onChange={(event) => {
                setStrategyId(event.target.value);
                setChosenBookId(null);
              }}
            >
              <option value="">
                {!choices
                  ? "Loading…"
                  : strategies.length === 0
                    ? "Every strategy has a risk profile"
                    : "Select a strategy"}
              </option>
              {strategies.map((item) => (
                <option key={item.strategy_id} value={item.strategy_id}>
                  {item.type} · {item.symbol} · {shortId(item.strategy_id)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Symbol" className="min-w-0">
            <input readOnly className={readOnlyClass} value={strategy?.symbol ?? "—"} />
          </Field>
          <Field label="Provider" className="min-w-0">
            <input
              readOnly
              className={readOnlyClass}
              value={strategy?.market_data_provider.toUpperCase() ?? "—"}
            />
          </Field>
          <Field label="Book" className="min-w-0">
            <Select
              className={fieldClass}
              value={bookId}
              disabled={submitting || !strategy}
              onChange={(event) => setChosenBookId(event.target.value)}
            >
              <option value="">
                {strategy && books.length === 0 ? "No matching book" : "Select a book"}
              </option>
              {books.map((book) => (
                <option key={book.book_id} value={book.book_id}>
                  {book.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Capital" className="min-w-0">
            <input
              inputMode="decimal"
              autoComplete="off"
              className={fieldClass}
              placeholder="e.g. 100000"
              value={capital}
              disabled={submitting}
              onChange={(event) => setCapital(event.target.value)}
            />
          </Field>
          <Field label="Currency" className="min-w-0">
            <input readOnly className={readOnlyClass} value={strategy?.currency ?? "—"} />
          </Field>
          <Field label="Lot" className="min-w-0">
            <input
              inputMode="numeric"
              autoComplete="off"
              className={fieldClass}
              value={lot}
              disabled={submitting}
              onChange={(event) => setLot(event.target.value)}
            />
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-text-muted">Execution mode</span>
          <Segmented
            options={["PAPER", "LIVE"]}
            value={mode}
            ariaLabel="Execution mode"
            disabled={submitting || paperOnly}
            onChange={(value) => setChosenMode(value as RiskProfile["execution_mode"])}
          />
          <p
            className={cn("text-[11px]", mode === "LIVE" ? "text-stale" : "text-text-muted")}
          >
            {paperOnly
              ? `${strategy.asset_class} can only be PAPER: its trades need contract terms.`
              : mode === "LIVE"
                ? "LIVE sends real orders to Trade Action, from the strategy's next signal on."
                : "PAPER records decisions only. LIVE also sends orders to Trade Action."}
          </p>
        </div>
        {texts ? (
          <>
            <div className="h-px bg-border" />
            <RiskParamFields
              hint="Defaults prefilled"
              texts={texts}
              trailing={trailing}
              disabled={submitting}
              onTexts={setTexts}
              onTrailing={setTrailing}
            />
          </>
        ) : null}
      </form>
      {showProblem && problem ? <p className="text-sm text-error">{problem}</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : null}
    </ModalFrame>
  );
}
