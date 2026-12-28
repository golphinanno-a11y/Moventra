import { reportErrorTrace, reportRequestTrace } from "@/lib/telemetry/client-tracer";

export type CircuitState = "closed" | "open" | "half-open";

export class ResilientClientError extends Error {
  status: number;
  circuitState: CircuitState;
  skipQueryRetry: boolean;

  constructor(
    message: string,
    options: { status: number; circuitState: CircuitState; skipQueryRetry?: boolean }
  ) {
    super(message);
    this.name = "ResilientClientError";
    this.status = options.status;
    this.circuitState = options.circuitState;
    this.skipQueryRetry = Boolean(options.skipQueryRetry);
  }
}

interface TokenBucketState {
  tokens: number;
  updatedAt: number;
}

interface BreakerState {
  state: CircuitState;
  failures: number;
  openUntil: number;
  backoffMs: number;
}

export interface ResilientFetchOptions {
  serviceKey?: string;
  priority?: "normal" | "low";
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  capacity?: number;
  refillPerSecond?: number;
  failureThreshold?: number;
  openDurationMs?: number;
  signal?: AbortSignal;
}

const buckets = new Map<string, TokenBucketState>();
const breakers = new Map<string, BreakerState>();

export function getClientCircuitState(serviceKey: string): BreakerState {
  const existing = breakers.get(serviceKey);
  if (!existing) {
    const initial: BreakerState = {
      state: "closed",
      failures: 0,
      openUntil: 0,
      backoffMs: 1000,
    };
    breakers.set(serviceKey, initial);
    return initial;
  }
  if (existing.state === "open" && Date.now() >= existing.openUntil) {
    existing.state = "half-open";
  }
  return existing;
}

export function resetClientCircuit(serviceKey: string): void {
  const breaker = getClientCircuitState(serviceKey);
  breaker.state = "half-open";
  breaker.openUntil = 0;
  breaker.failures = 0;
}

export function clearClientResilienceState(): void {
  buckets.clear();
  breakers.clear();
}

export async function consumeClientToken(
  serviceKey: string,
  options?: { capacity?: number; refillPerSecond?: number; priority?: "normal" | "low" }
): Promise<boolean> {
  const capacity = options?.capacity ?? 12;
  const refillPerSecond = options?.refillPerSecond ?? 6;
  const priority = options?.priority ?? "normal";
  const now = Date.now();
  const bucket = buckets.get(serviceKey) ?? { tokens: capacity, updatedAt: now };

  bucket.tokens = Math.min(
    capacity,
    bucket.tokens + ((now - bucket.updatedAt) / 1000) * refillPerSecond
  );
  bucket.updatedAt = now;

  if (bucket.tokens < 1) {
    if (priority === "low") {
      buckets.set(serviceKey, bucket);
      return false;
    }
    const waitMs = Math.ceil(((1 - bucket.tokens) / refillPerSecond) * 1000);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    bucket.tokens = 0;
    bucket.updatedAt = Date.now();
  } else {
    bucket.tokens -= 1;
  }

  buckets.set(serviceKey, bucket);
  return true;
}

function computeRetryDelayMs(
  response: Response | null,
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number
): number {
  if (response) {
    const retryAfterRaw = response.headers.get("retry-after");
    if (retryAfterRaw !== null && retryAfterRaw.trim() !== "") {
      const retrySeconds = Number(retryAfterRaw);
      if (Number.isFinite(retrySeconds)) {
        if (retrySeconds <= 0) return 20;
        return Math.min(maxDelayMs, retrySeconds * 1000);
      }
    }
  }
  const exp = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
  const jitter = Math.floor(Math.random() * Math.max(25, exp * 0.25));
  return Math.min(maxDelayMs, exp + jitter);
}

export async function resilientFetchJson<T>(
  url: string,
  options: ResilientFetchOptions = {}
): Promise<T> {
  const {
    serviceKey = "movies-api",
    priority = "normal",
    maxAttempts = 3,
    baseDelayMs = 250,
    maxDelayMs = 8000,
    capacity = 12,
    refillPerSecond = 6,
    failureThreshold = 3,
    openDurationMs = 5000,
    signal,
  } = options;

  const breaker = getClientCircuitState(serviceKey);
  if (breaker.state === "open") {
    reportRequestTrace({
      endpoint: url,
      method: "GET",
      status: 503,
      durationMs: 0,
      attempt: 1,
      circuitState: "open",
    });
    throw new ResilientClientError(
      "Service temporarily paused by client circuit breaker.",
      { status: 503, circuitState: "open", skipQueryRetry: true }
    );
  }

  let lastError: ResilientClientError | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const granted = await consumeClientToken(serviceKey, {
      capacity,
      refillPerSecond,
      priority,
    });
    if (!granted) {
      throw new ResilientClientError("Prefetch deferred by client token bucket.", {
        status: 429,
        circuitState: breaker.state,
        skipQueryRetry: true,
      });
    }

    const startedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
    let response: Response | null = null;
    try {
      response = await fetch(url, { signal });
      const elapsed =
        (typeof performance !== "undefined" ? performance.now() : Date.now()) - startedAt;

      reportRequestTrace({
        endpoint: url,
        method: "GET",
        status: response.status,
        durationMs: Math.round(elapsed),
        attempt,
        circuitState: breaker.state,
      });

      if (response.ok) {
        breaker.state = "closed";
        breaker.failures = 0;
        breaker.openUntil = 0;
        breaker.backoffMs = 1000;
        return (await response.json()) as T;
      }

      const retryable = response.status === 429 || response.status >= 500;
      lastError = new ResilientClientError(
        `Request failed (${response.status}).`,
        {
          status: response.status,
          circuitState: breaker.state,
          skipQueryRetry: true,
        }
      );

      if (!retryable) {
        throw lastError;
      }

      breaker.failures += 1;
      reportErrorTrace({
        source: serviceKey,
        endpoint: url,
        status: response.status,
        message: `HTTP ${response.status} on attempt ${attempt}`,
      });

      if (attempt < maxAttempts) {
        const delayMs = computeRetryDelayMs(response, attempt, baseDelayMs, maxDelayMs);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
    } catch (error) {
      if (error instanceof ResilientClientError && !error.skipQueryRetry) {
        throw error;
      }
      if (error instanceof ResilientClientError) {
        lastError = error;
      } else {
        const elapsed =
          (typeof performance !== "undefined" ? performance.now() : Date.now()) - startedAt;
        const message = error instanceof Error ? error.message : "Network error";
        reportRequestTrace({
          endpoint: url,
          method: "GET",
          status: 0,
          durationMs: Math.round(elapsed),
          attempt,
          circuitState: breaker.state,
        });
        reportErrorTrace({
          source: serviceKey,
          endpoint: url,
          status: 0,
          message,
        });
        breaker.failures += 1;
        lastError = new ResilientClientError(message, {
          status: 503,
          circuitState: breaker.state,
          skipQueryRetry: true,
        });
        if (attempt < maxAttempts) {
          const delayMs = computeRetryDelayMs(null, attempt, baseDelayMs, maxDelayMs);
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }
      }
    }
  }

  if (breaker.failures >= failureThreshold) {
    breaker.state = "open";
    const jitter = Math.floor(Math.random() * 250);
    breaker.openUntil = Date.now() + openDurationMs + jitter;
    breaker.backoffMs = Math.min(30_000, breaker.backoffMs * 2);
  }

  throw (
    lastError ??
    new ResilientClientError("Request failed after retries.", {
      status: 503,
      circuitState: breaker.state,
      skipQueryRetry: true,
    })
  );
}
