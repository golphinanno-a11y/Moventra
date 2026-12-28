import { expect, test } from "@playwright/test";

test("reviews require auth and support idempotent create, revisions, delete, and undo", async ({
  request,
}) => {
  const slug = `review-flow-${Date.now()}`;
  const endpoint = `/api/movies/${slug}/reviews`;
  const create = {
    authorName: "Test Reviewer",
    content: "A measured review about the cinematography.",
    rating: 8,
  };
  const unauthorized = await request.post(endpoint, {
    headers: { "Idempotency-Key": "review-key-0001" },
    data: create,
  });
  expect(unauthorized.status()).toBe(401);

  const session = await request.post("/api/reviews/session", {
    data: { token: "e2e-review-token", name: create.authorName },
  });
  expect(session.ok()).toBeTruthy();

  const created = await request.post(endpoint, {
    headers: { "Idempotency-Key": "review-key-0001" },
    data: create,
  });
  expect(created.status()).toBe(201);
  const createPayload = (await created.json()) as {
    review: { id: string; updatedAt: string };
  };
  const repeated = await request.post(endpoint, {
    headers: { "Idempotency-Key": "review-key-0001" },
    data: create,
  });
  const repeatedPayload = (await repeated.json()) as {
    review: { id: string };
  };
  expect(repeatedPayload.review.id).toBe(createPayload.review.id);

  const invalid = await request.post(endpoint, {
    headers: { "Idempotency-Key": "review-key-0002" },
    data: { ...create, rating: 99 },
  });
  expect(invalid.status()).toBe(400);

  const updated = await request.patch(`${endpoint}/${createPayload.review.id}`, {
    data: {
      ...create,
      content: "An edited review with one precise observation.",
      expectedUpdatedAt: createPayload.review.updatedAt,
    },
  });
  expect(updated.ok()).toBeTruthy();
  const updatePayload = (await updated.json()) as {
    review: { revisions: Array<{ summary: string }> };
  };
  expect(updatePayload.review.revisions).toHaveLength(1);
  expect(updatePayload.review.revisions[0].summary).toContain("Removed");

  const staleEdit = await request.patch(`${endpoint}/${createPayload.review.id}`, {
    data: {
      ...create,
      expectedUpdatedAt: createPayload.review.updatedAt,
    },
  });
  expect(staleEdit.status()).toBe(409);

  const deleted = await request.delete(`${endpoint}/${createPayload.review.id}`);
  const deletePayload = (await deleted.json()) as { undoToken: string };
  expect(deletePayload.undoToken).toBeTruthy();
  const emptyList = await request.get(endpoint);
  expect((await emptyList.json()).total).toBe(0);

  const restored = await request.post(
    `${endpoint}/${createPayload.review.id}/undo`,
    { data: { undoToken: deletePayload.undoToken } }
  );
  expect(restored.ok()).toBeTruthy();
  expect((await request.get(endpoint)).status()).toBe(200);
  expect((await (await request.get(endpoint)).json()).total).toBe(1);
});

test("review list uses cursor pagination and validates sort options", async ({ request }) => {
  const first = await request.get("/api/movies?limit=2");
  expect(first.ok()).toBeTruthy();
  const firstPage = (await first.json()) as {
    movies: unknown[];
    nextCursor: string | null;
  };
  expect(firstPage.movies).toHaveLength(2);
  expect(firstPage.nextCursor).toBeTruthy();

  const second = await request.get(
    `/api/movies?limit=2&cursor=${encodeURIComponent(firstPage.nextCursor!)}`
  );
  expect(second.ok()).toBeTruthy();
  const secondPage = (await second.json()) as { movies: unknown[] };
  expect(secondPage.movies).toHaveLength(2);

  const invalid = await request.get("/api/movies/oppenheimer/reviews?sort=surprise");
  expect(invalid.status()).toBe(400);
});

test("theme preference persists in the server cookie and supports authenticated sync", async ({
  page,
}) => {
  await page.goto("/en/movies/oppenheimer", { waitUntil: "networkidle" });
  const themeButton = page.getByRole("button", { name: /Current theme:/ });
  await expect(themeButton).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "auto");
  await themeButton.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect.poll(() => page.evaluate(() => document.cookie)).toContain("cineverse-theme=light");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await page.request.post("/api/reviews/session", {
    data: { token: "e2e-review-token", name: "Theme Tester" },
  });
  const save = await page.request.post("/api/preferences/theme", {
    data: { theme: "high-contrast" },
  });
  expect(save.ok()).toBeTruthy();
  const loaded = await page.request.get("/api/preferences/theme");
  expect(await loaded.json()).toMatchObject({ theme: "high-contrast" });
});

test("movie search recovers from 429 and 5xx bursts without losing the SSR catalog", async ({
  page,
}) => {
  let attempts = 0;
  await page.route(/\/api\/movies\?.*/, async (route) => {
    attempts += 1;
    if (attempts === 1) {
      await route.fulfill({
        status: 429,
        contentType: "application/json",
        headers: { "Retry-After": "0" },
        body: JSON.stringify({ error: "Rate limited" }),
      });
      return;
    }
    if (attempts === 2) {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "Provider unavailable" }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        movies: [
          {
            id: "retry-film",
            slug: "retry-film",
            title: "Retry Film",
            releaseYear: 2026,
            genres: ["Drama"],
            overview: "A resilient film.",
            poster: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
            backdrop: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
            rating: 7,
            director: "Test Director",
            runtime: null,
            language: "EN",
            cast: [],
            reviews: [],
            trailerKey: null,
            source: "catalog",
          },
        ],
        nextCursor: null,
        total: 1,
      }),
    });
  });

  await page.goto("/en/movies", { waitUntil: "networkidle" });
  await page.getByRole("searchbox", { name: "Search movies" }).fill("retry film");
  await expect.poll(() => attempts, { timeout: 15_000 }).toBe(3);
  await expect(page.getByRole("heading", { name: "Retry Film" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole("heading", { name: "Films for tonight" })).toBeVisible();
});
