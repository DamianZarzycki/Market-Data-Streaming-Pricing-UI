import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ModalFrame } from "@/components/ui/ModalFrame";
import { riskErrorMessage, updateRiskParams } from "@/services/riskService";
import type { RiskProfile } from "@/services/riskTypes";
import { RiskParamFields } from "./RiskParamFields";
import {
  changedRiskParams,
  parseRiskParams,
  riskParamProblem,
  riskParamTexts,
} from "./riskParams";

interface EditRiskParamsModalProps {
  /** What the view calls this profile, e.g. "sma_cross · AAPL". */
  subject: string;
  profile: RiskProfile;
  onClose: () => void;
  onSaved: (profile: RiskProfile) => void;
}

/**
 * Edit of a risk profile: the "Create/Edit Profile" modal from Figma without its Core
 * section, because PUT /profiles/{id} changes risk params only. Only changed keys are
 * sent; a KILLED profile stays KILLED whatever the new `hard` is.
 */
export function EditRiskParamsModal({
  subject,
  profile,
  onClose,
  onSaved,
}: EditRiskParamsModalProps) {
  const [texts, setTexts] = useState(() => riskParamTexts(profile.params));
  const [trailing, setTrailing] = useState(profile.params.trailing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const params = parseRiskParams(texts, trailing);
  const problem = riskParamProblem(params);
  const changes = changedRiskParams(profile.params, params);
  const changed = Object.keys(changes).length;
  const canSave = changed > 0 && problem === null && !submitting;

  const submit = async () => {
    if (!canSave) return;
    setSubmitting(true);
    setError(null);
    try {
      onSaved(await updateRiskParams(profile.profile_id, changes));
      onClose();
    } catch (caught) {
      setError(riskErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalFrame
      title="Edit risk profile"
      subtitle={`${subject} · PUT /profiles/{id} changes risk params only`}
      widthClass="max-w-[720px]"
      onClose={onClose}
      footer={
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!canSave} onClick={() => void submit()}>
            {submitting ? "Saving…" : "Save profile"}
          </Button>
        </div>
      }
    >
      {profile.status === "KILLED" ? (
        <div
          role="alert"
          className="rounded border border-stale/50 bg-stale/10 px-3 py-2.5 text-sm text-stale"
        >
          This profile is KILLED. New params do not end the kill switch: only its reset
          does.
        </div>
      ) : null}
      <form
        className="flex flex-col gap-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <RiskParamFields
          hint={`Saved values · ${changed === 1 ? "1 change" : `${changed} changes`}`}
          texts={texts}
          trailing={trailing}
          windowFixed
          disabled={submitting}
          onTexts={setTexts}
          onTrailing={setTrailing}
        />
        {/* Enter in a field saves, like the footer button. */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
      {problem ? <p className="text-sm text-error">{problem}</p> : null}
      {error ? <p className="text-sm text-error">{error}</p> : null}
    </ModalFrame>
  );
}
