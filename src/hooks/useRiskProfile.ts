import { useEffect, useState } from "react";
import { fetchRiskProfileForStrategy } from "@/services/riskService";
import type { RiskProfile } from "@/services/riskTypes";

const POLL_MS = 5000;

/**
 * The selected strategy's risk profile, read every 5 s like the drawer's other data.
 * Null while unknown, when the strategy has no profile, or when risk-service does not
 * answer. `setProfile` applies a reset at once, without waiting for the next read.
 */
export function useRiskProfile(strategyId: string | null) {
  const [profile, setProfile] = useState<RiskProfile | null>(null);

  useEffect(() => {
    setProfile(null);
    if (strategyId == null) return;
    let active = true;
    const load = () => {
      void fetchRiskProfileForStrategy(strategyId)
        .then((found) => {
          if (active) setProfile(found);
        })
        .catch(() => {
          // Risk-service down: keep the last reading rather than hide a KILLED badge.
        });
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [strategyId]);

  return [profile, setProfile] as const;
}
