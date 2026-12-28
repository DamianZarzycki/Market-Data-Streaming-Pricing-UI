import { useEffect, useState } from "react";
import { fetchRiskEquity } from "@/services/riskService";
import type { RiskEquityPoint } from "@/services/riskTypes";

export const EQUITY_DAYS = 30;

/** A profile's paper equity of the last 30 days, read again after each of its bars. */
export function useRiskEquity(profileId: string, lastBar: string | null) {
  /** Null until the first answer. */
  const [points, setPoints] = useState<RiskEquityPoint[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetchRiskEquity(profileId, EQUITY_DAYS)
      .then((items) => {
        if (!active) return;
        setPoints(items);
        setFailed(false);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [profileId, lastBar]);

  return { points, failed };
}
