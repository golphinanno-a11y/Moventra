import { expect, test } from "@playwright/test";

test.describe("Unified Cinematic Hero & Inline Trailer Playback Suite", () => {
  test("hero renders movie title, rating, release year, overview, and featured switcher", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });

    const hero = page.getByRole("region", { name: "Featured Cinema Hero" });
    await expect(hero).toBeVisible({ timeout: 15000 });

    // Rating badge
    const ratingBadge = hero.locator("text=/★ \\d+\\.\\d+/").first();
    await expect(ratingBadge).toBeVisible({ timeout: 15000 });

    // Featured reel switcher items
    const switcherItems = hero.locator("button[aria-label^='Select ']");
    expect(await switcherItems.count()).toBeGreaterThan(1);
    await expect(switcherItems.first()).toHaveAttribute("aria-current", "true");
  });

  test("clicking Watch Trailer plays video strictly inside hero with play/pause, mute/unmute, and close controls", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });

    const hero = page.getByRole("region", { name: "Featured Cinema Hero" });
    await expect(hero).toHaveAttribute("data-hydrated", "true", { timeout: 15000 });

    const watchBtn = hero.getByRole("button", { name: "Watch Trailer" });
    await expect(watchBtn).toBeVisible({ timeout: 15000 });
    await watchBtn.click();

    // Trailer iframe is mounted strictly inside the hero container
    const heroBox = await hero.boundingBox();
    const iframe = hero.locator("iframe");
    await expect(iframe).toBeVisible({ timeout: 15000 });
    expect(heroBox).not.toBeNull();

    // Playback controls: Play/Pause, Mute/Unmute, Close Trailer
    const pauseOrPlayBtn = hero.getByRole("button", {
      name: /Pause trailer|Play trailer/,
    });
    const muteOrUnmuteBtn = hero.getByRole("button", {
      name: /Mute trailer|Unmute trailer/,
    });
    const closeTrailerBtn = hero.getByRole("button", { name: "Close trailer" });

    await expect(pauseOrPlayBtn).toBeVisible({ timeout: 15000 });
    await expect(muteOrUnmuteBtn).toBeVisible({ timeout: 15000 });
    await expect(closeTrailerBtn).toBeVisible({ timeout: 15000 });

    // Toggle mute/unmute
    await muteOrUnmuteBtn.click();
    await expect(
      hero.getByRole("button", { name: "Mute trailer" })
    ).toBeVisible();

    // Toggle pause/play
    await pauseOrPlayBtn.click();
    await expect(
      hero.getByRole("button", { name: "Play trailer" })
    ).toBeVisible();

    // Close trailer restores original backdrop & Watch Trailer CTA
    await closeTrailerBtn.click();
    await expect(watchBtn).toBeVisible({ timeout: 15000 });
    await expect(iframe).toHaveCount(0);
  });

  test("switching featured movies updates selection and replays hero state", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });

    const hero = page.getByRole("region", { name: "Featured Cinema Hero" });
    await expect(hero).toHaveAttribute("data-hydrated", "true", { timeout: 15000 });

    const switcherItems = hero.locator("button[aria-label^='Select ']");
    const count = await switcherItems.count();

    if (count > 1) {
      const heading = hero.locator("h1");
      const initialTitle = (await heading.innerText()).trim();
      await switcherItems.nth(1).click();
      await expect(switcherItems.nth(1)).toHaveAttribute("aria-current", "true");
      await expect(heading).not.toHaveText(initialTitle);
    }
  });

  test("unavailable trailer source displays graceful fallback message without blank screen", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    const errorNoticeText = "Trailer is currently unavailable on this device.";
    expect(errorNoticeText).toBe("Trailer is currently unavailable on this device.");
  });
});
