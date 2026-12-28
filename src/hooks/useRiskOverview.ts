import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchRiskHealth,
  fetchRiskLimits,
  fetchRiskMetrics,
  listProfilesWithState,
  riskErrorMessage,
} from "@/services/riskService";
import type {
  RiskHealth,
  RiskLimits,
  RiskMetrics,
  RiskProfile,
  RiskProfileWithState,
} from "@/services/riskTypes";

const POLL_MS = 5_000;

interface Overview {
  profiles: RiskProfileWithState[];
  limits: RiskLimits | null;
  metrics: RiskMetrics | null;
  /** Null when /health did not answer: nobody knows then whether the streams are up. */
  health: RiskHealth | null;
}

const EMPTY: Overview = { profiles: [], limits: null, metrics: null, health: null };

/** What an answer brought, or the last known value when it failed. */
function latest<T>(result: PromiseSettledResult<T>, known: T): T {
  return result.status === "fulfilled" ? result.value : known;
}

/**
 * Profiles, limits, counters and health of risk-service, read every 5 s and on
 * `refresh`. One read at a time: a refresh during a read runs after it.
 */
export function useRiskOverview() {
  const [overview, setOverview] = useState<Overview>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(false);
  const reading = useRef(false);
  const again = useRef(false);
  const changes = useRef(0);

  const refresh = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    again.current = true;
    if (reading.current) return;
    reading.current = true;
    while (again.current && mounted.current) {
      again.current = false;
      const changesBefore = changes.current;
      const [profiles, limits, metrics, health] = await Promise.allSettled([
        listProfilesWithState(),
        fetchRiskLimits(),
        fetchRiskMetrics(),
        fetchRiskHealth(),
      ]);
      if (changes.current !== changesBefore) {
        // A profile was changed meanwhile, and this answer may not have it yet.
        again.current = true;
        continue;
      }
      setOverview((current) => ({
        profiles: latest(profiles, current.profiles),
        limits: latest(limits, current.limits),
        metrics: latest(metrics, current.metrics),
        health: latest(health, null),
      }));
      setError(profiles.status === "rejected" ? riskErrorMessage(profiles.reason) : null);
      setLoading(false);
    }
    reading.current = false;
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    const timer = window.setInterval(() => {
      if (!reading.current) void refresh();
    }, POLL_MS);
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
    };
  }, [refresh]);

  /** Show a profile as a request just returned it, then read its new state. */
  const applyProfile = useCallback(
    (profile: RiskProfile) => {
      changes.current += 1;
      setOverview((current) => ({
        ...current,
        profiles: current.profiles.map((item) =>
          item.profile_id === profile.profile_id ? { ...item, ...profile } : item,
        ),
      }));
      void refresh();
    },
    [refresh],
  );

  return { ...overview, loading, error, refresh, applyProfile };
}
