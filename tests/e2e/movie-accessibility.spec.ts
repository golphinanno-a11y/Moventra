import { expect, test } from "@playwright/test";

test("movie gallery supports roving keyboard tabs and swipe controls", async ({ page }) => {
  const response = await page.goto("/en/movies/oppenheimer", {
    waitUntil: "domcontentloaded",
  });
  const contentSecurityPolicy = response?.headers()["content-security-policy"];
  expect(contentSecurityPolicy).toContain("frame-src https://www.youtube-nocookie.com");
  await expect(page.getByRole("region", { name: "Oppenheimer image gallery" })).toHaveAttribute(
    "data-hydrated",
    "true"
  );

  const imageTabs = page.getByRole("tab", { name: /Show image/ });
  await expect(imageTabs).toHaveCount(2);
  await expect(imageTabs.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(imageTabs.nth(0)).toHaveAttribute("tabindex", "0");
  await expect(imageTabs.nth(1)).toHaveAttribute("tabindex", "-1");

  await imageTabs.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(imageTabs.nth(1)).toBeFocused();
  await expect(imageTabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(imageTabs.nth(0)).toHaveAttribute("tabindex", "-1");

  await page.getByRole("button", { name: "Previous image" }).click();
  await expect(imageTabs.nth(0)).toHaveAttribute("aria-selected", "true");

  await page.getByRole("button", { name: "Pause image autoplay" }).click();
  await expect(page.getByRole("button", { name: "Play image autoplay" })).toBeVisible();
});

test("movie trailer dialog traps focus and returns it to its trigger", async ({ page }) => {
  await page.goto("/en/movies/oppenheimer", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("region", { name: "Oppenheimer image gallery" })).toHaveAttribute(
    "data-hydrated",
    "true"
  );

  const gallery = page.getByRole("region", { name: "Oppenheimer image gallery" });
  const trigger = gallery.getByRole("button", { name: "Watch trailer" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: /Oppenheimer — Official trailer/ });
  await expect(dialog).toBeVisible();
  const closeButton = page.getByRole("button", { name: "Close trailer" });
  await expect(closeButton).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(closeButton).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(closeButton).toBeFocused();
  await page.keyboard.press("Escape");

  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("movie data endpoint supports conditional requests and shared cache headers", async ({
  request,
}) => {
  const first = await request.get("/api/movies/oppenheimer");
  expect(first.ok()).toBeTruthy();
  expect(first.headers()["cache-control"]).toContain("s-maxage=300");
  const etag = first.headers().etag;
  expect(etag).toBeTruthy();

  const second = await request.get("/api/movies/oppenheimer", {
    headers: { "If-None-Match": etag },
  });
  expect(second.status()).toBe(304);
  expect(second.headers().etag).toBe(etag);
});

test("actor filmography links into the full movie page", async ({ page }) => {
  await page.goto("/en/actors/cillian-murphy", { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Oppenheimer", exact: true }).click();
  await page.getByRole("link", { name: "View full movie page" }).click();

  await expect(page).toHaveURL(/\/en\/movies\/oppenheimer$/);
  await expect(page.getByRole("heading", { name: "Oppenheimer", exact: true })).toBeVisible();
});

test("movie details overlay keeps the trailer full-width on desktop and mobile", async ({
  page,
}) => {
  await page.goto("/en/movies/oppenheimer", { waitUntil: "domcontentloaded" });

  const hero = page.getByRole("region", {
    name: "Oppenheimer movie details",
  });
  await expect(hero.getByRole("heading", { name: "Oppenheimer" })).toBeVisible();
  await expect(hero.locator("iframe")).toHaveAttribute("src", /controls=0/, {
    timeout: 10_000,
  });
  await expect(hero.getByRole("button", { name: "Watch Trailer" })).toBeVisible();

  const desktopWidth = page.viewportSize()?.width;
  expect(await hero.evaluate((element) => element.getBoundingClientRect().width)).toBe(
    desktopWidth
  );

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(hero.getByRole("heading", { name: "Oppenheimer" })).toBeVisible();
  expect(await hero.evaluate((element) => element.getBoundingClientRect().width)).toBe(390);
});

test("movie gallery performs keyed preloading of adjacent movies on hover and focus", async ({
  page,
}) => {
  const preloadCalls: string[] = [];
  await page.route(/\/api\/movies\/[^/]+$/, async (route) => {
    preloadCalls.push(route.request().url());
    await route.continue();
  });

  await page.goto("/en/movies/oppenheimer", { waitUntil: "domcontentloaded" });
  const gallery = page.getByRole("region", { name: "Oppenheimer image gallery" });
  await expect(gallery).toHaveAttribute("data-hydrated", "true");

  const moreFilmsNav = gallery.getByRole("navigation", { name: "More films" });
  const firstAdjacent = moreFilmsNav.getByRole("link").first();
  await expect(firstAdjacent).toBeVisible();

  await firstAdjacent.hover();
  await firstAdjacent.focus();
  await firstAdjacent.hover();

  await expect.poll(() => preloadCalls.length).toBe(1);
});
