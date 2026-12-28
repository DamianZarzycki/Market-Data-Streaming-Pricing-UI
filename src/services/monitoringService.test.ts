import { describe, expect, it } from "vitest";
import { normalizeMonitoringStatus } from "@/services/monitoringService";
import type { MonitoringStatusResponse } from "@/services/monitoringTypes";

const RABBITMQ = {
  status: "UP",
  last_checked: "2026-12-25T12:00:00.000Z",
  response_time_ms: 3,
  vhost: "/",
  queues: {
    "trade-action.actions": {
      declared: true,
      messages: 6,
      messages_ready: 6,
      messages_unacknowledged: 0,
      consumers: 1,
      growing: true,
    },
  },
};

describe("normalizeMonitoringStatus", () => {
  it("keeps the RabbitMQ reading and the queue warnings", () => {
    const alert = {
      severity: "WARNING",
      source: "trade-action.actions",
      message: "trade-action.actions keeps growing",
      time: "2026-12-25T12:00:00.000Z",
    };
    const raw: MonitoringStatusResponse = {
      services: { "trade-action-service": { status: "UP", alerts: [alert] } },
      environment: { status: "HEALTHY" },
      kpis: {},
      alerts: [alert],
      rabbitmq: RABBITMQ,
    };

    const status = normalizeMonitoringStatus(raw, 5, "2026-12-25T12:00:01.000Z");

    expect(status.rabbitmq).toEqual(RABBITMQ);
    expect(status.alerts).toEqual([alert]);
    // RabbitMQ is not one of the probed services.
    expect(Object.keys(status.services)).toEqual(["trade-action-service"]);
  });

  it("reports no RabbitMQ reading when monitoring-service sends none", () => {
    const status = normalizeMonitoringStatus({ services: {} }, null);

    expect(status.rabbitmq).toBeNull();
  });

  it("does not take rabbitmq for a service in the flat legacy shape", () => {
    const raw = {
      "pricing-service": { status: "UP" },
      rabbitmq: { status: "UP" },
    } as unknown as MonitoringStatusResponse;

    const status = normalizeMonitoringStatus(raw, null);

    expect(Object.keys(status.services)).toEqual(["pricing-service"]);
  });
});
