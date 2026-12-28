import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Detail } from "@/components/ui/Detail";
import { Field } from "@/components/ui/Field";
import { inputClass } from "@/components/ui/inputClass";
import { ModalFrame } from "@/components/ui/ModalFrame";
import { cn } from "@/lib/cn";
import { sentence } from "@/lib/format";
import { shortId } from "@/lib/shortId";
import { KILL_SWITCH_RESET_BY, resetKillSwitch, riskErrorMessage } from "@/services/riskService";
import type { RiskProfile } from "@/services/riskTypes";

interface ResetKillSwitchModalProps {
  /** What the view calls this profile, e.g. "sma_cross · AAPL". */
  subject: string;
  profile: RiskProfile;
  onClose: () => void;
  /** The profile after the reset, ACTIVE. Called for 200 and for 202. */
  onReset: (profile: RiskProfile) => void;
}

export function ResetKillSwitchModal({
  subject,
  profile,
  onClose,
  onReset,
}: ResetKillSwitchModalProps) {
  const [justification, setJustification] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storedLater, setStoredLater] = useState(false);
  const canReset = justification.trim().length > 0 && !submitting && !storedLater;

  const submit = async () => {
    if (!canReset) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await resetKillSwitch(profile.profile_id, justification);
      onReset(result.profile);
      if (result.stored) {
        onClose();
      } else {
        setStoredLater(true);
      }
    } catch (caught) {
      setError(riskErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalFrame
      title="Reset kill switch"
      subtitle={`${subject} · profile ${shortId(profile.profile_id)}`}
      widthClass="max-w-[500px]"
      onClose={onClose}
      footer={
        <div className="ml-auto flex gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            {storedLater ? "Close" : "Cancel"}
          </Button>
          {storedLater ? null : (
            <Button variant="danger" disabled={!canReset} onClick={() => void submit()}>
              {submitting ? "Resetting…" : "Reset kill switch"}
            </Button>
          )}
        </div>
      }
    >
      <div className="rounded border border-error/50 bg-error/10 px-3 py-2.5 text-sm text-error">
        {sentence(profile.killed_reason ?? "The drawdown reached the hard limit")} The
        strategy can trade again after the reset: the drawdown starts again from the current
        paper equity.
      </div>
      <Detail label="Reset by" value={KILL_SWITCH_RESET_BY} mono />
      <Field label="Justification (stored in the audit log)">
        <textarea
          autoFocus
          rows={4}
          maxLength={2000}
          value={justification}
          disabled={submitting || storedLater}
          placeholder="Why is it safe for this strategy to trade again?"
          aria-label="Justification for the kill switch reset"
          onChange={(event) => setJustification(event.target.value)}
          className={cn(inputClass, "resize-y focus:border-accent focus:outline-none")}
        />
      </Field>
      {storedLater ? (
        <p className="text-sm text-stale">
          The reset is in effect. Risk-service's database did not confirm it yet: it is
          stored as soon as the database is back.
        </p>
      ) : null}
      {error ? <p className="text-sm text-error">{error}</p> : null}
    </ModalFrame>
  );
}
