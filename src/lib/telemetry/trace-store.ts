import { z } from "zod";

export const WebVitalMetricSchema = z.object({
  kind: z.literal("web-vital").optional(),
  name: z.enum(["CLS", "FCP", "INP", "LCP", "TTFB", "FID"]),
  value: z.number().finite().min(0).max(120_000),
  id: z.string().max(100),
  rating: z.enum(["good", "needs-improvement", "poor"]),
  navigationType: z.string().max(40).optional(),
});

export const RequestTraceSchema = z.object({
  kind: z.literal("request-trace"),
  endpoint: z.string().max(240),
  method: z.string().max(12).default("GET"),
  status: z.number().int().min(0).max(599),
  durationMs: z.number().finite().min(0).max(120_000),
  attempt: z.number().int().min(1).max(10).default(1),
  circuitState: z.enum(["closed", "open", "half-open"]).optional(),
  cacheHit: z.boolean().optional(),
  provider: z.string().max(40).optional(),
});

export const ErrorTraceSchema = z.object({
  kind: z.literal("error-trace"),
  source: z.string().max(80),
  message: z.string().max(500),
  endpoint: z.string().max(240).optional(),
  status: z.number().int().min(0).max(599).optional(),
  digest: z.string().max(120).optional(),
});

export const TelemetryPayloadSchema = z.union([
  RequestTraceSchema,
  ErrorTraceSchema,
  WebVitalMetricSchema,
]);

export type TelemetryPayload = z.infer<typeof TelemetryPayloadSchema>;
export type RequestTrace = z.infer<typeof RequestTraceSchema> & { timestamp: string };
export type ErrorTrace = z.infer<typeof ErrorTraceSchema> & { timestamp: string };
export type WebVitalEntry = z.infer<typeof WebVitalMetricSchema> & { timestamp: string };

interface TelemetryBuffer {
  webVitals: WebVitalEntry[];
  requestTraces: RequestTrace[];
  errorTraces: ErrorTrace[];
}

const MAX_TRACE_ENTRIES = 100;

const globalTelemetry = globalThis as typeof globalThis & {
  cineverseTelemetry?: TelemetryBuffer;
};

const buffer: TelemetryBuffer =
  globalTelemetry.cineverseTelemetry ??
  (globalTelemetry.cineverseTelemetry = {
    webVitals: [],
    requestTraces: [],
    errorTraces: [],
  });

function pushBounded<T>(target: T[], entry: T): void {
  target.unshift(entry);
  if (target.length > MAX_TRACE_ENTRIES) {
    target.length = MAX_TRACE_ENTRIES;
  }
}

export function recordTelemetryEvent(payload: TelemetryPayload): void {
  const timestamp = new Date().toISOString();
  if (payload.kind === "request-trace") {
    pushBounded(buffer.requestTraces, { ...payload, timestamp });
    console.info("request-trace", {
      endpoint: payload.endpoint,
      status: payload.status,
      durationMs: payload.durationMs,
      circuitState: payload.circuitState,
      provider: payload.provider,
    });
    return;
  }
  if (payload.kind === "error-trace") {
    pushBounded(buffer.errorTraces, { ...payload, timestamp });
    console.warn("error-trace", {
      source: payload.source,
      message: payload.message,
      endpoint: payload.endpoint,
      status: payload.status,
    });
    return;
  }
  pushBounded(buffer.webVitals, { ...payload, kind: "web-vital", timestamp });
  console.info("web-vital", payload);
}

export function getTelemetrySnapshot(): TelemetryBuffer {
  return {
    webVitals: [...buffer.webVitals],
    requestTraces: [...buffer.requestTraces],
    errorTraces: [...buffer.errorTraces],
  };
}
