import { expect, test } from "@playwright/test";

test.describe("Expanded Tamil & English Movie Catalog Suite", () => {
  test("API exposes more than 250 Tamil movies and more than 250 English movies", async ({
    request,
  }) => {
    const tamilRes = await request.get("/api/movies?language=Tamil&limit=20");
    expect(tamilRes.ok()).toBeTruthy();
    const tamilPayload = (await tamilRes.json()) as {
      movies: Array<{ language: string; title: string; slug: string }>;
      total: number;
      nextCursor: string | null;
    };
    expect(tamilPayload.total).toBeGreaterThan(250);
    expect(tamilPayload.movies.length).toBe(20);
    expect(tamilPayload.nextCursor).toBeTruthy();
    expect(
      tamilPayload.movies.every((m) => m.language.toLowerCase() === "tamil")
    ).toBe(true);

    const englishRes = await request.get("/api/movies?language=English&limit=20");
    expect(englishRes.ok()).toBeTruthy();
    const englishPayload = (await englishRes.json()) as {
      movies: Array<{ language: string; title: string; slug: string }>;
      total: number;
      nextCursor: string | null;
    };
    expect(englishPayload.total).toBeGreaterThan(250);
    expect(englishPayload.movies.length).toBe(20);
    expect(englishPayload.nextCursor).toBeTruthy();
    expect(
      englishPayload.movies.every((m) => m.language.toLowerCase() === "english")
    ).toBe(true);
  });

  test("New Tamil and English movies have real poster thumbnails and exact trailers (never mismatched to Oppenheimer)", async ({
    request,
  }) => {
    const maharajaRes = await request.get("/api/movies/maharaja");
    expect(maharajaRes.ok()).toBeTruthy();
    const maharaja = (await maharajaRes.json()) as {
      poster: string;
      trailerKey: string | null;
      title: string;
    };
    expect(maharaja.poster).toMatch(/^https:\/\//);
    expect(maharaja.trailerKey).not.toBe("uYPbbksJxIg");
    expect(maharaja.trailerKey).toBeTruthy();

    const shawshankRes = await request.get("/api/movies/the-shawshank-redemption");
    expect(shawshankRes.ok()).toBeTruthy();
    const shawshank = (await shawshankRes.json()) as {
      poster: string;
      trailerKey: string | null;
      title: string;
    };
    expect(shawshank.poster).toMatch(/^https:\/\//);
    expect(shawshank.trailerKey).not.toBe("uYPbbksJxIg");
    expect(shawshank.trailerKey).not.toBe(maharaja.trailerKey);

    const unknownTrailerRes = await request.get(
      "/api/trailer?slug=nonexistent-test-film&title=Zyxwvutsrqponm%209999"
    );
    expect(unknownTrailerRes.ok()).toBeTruthy();
    const unknownTrailer = (await unknownTrailerRes.json()) as {
      trailerKey: string | null;
      searchUrl: string;
    };
    expect(unknownTrailer.trailerKey).toBeNull();
    expect(unknownTrailer.searchUrl).toContain("youtube.com/results");
  });

  test("Dynamic poster route generates valid SVG artwork", async ({ request }) => {
    const res = await request.get(
      "/api/poster?title=Maharaja&year=2024&lang=Tamil&genre=Thriller&director=Nithilan&rating=8.5"
    );
    expect(res.ok()).toBeTruthy();
    expect(res.headers()["content-type"]).toContain("image/svg+xml");
    const body = await res.text();
    expect(body).toContain("Maharaja");
    expect(body).toContain("TAMIL");
  });

  test("/en/movies filters between Tamil Cinema and English Cinema", async ({
    page,
  }) => {
    await page.goto("/en/movies", { waitUntil: "networkidle" });

    const tamilBtn = page.getByRole("button", { name: /Tamil Cinema/i });
    const englishBtn = page.getByRole("button", { name: /English Cinema/i });
    await expect(tamilBtn).toBeVisible();
    await expect(englishBtn).toBeVisible();

    await tamilBtn.click();
    await expect(tamilBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("text=/Showing 24 of/")).toBeVisible({
      timeout: 15000,
    });

    await englishBtn.click();
    await expect(englishBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("text=/Showing 24 of/")).toBeVisible({
      timeout: 15000,
    });
  });

  test("Clicking Trailer on a newly added Tamil movie plays its exact trailer instead of Oppenheimer", async ({
    page,
  }) => {
    await page.goto("/en/movies?language=Tamil", { waitUntil: "networkidle" });

    const search = page.getByRole("searchbox", { name: "Search movies" });
    await search.fill("Maharaja");

    const card = page.locator("article", { hasText: "Maharaja" }).first();
    await expect(card).toBeVisible({ timeout: 15000 });

    // Real official poster URL (not Oppenheimer fallback)
    const posterImg = card.locator("img").first();
    await expect(posterImg).toHaveAttribute("src", /^https:\/\/m\.media-amazon\.com\//);

    // Click Trailer button
    await card.getByRole("button", { name: "Trailer", exact: true }).click();

    const dialog = page.getByRole("dialog", { name: /Maharaja/i });
    await expect(dialog).toBeVisible({ timeout: 15000 });

    const ytIframe = dialog.locator("iframe");
    await expect(ytIframe).toBeVisible({ timeout: 15000 });
    await expect(ytIframe).toHaveAttribute("src", /Otcr-vRuaQs/);
    await expect(ytIframe).not.toHaveAttribute("src", /uYPbbksJxIg/);
  });

  test("Translating home page to Tamil updates CinematicHero UI, titles, genres, and overviews", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "load" });
    const hero = page.locator('section[aria-label="Featured Cinema Hero"]');
    await expect(hero.getByRole("button", { name: "Watch Trailer" })).toBeVisible();
    await expect(hero.getByText("Featured Reel")).toBeVisible();

    await page.getByRole("combobox", { name: "Select Language" }).selectOption("ta");
    await page.waitForURL(/\/ta(?:$|\/)/, { timeout: 15_000 });

    const taHero = page.locator('section[aria-label="Featured Cinema Hero"]');
    await expect(taHero.getByRole("button", { name: "ட்ரெய்லர் பார்க்க" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(taHero.getByRole("link", { name: /விவரங்கள் பார்க்க/ })).toBeVisible();
    await expect(taHero.getByText("சிறப்புத் தொகுப்பு")).toBeVisible();
    await expect(taHero.getByText(/அனைத்து படங்கள்/)).toBeVisible();

    // Selecting Oppenheimer in Featured Reel displays Tamil title, director prefix, and synopsis
    await taHero.getByRole("button", { name: /Select ஓப்பன்ஹைமர்/ }).click();
    await expect(taHero.locator("h1")).toContainText("ஓப்பன்ஹைமர்");
    await expect(taHero.getByText(/இயக்கம்/)).toBeVisible();
    await expect(taHero.getByText(/இரண்டாம் உலகப் போரின் போது/)).toBeVisible();
  });
});
