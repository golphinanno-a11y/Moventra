"use client";

export interface ClientRequestTrace {
  kind: "request-trace";
  endpoint: string;
  method?: string;
  status: number;
  durationMs: number;
  attempt?: number;
  circuitState?: "closed" | "open" | "half-open";
  cacheHit?: boolean;
  provider?: string;
}

export interface ClientErrorTrace {
  kind: "error-trace";
  source: string;
  message: string;
  endpoint?: string;
  status?: number;
  digest?: string;
}

function sendTelemetry(payload: ClientRequestTrace | ClientErrorTrace): void {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const sent = navigator.sendBeacon(
        "/api/telemetry",
        new Blob([body], { type: "application/json" })
      );
      if (sent) return;
    }
    void fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Telemetry must never interrupt application flow.
  }
}

export function reportRequestTrace(
  trace: Omit<ClientRequestTrace, "kind">
): void {
  sendTelemetry({ kind: "request-trace", ...trace });
}

export function reportErrorTrace(trace: Omit<ClientErrorTrace, "kind">): void {
  sendTelemetry({ kind: "error-trace", ...trace });
}
