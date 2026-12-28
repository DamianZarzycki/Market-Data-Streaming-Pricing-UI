import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Detail } from "@/components/ui/Detail";
import { Field } from "@/components/ui/Field";
import { inputClass } from "@/components/ui/inputClass";
import { ModalFrame } from "@/components/ui/ModalFrame";
import { cn } from "@/lib/cn";
import { sentence } from "@/lib/format";
import { shortId } from "@/lib/shortId";
import { KILL_SWITCH_RESET_BY, resumeProfile, riskErrorMessage } from "@/services/riskService";
import type { RiskProfile } from "@/services/riskTypes";

interface ResumeProfileModalProps {
  /** What the view calls this profile, e.g. "sma_cross · AAPL". */
  subject: string;
  profile: RiskProfile;
  onClose: () => void;
  /** The profile after the resume, ACTIVE. */
  onResumed: (profile: RiskProfile) => void;
}

export function ResumeProfileModal({
  subject,
  profile,
  onClose,
  onResumed,
}: ResumeProfileModalProps) {
  const [justification, setJustification] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canResume = justification.trim().length > 0 && !submitting;

  const submit = async () => {
    if (!canResume) return;
    setSubmitting(true);
    setError(null);
    try {
      onResumed(await resumeProfile(profile.profile_id, justification));
      onClose();
    } catch (caught) {
      setError(riskErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalFrame
      title="Resume profile"
      subtitle={`${subject} · profile ${shortId(profile.profile_id)}`}
      widthClass="max-w-[500px]"
      onClose={onClose}
      footer={
        <div className="ml-auto flex gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!canResume} onClick={() => void submit()}>
            {submitting ? "Resuming…" : "Resume"}
          </Button>
        </div>
      }
    >
      <div className="rounded border border-stale/50 bg-stale/10 px-3 py-2.5 text-sm text-stale">
        {sentence(profile.paused_reason ?? "Its open trades did not match its orders")} After
        the resume the strategy holds what its open trades hold, and the next decision trades
        from there.
      </div>
      <Detail label="Resumed by" value={KILL_SWITCH_RESET_BY} mono />
      <Field label="Justification (stored in the audit log)">
        <textarea
          autoFocus
          rows={4}
          maxLength={2000}
          value={justification}
          disabled={submitting}
          placeholder="Why do the open trades now match what the strategy should hold?"
          aria-label="Justification for resuming the profile"
          onChange={(event) => setJustification(event.target.value)}
          className={cn(inputClass, "resize-y focus:border-accent focus:outline-none")}
        />
      </Field>
      {error ? <p className="text-sm text-error">{error}</p> : null}
    </ModalFrame>
  );
}
