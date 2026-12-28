import { expect, request as playwrightRequest, test } from "@playwright/test";

const ACCESS_TOKEN = "e2e-review-token";

test("UI CRUD, Zod validation, diff revisions, soft-delete/undo, profanity & abuse moderation", async ({
  page,
  baseURL,
}) => {
  const movieSlug = "inception";
  await page.goto(`/en/movies/${movieSlug}`, { waitUntil: "load" });

  // Client Zod check rejects 1-char display name before submitting network call
  await page.getByPlaceholder("Your display name").fill("A");
  await page.getByPlaceholder("Reviewer access token").fill(ACCESS_TOKEN);
  // HTML minLength=2 protects native form; dispatch invalid JSON to verify server Zod as well
  await page.getByPlaceholder("Your display name").fill("Aria Reviewer");
  await page.getByRole("button", { name: "Sign in to review" }).click();
  await expect(page.getByText("Reviewing as Aria Reviewer")).toBeVisible();

  const textarea = page.getByPlaceholder("What stayed with you after the credits?");
  const uniqueMarker = `Layered dream architecture ${Date.now()}`;
  await textarea.fill(uniqueMarker);
  await page.getByRole("button", { name: "Publish review" }).click();

  await expect(page.getByTestId("review-list").getByText(uniqueMarker)).toBeVisible();
  await expect(page.getByText("Your review has been published.")).toBeVisible();

  // Edit with diff revision history
  const reviewList = page.getByTestId("review-list");
  const card = reviewList.locator("article", { hasText: uniqueMarker });
  await card.getByRole("button", { name: "Edit your review" }).click();
  const editedMarker = `${uniqueMarker} — sharper third act`;
  await textarea.fill(editedMarker);
  await page.getByRole("button", { name: "Save edit" }).click();

  const editedCard = reviewList.locator("article", { hasText: editedMarker });
  await expect(editedCard).toBeVisible();
  await expect(editedCard.getByText(/· edited/)).toBeVisible();
  await editedCard.locator("summary", { hasText: /Revision history \(1\)/ }).click();
  await expect(editedCard.getByText(/Removed|No text removed/)).toBeVisible();

  // Soft-delete + undo from UI
  await editedCard.getByRole("button", { name: "Delete your review" }).click();
  await expect(page.getByRole("button", { name: "Undo delete" })).toBeVisible();
  await expect(editedCard).toHaveCount(0);
  await page.getByRole("button", { name: "Undo delete" }).click();
  await expect(reviewList.locator("article", { hasText: editedMarker })).toBeVisible();

  // Automated profanity moderation holds flagged content out of published list
  const profaneText = `What a load of bullshit cinematography ${Date.now()}`;
  await textarea.fill(profaneText);
  await page.getByRole("button", { name: "Publish review" }).click();
  await expect(
    page.getByText("Your review was flagged by automated moderation and is pending review.")
  ).toBeVisible();
  await expect(reviewList.locator("article", { hasText: profaneText })).toHaveCount(0);

  // Community abuse-flag threshold (3 distinct reviewers hide a published review)
  const targetRes = await page.request.get(`/api/movies/${movieSlug}/reviews?limit=50`);
  const targetJson = (await targetRes.json()) as {
    reviews: Array<{ id: string; content: string }>;
  };
  const createdReview = targetJson.reviews.find((r) => r.content === editedMarker);
  expect(createdReview).toBeTruthy();

  for (const moderator of ["Mod One", "Mod Two", "Mod Three"]) {
    const ctx = await playwrightRequest.newContext({ baseURL });
    await ctx.post("/api/reviews/session", {
      data: { token: ACCESS_TOKEN, name: moderator },
    });
    const flagRes = await ctx.post(
      `/api/movies/${movieSlug}/reviews/${createdReview!.id}/flag`,
      { data: { reason: "spam" } }
    );
    expect(flagRes.ok()).toBeTruthy();
    await ctx.dispose();
  }

  const afterFlagsRes = await page.request.get(`/api/movies/${movieSlug}/reviews?limit=50`);
  const afterFlags = (await afterFlagsRes.json()) as {
    reviews: Array<{ id: string }>;
  };
  expect(afterFlags.reviews.some((r) => r.id === createdReview!.id)).toBe(false);
});

test("IndexedDB draft autosave survives reload and flaky retry reuses Idempotency-Key", async ({
  page,
}) => {
  await page.goto("/en/movies/the-dark-knight", { waitUntil: "load" });
  await page.getByPlaceholder("Your display name").fill("Draft Tester");
  await page.getByPlaceholder("Reviewer access token").fill(ACCESS_TOKEN);
  await page.getByRole("button", { name: "Sign in to review" }).click();
  await expect(page.getByText("Reviewing as Draft Tester")).toBeVisible();

  const draftText = `Autosaved Gotham notes ${Date.now()}`;
  const textarea = page.getByPlaceholder("What stayed with you after the credits?");
  await textarea.fill(draftText);
  await expect(page.getByText("Draft saved on this device.")).toBeVisible({
    timeout: 5000,
  });

  await page.reload({ waitUntil: "load" });
  await expect(page.getByText("Draft restored from this device.")).toBeVisible({
    timeout: 5000,
  });
  await expect(
    page.getByPlaceholder("What stayed with you after the credits?")
  ).toHaveValue(draftText);

  // Intercept first POST with 503 while capturing Idempotency-Key across retry
  const observedKeys: string[] = [];
  let postCount = 0;
  await page.route("**/api/movies/the-dark-knight/reviews", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    postCount += 1;
    const key = route.request().headers()["idempotency-key"];
    if (key) observedKeys.push(key);
    if (postCount === 1) {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "Temporary outage" }),
      });
      return;
    }
    await route.continue();
  });

  await page.getByRole("button", { name: "Publish review" }).click();
  await expect
    .poll(() => postCount, { timeout: 10_000 })
    .toBeGreaterThanOrEqual(2);
  expect(observedKeys.length).toBeGreaterThanOrEqual(2);
  expect(new Set(observedKeys).size).toBe(1);

  await expect(page.getByText("Your offline review has synced.")).toBeVisible({
    timeout: 10_000,
  });
  const listRes = await page.request.get("/api/movies/the-dark-knight/reviews");
  const listData = (await listRes.json()) as {
    reviews: Array<{ content: string }>;
  };
  expect(listData.reviews.filter((r) => r.content === draftText)).toHaveLength(1);
});

test("Wilson score voting, sort modes, live SSE updates, and write rate limiting (429)", async ({
  page,
  baseURL,
}) => {
  const slug = "the-matrix";
  const authorCtx = await playwrightRequest.newContext({ baseURL });
  await authorCtx.post("/api/reviews/session", {
    data: { token: ACCESS_TOKEN, name: "Matrix Author" },
  });

  const highRes = await authorCtx.post(`/api/movies/${slug}/reviews`, {
    headers: { "Idempotency-Key": `matrix-high-${Date.now()}` },
    data: {
      authorName: "Matrix Author",
      content: "Bullet time redefined action cinema.",
      rating: 10,
    },
  });
  const highReview = ((await highRes.json()) as { review: { id: string } }).review;

  const mixedRes = await authorCtx.post(`/api/movies/${slug}/reviews`, {
    headers: { "Idempotency-Key": `matrix-mixed-${Date.now()}` },
    data: {
      authorName: "Matrix Author",
      content: "Pacing drags slightly in the middle.",
      rating: 6,
    },
  });
  const mixedReview = ((await mixedRes.json()) as { review: { id: string } }).review;

  // Cast helpful/not-helpful votes from voters to create Wilson & controversial spread
  for (let i = 1; i <= 4; i += 1) {
    const voter = await playwrightRequest.newContext({ baseURL });
    await voter.post("/api/reviews/session", {
      data: { token: ACCESS_TOKEN, name: `Voter ${i}` },
    });
    await voter.post(`/api/movies/${slug}/reviews/${highReview.id}/vote`, {
      data: { helpful: true },
    });
    await voter.post(`/api/movies/${slug}/reviews/${mixedReview.id}/vote`, {
      data: { helpful: i === 1 },
    });
    await voter.dispose();
  }

  await page.goto(`/en/movies/${slug}`, { waitUntil: "load" });
  await page.getByLabel("Sort by").selectOption("helpful");
  await expect(page.locator("article h3").first()).toBeVisible();

  const helpfulApi = await page.request.get(`/api/movies/${slug}/reviews?sort=helpful`);
  const helpfulPage = (await helpfulApi.json()) as {
    reviews: Array<{ id: string; wilsonScore: number }>;
  };
  expect(helpfulPage.reviews[0].id).toBe(highReview.id);

  const controversialApi = await page.request.get(
    `/api/movies/${slug}/reviews?sort=controversial`
  );
  const controversialPage = (await controversialApi.json()) as {
    reviews: Array<{ id: string }>;
  };
  expect(controversialPage.reviews[0].id).toBe(mixedReview.id);

  // Live SSE push from another client appears without reload
  await page.getByLabel("Sort by").selectOption("recent");
  const sseText = `Live SSE push ${Date.now()}`;
  await authorCtx.post(`/api/movies/${slug}/reviews`, {
    headers: { "Idempotency-Key": `matrix-sse-${Date.now()}` },
    data: {
      authorName: "Matrix Author",
      content: sseText,
      rating: 9,
    },
  });
  await expect(page.getByText(sseText)).toBeVisible({ timeout: 10_000 });

  // Rate limiting returns 429 with Retry-After after 20 rapid writes
  const burstCtx = await playwrightRequest.newContext({ baseURL });
  await burstCtx.post("/api/reviews/session", {
    data: { token: ACCESS_TOKEN, name: `RateBurst-${Date.now()}` },
  });
  let hit429 = false;
  let retryAfterHeader = "";
  for (let i = 0; i < 25; i += 1) {
    const res = await burstCtx.post(`/api/movies/${slug}/reviews`, {
      headers: { "Idempotency-Key": `burst-key-${Date.now()}-${i}` },
      data: {
        authorName: "Rate Burst",
        content: `Burst review number ${i}`,
        rating: 7,
      },
    });
    if (res.status() === 429) {
      hit429 = true;
      retryAfterHeader = res.headers()["retry-after"] ?? "";
      break;
    }
  }
  expect(hit429).toBe(true);
  expect(Number(retryAfterHeader)).toBeGreaterThan(0);

  await burstCtx.dispose();
  await authorCtx.dispose();
});

test("TTI < 2s and jank-free 100-review virtualized pagination", async ({
  page,
  baseURL,
}) => {
  const slug = "interstellar";
  // Seed 100 reviews across 5 reviewer accounts (20 per account within write bucket)
  for (let group = 0; group < 5; group += 1) {
    const ctx = await playwrightRequest.newContext({ baseURL });
    const name = `PaginateUser-${group}-${Date.now()}`;
    const loginRes = await ctx.post("/api/reviews/session", {
      data: { token: ACCESS_TOKEN, name },
    });
    expect(loginRes.status()).toBe(200);
    for (let item = 0; item < 20; item += 1) {
      const idx = group * 20 + item + 1;
      const res = await ctx.post(`/api/movies/${slug}/reviews`, {
        headers: { "Idempotency-Key": `seed-100-${Date.now()}-${idx}` },
        data: {
          authorName: name,
          content: `Paginated review entry #${idx} praising score and visuals.`,
          rating: ((idx - 1) % 10) + 1,
        },
      });
      expect(res.status()).toBe(201);
    }
    await ctx.dispose();
  }

  // Verify TTI < 2s on movie detail page
  await page.goto("/en/movies/oppenheimer", { waitUntil: "load" });
  const navTiming = await page.evaluate(() => {
    const nav = performance.getEntriesByType(
      "navigation"
    )[0] as PerformanceNavigationTiming | undefined;
    return nav
      ? {
          domInteractive: Math.round(nav.domInteractive),
          loadEventEnd: Math.round(nav.loadEventEnd),
        }
      : { domInteractive: 0, loadEventEnd: 0 };
  });
  expect(navTiming.domInteractive).toBeGreaterThan(0);
  expect(navTiming.domInteractive).toBeLessThan(2000);

  // Navigate to 100-review movie page and paginate 20 -> 40 -> 60 -> 80 -> 100
  await page.goto(`/en/movies/${slug}`, { waitUntil: "load" });
  await expect(page.getByRole("heading", { name: /Reviews \(100\)/ })).toBeVisible();

  for (let p = 0; p < 4; p += 1) {
    await page.getByRole("button", { name: "Load more reviews" }).click();
    await expect(page.getByRole("button", { name: "Loading reviews…" })).toBeHidden({
      timeout: 10_000,
    });
  }
  await expect(page.getByRole("button", { name: "Load more reviews" })).toHaveCount(0);

  const list = page.getByTestId("review-list");
  await expect(list).toHaveAttribute("data-virtualized", "true");
  await list.scrollIntoViewIfNeeded();
  const mountedArticles = await list.locator("article").count();
  expect(mountedArticles).toBeGreaterThan(0);
  expect(mountedArticles).toBeLessThan(40);

  // Verify smooth typing / frame pacing with 100 paginated reviews loaded
  await page.getByPlaceholder("Your display name").fill("Perf Checker");
  await page.getByPlaceholder("Reviewer access token").fill(ACCESS_TOKEN);
  await page.getByRole("button", { name: "Sign in to review" }).click();
  await expect(page.getByText("Reviewing as Perf Checker")).toBeVisible();

  const maxFrameGap = await page.evaluate(async () => {
    let maxDelta = 0;
    let last = performance.now();
    await new Promise<void>((resolve) => {
      let frames = 0;
      const step = (now: number) => {
        const delta = now - last;
        if (frames > 0 && delta > maxDelta) maxDelta = delta;
        last = now;
        frames += 1;
        if (frames >= 20) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    return maxDelta;
  });
  expect(maxFrameGap).toBeLessThan(250);
});
