import { expect, test } from "@playwright/test";
import {
  clearMovieProviderCache,
  getMovieCore,
  getMoviePage,
} from "../../src/lib/data/movie-repository";
import {
  clearClientResilienceState,
  consumeClientToken,
  getClientCircuitState,
  resilientFetchJson,
} from "../../src/lib/data/client-resilience";
import { getTelemetrySnapshot } from "../../src/lib/telemetry/trace-store";

test("server TMDb/OMDb abstraction coalesces requests, retries 429/5xx, trips breaker, and falls back to catalog", async () => {
  const originalFetch = globalThis.fetch;
  const origTmdb = process.env.TMDB_API_KEY;
  const origOmdb = process.env.OMDB_API_KEY;

  try {
    clearMovieProviderCache();
    process.env.TMDB_API_KEY = "unit-tmdb-key";
    delete process.env.OMDB_API_KEY;

    let tmdbCalls = 0;
    globalThis.fetch = (async () => {
      tmdbCalls += 1;
      if (tmdbCalls === 1) {
        return new Response(JSON.stringify({ status_message: "Rate limit" }), {
          status: 429,
          headers: { "Retry-After": "0" },
        });
      }
      if (tmdbCalls === 2) {
        return new Response(JSON.stringify({ status_message: "Upstream 503" }), {
          status: 503,
        });
      }
      return new Response(
        JSON.stringify({
          page: 1,
          total_pages: 3,
          results: [
            {
              id: 9991,
              title: "Coalesced Film",
              release_date: "2025-05-01",
              overview: "Recovered from transient 429/503 burst.",
              vote_average: 8.4,
              original_language: "en",
            },
          ],
        }),
        { status: 200, headers: { ETag: '"tmdb-v1"' } }
      );
    }) as typeof fetch;

    // Two concurrent identical requests must coalesce into a single retry sequence (3 total calls, not 6)
    const [pageA, pageB] = await Promise.all([
      getMoviePage("coalesce-test", null, 10),
      getMoviePage("coalesce-test", null, 10),
    ]);
    expect(tmdbCalls).toBe(3);
    expect(pageA.movies[0].title).toBe("Coalesced Film");
    expect(pageA.movies[0].source).toBe("tmdb");
    expect(pageA.nextCursor).toBe("tmdb:2");
    expect(pageB.movies[0].id).toBe(pageA.movies[0].id);

    // Sustained 503 burst on TMDb must trip circuit breaker and fall back cleanly to local catalog
    clearMovieProviderCache();
    let sustainedCalls = 0;
    globalThis.fetch = (async () => {
      sustainedCalls += 1;
      return new Response("Service Unavailable", {
        status: 503,
        headers: { "Retry-After": "0" },
      });
    }) as typeof fetch;

    const fallbackMovie = await getMovieCore("oppenheimer");
    expect(fallbackMovie).toBeTruthy();
    expect(fallbackMovie?.source).toBe("catalog");
    expect(fallbackMovie?.title).toBe("Oppenheimer");
    const callsAfterTrip = sustainedCalls;
    expect(callsAfterTrip).toBeGreaterThanOrEqual(3);

    // While TMDb breaker is open, repeated lookup must short-circuit without hitting fetch again
    const secondFallback = await getMovieCore("oppenheimer");
    expect(secondFallback?.source).toBe("catalog");
    expect(sustainedCalls).toBe(callsAfterTrip);

    // Verify OMDb provider pagination & cursor fallback when TMDb is absent
    clearMovieProviderCache();
    delete process.env.TMDB_API_KEY;
    process.env.OMDB_API_KEY = "unit-omdb-key";
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          Response: "True",
          totalResults: "24",
          Search: [
            {
              imdbID: "tt1375666",
              Title: "Inception",
              Year: "2010",
              Poster: "N/A",
            },
          ],
        }),
        { status: 200 }
      )) as typeof fetch;

    const omdbPage = await getMoviePage("Inception", null, 10);
    expect(omdbPage.movies[0].source).toBe("omdb");
    expect(omdbPage.nextCursor).toBe("omdb:2");

    const traces = getTelemetrySnapshot();
    expect(traces.requestTraces.length).toBeGreaterThan(0);
    expect(traces.errorTraces.length).toBeGreaterThan(0);
  } finally {
    clearMovieProviderCache();
    globalThis.fetch = originalFetch;
    if (origTmdb === undefined) delete process.env.TMDB_API_KEY;
    else process.env.TMDB_API_KEY = origTmdb;
    if (origOmdb === undefined) delete process.env.OMDB_API_KEY;
    else process.env.OMDB_API_KEY = origOmdb;
  }
});

test("client token bucket prioritizes foreground requests and opens circuit on sustained 5xx bursts", async () => {
  const originalFetch = globalThis.fetch;
  try {
    clearClientResilienceState();

    // Drain token bucket and confirm low-priority prefetch is shed while normal calls still run cleanly
    for (let i = 0; i < 12; i += 1) {
      expect(await consumeClientToken("burst-test", { capacity: 12, refillPerSecond: 0.01 })).toBe(
        true
      );
    }
    const lowPriorityAllowed = await consumeClientToken("burst-test", {
      capacity: 12,
      refillPerSecond: 0.01,
      priority: "low",
    });
    expect(lowPriorityAllowed).toBe(false);

    // Sustained 503s trip client circuit breaker -> subsequent call short-circuits without fetch
    let hits = 0;
    globalThis.fetch = (async () => {
      hits += 1;
      return new Response("Error", { status: 503, headers: { "Retry-After": "0" } });
    }) as typeof fetch;

    await expect(
      resilientFetchJson("/api/movies?query=fail", {
        serviceKey: "breaker-unit",
        maxAttempts: 3,
        baseDelayMs: 10,
        failureThreshold: 3,
        openDurationMs: 5000,
      })
    ).rejects.toThrow();

    expect(hits).toBe(3);
    expect(getClientCircuitState("breaker-unit").state).toBe("open");

    await expect(
      resilientFetchJson("/api/movies?query=fastfail", {
        serviceKey: "breaker-unit",
      })
    ).rejects.toThrow(/circuit breaker/i);
    expect(hits).toBe(3);
  } finally {
    clearClientResilienceState();
    globalThis.fetch = originalFetch;
  }
});

test("movie catalog UI simulates sustained 5xx burst -> circuit fallback -> telemetry traces -> manual recovery", async ({
  page,
}) => {
  let failBursts = true;
  await page.route(/\/api\/movies\?.*/, async (route) => {
    if (failBursts) {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        headers: { "Retry-After": "0" },
        body: JSON.stringify({ error: "Simulated 503 burst" }),
      });
      return;
    }
    await route.continue();
  });

  await page.goto("/en/movies", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Films for tonight" })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search movies" }).fill("oppen");
  await expect(
    page.getByRole("alert").getByText(/couldn’t be refreshed/i)
  ).toBeVisible({ timeout: 10_000 });

  // Telemetry API receives request and error traces from client resilience
  await expect
    .poll(async () => {
      const res = await page.request.get("/api/telemetry");
      if (!res.ok()) return 0;
      const data = (await res.json()) as {
        counts: { requestTraces: number; errorTraces: number };
      };
      return Math.min(data.counts.requestTraces, data.counts.errorTraces);
    })
    .toBeGreaterThan(0);

  // Stop failing and click manual "Try again" to close breaker and recover
  failBursts = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("link", { name: /View details for Oppenheimer/i })
  ).toBeVisible({ timeout: 10_000 });
});

test("hover prefetch, cursor Load More pagination, intelligent reconnect refetch, and tag revalidation", async ({
  page,
  context,
}) => {
  await page.goto("/en/movies", { waitUntil: "networkidle" });

  // Prefetch on hover triggers /api/movies/[slug]
  const prefetched = page.waitForResponse(
    (res) => res.url().includes("/api/movies/") && !res.url().includes("/reviews") && res.ok()
  );
  const firstCardLink = page.getByRole("link", {
    name: "The Shawshank Redemption",
    exact: true,
  });
  await firstCardLink.hover();
  await prefetched;

  // Cursor-based incremental pagination increases displayed film count beyond 24
  await expect(page.getByText(/Showing 24 of /)).toBeVisible();
  await page.getByRole("button", { name: /Load more/i }).click();
  await expect(page.getByText(/Showing 48 of /)).toBeVisible({ timeout: 10_000 });

  // Offline/online transition triggers banner then intelligent refetch
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(page.getByText(/Offline mode/i)).toBeVisible();

  const reconnectRefetch = page.waitForResponse((res) =>
    res.url().includes("/api/movies?")
  );
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByText(/Offline mode/i)).toBeHidden();
  await reconnectRefetch;

  // Tag-based server cache revalidation endpoint enforces auth and revalidates movie tags
  const unauthorized = await page.request.post(
    "/api/revalidate?type=movie&slug=oppenheimer"
  );
  expect(unauthorized.status()).toBe(401);

  const authorized = await page.request.post(
    "/api/revalidate?secret=cineverse_super_secret_token_2026&type=movie&slug=oppenheimer"
  );
  expect(authorized.ok()).toBeTruthy();
  expect(await authorized.json()).toMatchObject({
    revalidated: true,
    slug: "oppenheimer",
    revalidatedTag: "movie-details",
  });

  // Telemetry accepts Web Vitals, request traces, and error traces; rejects invalid payloads
  const badMetric = await page.request.post("/api/telemetry", {
    data: { name: "UNKNOWN", value: 1 },
  });
  expect(badMetric.status()).toBe(400);

  const goodVital = await page.request.post("/api/telemetry", {
    data: {
      name: "LCP",
      value: 840,
      id: "v1-e2e-lcp",
      rating: "good",
      navigationType: "navigate",
    },
  });
  expect(goodVital.status()).toBe(204);
});
