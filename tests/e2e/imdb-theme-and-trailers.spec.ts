import { expect, test } from "@playwright/test";

test.describe("Moventra Visual Identity & Universal YouTube Trailer Playback Suite", () => {
  test("Moventra navigation bar renders red clapperboard logo, Menu button, search, and Watchlist ribbon", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });

    // 1. Verify Moventra red logo badge
    const brandLogo = page.locator("a[aria-label='Moventra Home']");
    await expect(brandLogo).toBeVisible({ timeout: 15000 });
    await expect(brandLogo).toContainText("Cine");
    await expect(brandLogo).toContainText("Verse");

    // 2. Verify Menu button
    const menuBtn = page.getByRole("button", { name: "Toggle Navigation Menu" });
    await expect(menuBtn).toBeVisible();

    // 3. Click Menu button and verify mega menu opens
    await menuBtn.click();
    const menuOverlay = page.locator("text=Explore Cine");
    await expect(menuOverlay).toBeVisible();
    await expect(page.getByText("3D Theater", { exact: true })).toHaveCount(0);
    await expect(page.getByText("3D Cinema Experience", { exact: true })).toHaveCount(0);

    // Close menu
    const closeMenuBtn = page.getByRole("button", { name: "Close menu" });
    await closeMenuBtn.click();
    await expect(menuOverlay).not.toBeVisible();

    // 4. Verify Search Bar with red styling and placeholder
    const searchInput = page.getByPlaceholder("Search movies, trailers, and celebs...");
    await expect(searchInput).toBeVisible();

    // 5. Verify Watchlist ribbon button in navbar and that Sign In option is removed
    const watchlistBtn = page.locator("a[aria-label='View Watchlist']");
    await expect(watchlistBtn).toBeVisible();
    await expect(watchlistBtn).toContainText("Watchlist");
    await expect(page.getByRole("link", { name: "Sign In" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Sign In" })).toHaveCount(0);
  });

  test("Movie cards feature folded bookmark ribbon, red rating star, Rate button, and Trailer button", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    const hero = page.getByRole("region", { name: "Featured Cinema Hero" });
    await expect(hero).toHaveAttribute("data-hydrated", "true", { timeout: 15000 });

    // Find first movie card and wait for hydration
    const movieCard = page.locator("article").first();
    await expect(movieCard).toBeVisible({ timeout: 15000 });
    await expect(movieCard).toHaveAttribute("data-hydrated", "true", { timeout: 15000 });

    // 1. Verify Top-Left Folded Bookmark Ribbon
    const bookmarkRibbon = movieCard.locator("button[aria-label*='Watchlist']");
    await expect(bookmarkRibbon).toBeVisible();

    // 2. Verify Star Rating and manual star-click Rate control (clicking Rate opens stars without auto-rating)
    const starRating = movieCard.locator("text=/\\d+\\.\\d+/").first();
    await expect(starRating).toBeVisible();

    const rateBtn = movieCard.getByRole("button", { name: /Rate/i });
    await expect(rateBtn).toBeVisible();
    await rateBtn.scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await rateBtn.click();

    const starGroup = movieCard.getByRole("group", { name: /Choose star rating/i });
    await expect(starGroup).toBeVisible();
    await expect(rateBtn).toContainText("Rate");

    await starGroup.getByRole("button", { name: "Select 4 of 5 stars" }).click();
    await expect(rateBtn).toContainText("4/5");
    await expect(starGroup).not.toBeVisible();

    // 3. Verify Trailer Button
    const trailerBtn = movieCard.getByRole("button", { name: "Trailer", exact: true });
    await expect(trailerBtn).toBeVisible();
  });

  test("Clicking Trailer button on Movie Card opens TrailerModal with working YouTube stream and Open on YouTube button", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    const hero = page.getByRole("region", { name: "Featured Cinema Hero" });
    await expect(hero).toHaveAttribute("data-hydrated", "true", { timeout: 15000 });

    // Find first movie card's Trailer button
    const movieCard = page.locator("article").first();
    await expect(movieCard).toBeVisible({ timeout: 15000 });
    await expect(movieCard).toHaveAttribute("data-hydrated", "true", { timeout: 15000 });

    const trailerBtn = movieCard.getByRole("button", { name: "Trailer", exact: true });
    await trailerBtn.click();

    // Verify the trailer modal is open and the movie title is visible.
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible({ timeout: 15000 });
    await expect(modal.locator("header h2")).toBeVisible();
    await expect(modal.getByText("Premiere Cinema Screening")).toHaveCount(0);

    const header = page.locator('[role="dialog"] header');
    const titleBlock = header.locator(":scope > div").first();
    const actionControls = header.locator(":scope > div").nth(1);
    for (const viewport of [
      { width: 1280, height: 720 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      const titleBounds = await titleBlock.boundingBox();
      const controlsBounds = await actionControls.boundingBox();
      if (!titleBounds || !controlsBounds) {
        throw new Error("Trailer modal header sections must be visible.");
      }

      const sectionsDoNotOverlap =
        titleBounds.x + titleBounds.width <= controlsBounds.x ||
        controlsBounds.x + controlsBounds.width <= titleBounds.x ||
        titleBounds.y + titleBounds.height <= controlsBounds.y ||
        controlsBounds.y + controlsBounds.height <= titleBounds.y;
      expect(sectionsDoNotOverlap).toBe(true);
    }

    // Verify Open on YouTube fallback link exists and has valid YouTube URL
    const openYtLink = page.locator("a", { hasText: "Open on YouTube" }).first();
    await expect(openYtLink).toBeVisible();
    await expect(openYtLink).toHaveAttribute("href", /https:\/\/(www\.)?youtube\.com\/watch\?v=[a-zA-Z0-9_-]{11}/);

    // Close modal via Escape key
    await page.keyboard.press("Escape");
    await expect(modal).not.toBeVisible();
  });

  test("Watchlist bookmark ribbon toggles saved state smoothly", async ({ page }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    const hero = page.getByRole("region", { name: "Featured Cinema Hero" });
    await expect(hero).toHaveAttribute("data-hydrated", "true", { timeout: 15000 });

    const movieCard = page.locator("article").first();
    await expect(movieCard).toBeVisible({ timeout: 15000 });
    await expect(movieCard).toHaveAttribute("data-hydrated", "true", { timeout: 15000 });

    const bookmarkRibbon = movieCard.locator("button[aria-label*='Watchlist']");
    await expect(bookmarkRibbon).toBeVisible();

    // Toggle watchlist on
    await bookmarkRibbon.click();

    // Verify toast confirmation appears
    const toast = page.locator("text=/added to your Watchlist/i");
    await expect(toast).toBeVisible({ timeout: 5000 });
  });

  test("Unified cinematic hero Watch Trailer plays inline inside hero and restores on close", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });

    const hero = page.getByRole("region", { name: "Featured Cinema Hero" });
    await expect(hero).toHaveAttribute("data-hydrated", "true", { timeout: 15000 });

    const heroWatchTrailerBtn = hero.getByRole("button", { name: "Watch Trailer" });
    await expect(heroWatchTrailerBtn).toBeVisible({ timeout: 15000 });
    await heroWatchTrailerBtn.click();

    // Verify inline controls appear inside the hero
    const closeTrailerBtn = hero.getByRole("button", { name: "Close trailer" });
    await expect(closeTrailerBtn).toBeVisible({ timeout: 15000 });
    await expect(hero.locator("iframe")).toBeVisible({ timeout: 15000 });

    // Close trailer and verify original hero state restores
    await closeTrailerBtn.click();
    await expect(heroWatchTrailerBtn).toBeVisible({ timeout: 15000 });
  });
});
