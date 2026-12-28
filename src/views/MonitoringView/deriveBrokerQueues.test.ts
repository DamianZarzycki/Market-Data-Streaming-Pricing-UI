import { describe, expect, it } from "vitest";
import type {
  MonitoringAlert,
  MonitoringBrokerReading,
  NormalizedMonitoringStatus,
} from "@/services/monitoringTypes";
import {
  deriveBrokerQueues,
  TRADE_ACTION_QUEUES,
} from "@/views/MonitoringView/deriveBrokerQueues";

const ACTIONS = "trade-action.actions";
const RETRY = "trade-action.actions.retry";
const DLQ = "trade-action.actions.dlq";
const READ_AT = "2026-12-25T12:00:00.000Z";

function queue(messages: number, consumers = 0, extra = {}) {
  return {
    declared: true,
    messages,
    messages_ready: messages,
    messages_unacknowledged: 0,
    consumers,
    ...extra,
  };
}

function status(
  rabbitmq: MonitoringBrokerReading | null,
  alerts: MonitoringAlert[] = [],
): NormalizedMonitoringStatus {
  return {
    services: {},
    environment: null,
    kpis: null,
    alerts,
    rabbitmq,
    probeLatencyMs: null,
    fetchedAt: READ_AT,
  };
}

function warning(source: string, message: string): MonitoringAlert {
  return { severity: "WARNING", source, message, time: READ_AT };
}

describe("deriveBrokerQueues", () => {
  it("shows the three queues with the backend's warnings", () => {
    const alerts = [
      warning(ACTIONS, `${ACTIONS} keeps growing`),
      warning(DLQ, `2 trade actions in ${DLQ}`),
      // Not about these queues: stays out of the panel.
      warning("risk-service", "something else"),
    ];
    const model = deriveBrokerQueues(
      status(
        {
          status: "UP",
          last_checked: READ_AT,
          response_time_ms: 4,
          vhost: "/",
          queues: {
            [ACTIONS]: {
              ...queue(6, 1, { growing: true }),
              messages_ready: 5,
              messages_unacknowledged: 1,
            },
            [RETRY]: queue(0),
            [DLQ]: queue(2),
          },
        },
        alerts,
      ),
    );

    expect(model.reported).toBe(true);
    expect(model.status).toBe("UP");
    expect(model.vhost).toBe("/");
    expect(model.responseTimeMs).toBe(4);
    expect(model.rows.map((row) => row.name)).toEqual([ACTIONS, RETRY, DLQ]);
    const [actions, retry, dead] = model.rows;
    expect(actions).toMatchObject({
      messages: 6,
      ready: 5,
      unacknowledged: 1,
      consumers: 1,
      growing: true,
      tone: "warn",
      detail: "5 ready · 1 in progress · 1 consumer",
    });
    expect(retry).toMatchObject({ messages: 0, tone: "ok", detail: TRADE_ACTION_QUEUES[1].role });
    expect(dead).toMatchObject({ messages: 2, tone: "warn" });
    expect(model.alerts.map((alert) => alert.source)).toEqual([ACTIONS, DLQ]);
  });

  it("explains a queue the broker does not have yet", () => {
    const model = deriveBrokerQueues(
      status({
        status: "UP",
        queues: {
          [ACTIONS]: { declared: false },
          [RETRY]: { declared: false },
          [DLQ]: { declared: false },
        },
      }),
    );

    for (const row of model.rows) {
      expect(row.declared).toBe(false);
      expect(row.messages).toBeNull();
      expect(row.tone).toBe("muted");
      expect(row.detail).toContain("TRADE_ACTION_INTAKE=rabbitmq");
    }
  });

  it("keeps the error of a management API that did not answer", () => {
    const model = deriveBrokerQueues(
      status({ status: "DOWN", error: "HTTP Error 401: Unauthorized", vhost: "/" }),
    );

    expect(model.status).toBe("DOWN");
    expect(model.error).toBe("HTTP Error 401: Unauthorized");
    expect(model.rows.every((row) => row.declared === null)).toBe(true);
  });

  it("is not reported when monitoring-service sent no reading", () => {
    const model = deriveBrokerQueues(status(null));

    expect(model.reported).toBe(false);
    expect(model.status).toBe("UNKNOWN");
    expect(model.alerts).toEqual([]);
    expect(deriveBrokerQueues(null).reported).toBe(false);
  });

  it("shows null counts before the broker's first statistics round", () => {
    const model = deriveBrokerQueues(
      status({
        status: "UP",
        queues: {
          [ACTIONS]: {
            declared: true,
            messages: null,
            messages_ready: null,
            messages_unacknowledged: null,
            consumers: null,
          },
        },
      }),
    );

    expect(model.rows[0]).toMatchObject({
      declared: true,
      messages: null,
      detail: "— ready · — in progress · — consumers",
    });
    // A queue missing from the reading has no counts at all.
    expect(model.rows[1].declared).toBeNull();
  });
});
