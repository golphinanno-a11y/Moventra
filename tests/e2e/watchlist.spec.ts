import { expect, test } from "@playwright/test";

const actorPath = "/en/actors/cillian-murphy";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/watchlist");
  expect(response.ok()).toBeTruthy();
});

test("keeps an optimistic update through refresh while offline and syncs when online", async ({
  page,
  context,
}) => {
  await page.goto(actorPath, { waitUntil: "domcontentloaded" });
  const addButton = page.getByRole("button", {
    name: "Add Cillian Murphy to watchlist",
  });
  await expect(addButton).toBeEnabled();
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        const cached = await caches.match(window.location.href);
        return Boolean(registration?.active && cached);
      })
    )
    .toBe(true);

  await context.setOffline(true);
  await addButton.click();
  await expect(
    page.getByRole("button", { name: "Remove Cillian Murphy from watchlist" })
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Remove Cillian Murphy from watchlist" })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "removed from your watchlist"
  );
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(
    page.getByRole("button", { name: "Remove Cillian Murphy from watchlist" })
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText("added to your watchlist");

  // Refresh while still offline: LocalStorage + IndexedDB + SW offline cache preserve optimistic state
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("button", { name: "Remove Cillian Murphy from watchlist" })
  ).toBeVisible();

  await context.setOffline(false);
  await expect
    .poll(async () => {
      const response = await page.request.get("/api/watchlist");
      const payload = (await response.json()) as {
        records: Array<{ slug: string; present: boolean }>;
      };
      return payload.records.find((record) => record.slug === "cillian-murphy")
        ?.present;
    })
    .toBe(true);

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("button", { name: "Remove Cillian Murphy from watchlist" })
  ).toBeVisible();
});

test("merges simultaneous edits from two tabs using their vector clocks", async ({
  page,
  context,
}) => {
  await page.goto(actorPath, { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("button", { name: "Add Cillian Murphy to watchlist" })
  ).toBeEnabled();
  const secondTab = await context.newPage();
  await secondTab.goto(actorPath, { waitUntil: "domcontentloaded" });
  await expect(
    secondTab.getByRole("button", { name: "Add Cillian Murphy to watchlist" })
  ).toBeEnabled();

  await Promise.all([
    page.getByRole("button", { name: "Add Cillian Murphy to watchlist" }).click(),
    secondTab
      .getByRole("button", { name: "Add Cillian Murphy to watchlist" })
      .click(),
  ]);
  await expect(
    page.getByRole("button", { name: "Remove Cillian Murphy from watchlist" })
  ).toBeVisible();
  await expect(
    secondTab.getByRole("button", {
      name: "Remove Cillian Murphy from watchlist",
    })
  ).toBeVisible();

  const updatedAt = new Date(Date.now() + 60_000).toISOString();
  const conflict = await page.request.post("/api/watchlist", {
    data: {
      records: [
        {
          actorId: "act-001",
          slug: "cillian-murphy",
          name: "Cillian Murphy",
          profileImage: "https://images.unsplash.com/cillian",
          present: true,
          clock: { deviceAlpha: 1 },
          updatedAt,
          clientId: "deviceAlpha",
        },
        {
          actorId: "act-001",
          slug: "cillian-murphy",
          name: "Cillian Murphy",
          profileImage: "https://images.unsplash.com/cillian",
          present: false,
          clock: { deviceBeta: 1 },
          updatedAt: new Date(Date.parse(updatedAt) + 1_000).toISOString(),
          clientId: "deviceBeta",
        },
      ],
    },
  });
  expect(conflict.ok()).toBeTruthy();
  const response = (await conflict.json()) as {
    records: Array<{ present: boolean; clock: Record<string, number> }>;
  };
  const resolved = response.records[response.records.length - 1];
  expect(resolved.present).toBe(false);
  expect(resolved.clock).toMatchObject({
    deviceAlpha: 1,
    deviceBeta: 1,
  });
});

test("rolls back optimistic updates when the server rejects them", async ({
  page,
  context,
}) => {
  await page.goto(actorPath, { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("button", { name: "Add Cillian Murphy to watchlist" })
  ).toBeEnabled();
  const secondTab = await context.newPage();
  await secondTab.goto(actorPath, { waitUntil: "domcontentloaded" });
  await expect(
    secondTab.getByRole("button", { name: "Add Cillian Murphy to watchlist" })
  ).toBeEnabled();
  await page.route("**/api/watchlist", async (route) => {
    if (route.request().method() === "POST") {
      await new Promise((resolve) => setTimeout(resolve, 300));
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "Mock server unavailable" }),
      });
      return;
    }
    await route.continue();
  });

  await page
    .getByRole("button", { name: "Add Cillian Murphy to watchlist" })
    .click();
  await expect(
    secondTab.getByRole("button", { name: "Remove Cillian Murphy from watchlist" })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Add Cillian Murphy to watchlist" })
  ).toBeVisible();
  await expect(
    secondTab.getByRole("button", { name: "Add Cillian Murphy to watchlist" })
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText(
    "Update failed and was rolled back"
  );
});
