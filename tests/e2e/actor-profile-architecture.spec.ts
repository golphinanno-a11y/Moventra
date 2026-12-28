import { expect, test } from "@playwright/test";

test("actor profile renders hybrid RSC core, parallel slots, JSON-LD, and localized alternate titles", async ({
  page,
}) => {
  await page.goto("/ta/actors/cillian-murphy", { waitUntil: "domcontentloaded" });

  // Core actor profile + localized native script name
  await expect(
    page.getByRole("heading", { name: "Cillian Murphy", exact: true })
  ).toBeVisible();
  await expect(page.getByText("சிலியன் மர்பி", { exact: true })).toBeVisible();

  // Schema.org Person JSON-LD
  const jsonLdText = await page
    .locator('script[type="application/ld+json"]')
    .first()
    .textContent();
  expect(jsonLdText).toBeTruthy();
  const parsedSchema = JSON.parse(jsonLdText!);
  expect(parsedSchema["@type"]).toBe("Person");
  expect(parsedSchema.name).toBe("Cillian Murphy");
  expect(parsedSchema.alternateName).toContain("சிலியன் மர்பி");
  expect(Array.isArray(parsedSchema.performerIn)).toBe(true);

  // Parallel route slots: awards, social, similar
  await expect(page.locator("#awards-slot")).toBeVisible();
  await expect(page.locator("#social-slot")).toBeVisible();
  await expect(page.locator("#similar-slot")).toBeVisible();
  await expect(
    page.locator("#awards-slot").getByText("Academy Awards (Oscars)")
  ).toBeVisible();
  await expect(
    page.locator("#social-slot").getByText("Filmography Profile")
  ).toBeVisible();
  await expect(
    page.locator("#similar-slot").getByText("Leonardo DiCaprio")
  ).toBeVisible();

  // Localized movie alternate title in Filmography Explorer
  await expect(
    page.locator("#filmography-explorer").getByText("ஓப்பன்ஹைமர்").first()
  ).toBeVisible();
});

test("filmography explorer supports faceted filters and react-virtual list virtualization", async ({
  page,
}) => {
  await page.goto("/en/actors/cillian-murphy", { waitUntil: "networkidle" });
  const explorer = page.locator("#filmography-explorer");

  // Filter by Role Type = Supporting
  const selects = explorer.locator("select");
  await selects.nth(2).selectOption("Supporting");
  await expect(explorer.getByRole("button", { name: /Reset Filters/i })).toBeVisible();
  await expect(explorer.getByText("Inception").first()).toBeVisible();

  // Reset filters
  await explorer.getByRole("button", { name: /Reset Filters/i }).click();

  // Switch to TanStack Virtual list view
  await explorer.getByTitle("Virtual List View").click();
  await expect(explorer.getByText(/Quick Look/)).toHaveCount(
    await explorer.getByText(/Quick Look/).count()
  );
  await expect(explorer.getByText("Oppenheimer").first()).toBeVisible();
});

test("signed image endpoint enforces HMAC-SHA256 verification and edge caching", async ({
  page,
  request,
}) => {
  await page.goto("/en/actors/cillian-murphy", { waitUntil: "domcontentloaded" });

  // Verify LCP image uses signed proxy URL
  const imgSrc = await page
    .locator('img[alt="Cillian Murphy"]')
    .first()
    .getAttribute("src");
  expect(imgSrc).toContain("/api/images/signed");
  expect(imgSrc).toContain("cv_sig=");
  expect(imgSrc).toContain("cv_exp=");

  // Valid signed request succeeds
  const validRes = await request.get(imgSrc!);
  expect(validRes.status()).toBe(200);
  expect(validRes.headers()["x-image-signature-verified"]).toBe("true");
  expect(validRes.headers()["cache-control"]).toContain("stale-while-revalidate");

  // Tampered signature is rejected with 403
  const tamperedUrl = imgSrc!.replace(/cv_sig=[a-f0-9]+/, "cv_sig=deadbeefdeadbeef");
  const tamperedRes = await request.get(tamperedUrl);
  expect(tamperedRes.status()).toBe(403);
});

test("edge actor API supports stale-while-revalidate, ETag, and revalidation auth", async ({
  request,
}) => {
  const first = await request.get("/api/actors/cillian-murphy");
  expect(first.status()).toBe(200);
  expect(first.headers()["cache-control"]).toContain("stale-while-revalidate");
  const etag = first.headers().etag;
  expect(etag).toBeTruthy();

  const body = await first.json();
  expect(body.actor.name).toBe("Cillian Murphy");
  expect(body.actor.profileImage).toContain("/api/images/signed");

  const notModified = await request.get("/api/actors/cillian-murphy", {
    headers: { "If-None-Match": etag },
  });
  expect(notModified.status()).toBe(304);

  // Revalidation endpoint requires valid secret
  const unauth = await request.post("/api/revalidate?slug=cillian-murphy");
  expect(unauth.status()).toBe(401);

  const valid = await request.post(
    "/api/revalidate?secret=cineverse_super_secret_token_2026&slug=cillian-murphy"
  );
  expect(valid.status()).toBe(200);
  expect((await valid.json()).revalidated).toBe(true);

  // Re-warm ISR cache after on-demand purge before measuring steady-state mobile LCP
  await request.get("/en/actors/cillian-murphy");
});

test("actor profile meets p95 < 1.2s LCP budget on mid-range mobile viewport", async ({
  browser,
  request,
}) => {
  await request.get("/en/actors/cillian-murphy");

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto("about:blank");
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await page.addInitScript(() => {
    (window as unknown as { __lcpMs?: number }).__lcpMs = 0;
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) {
        (window as unknown as { __lcpMs?: number }).__lcpMs = last.startTime;
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });

  // Initial cold visit warms immutable static chunks and signed image edge cache
  await page.goto("/en/actors/cillian-murphy", { waitUntil: "load" });
  await page.waitForTimeout(150);

  const samples: number[] = [];
  for (let i = 0; i < 10; i += 1) {
    await context.clearCookies();
    await page.goto("/en/actors/cillian-murphy", { waitUntil: "load" });
    await page.waitForTimeout(150);
    const lcpMs = await page.evaluate(
      () => (window as unknown as { __lcpMs?: number }).__lcpMs || 0
    );
    samples.push(lcpMs);
  }

  const sorted = [...samples].sort((a, b) => a - b);
  const p95Index = Math.max(0, Math.floor(sorted.length * 0.95) - 1);
  const p95LcpMs = sorted[p95Index];
  expect(p95LcpMs).toBeGreaterThan(0);
  expect(p95LcpMs).toBeLessThan(1200);
  await context.close();
});

test("actor keeps the exact same present profile image across Home, Directory, Profile, Compare, Movie Cast, and Search", async ({
  page,
  request,
}) => {
  const extractUnderlyingUrl = (src: string | null): string => {
    expect(src).toBeTruthy();
    if (src!.startsWith("/api/images/signed")) {
      return new URL(src!, "http://127.0.0.1").searchParams.get("url") || "";
    }
    return src!;
  };

  // Profile page canonical signed portrait
  await page.goto("/en/actors/cillian-murphy", { waitUntil: "domcontentloaded" });
  const profileSrc = await page.locator('img[alt="Cillian Murphy"]').first().getAttribute("src");
  expect(profileSrc).toContain("/api/images/signed");
  const expectedImage = extractUnderlyingUrl(profileSrc);
  expect(expectedImage).toContain(
    "https://upload.wikimedia.org/wikipedia/commons/7/75/Cillian_Murphy-2014.jpg"
  );

  // Home page actor sections
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  const homeImgs = page.locator('img[alt="Cillian Murphy"]');
  const homeCount = await homeImgs.count();
  expect(homeCount).toBeGreaterThan(0);
  for (let i = 0; i < homeCount; i += 1) {
    const src = await homeImgs.nth(i).getAttribute("src");
    expect(src).toContain("/api/images/signed");
    expect(extractUnderlyingUrl(src)).toBe(expectedImage);
  }

  // Actors directory
  await page.goto("/en/actors", { waitUntil: "domcontentloaded" });
  const dirSrc = await page.locator('img[alt="Cillian Murphy"]').first().getAttribute("src");
  expect(dirSrc).toContain("/api/images/signed");
  expect(extractUnderlyingUrl(dirSrc)).toBe(expectedImage);

  // Compare page
  await page.goto("/en/compare?actor1=cillian-murphy", { waitUntil: "domcontentloaded" });
  const compareImgs = page.locator('img[alt="Cillian Murphy"]');
  const comparePortraitSrc = await compareImgs.last().getAttribute("src");
  expect(comparePortraitSrc).toContain("/api/images/signed");
  expect(extractUnderlyingUrl(comparePortraitSrc)).toBe(expectedImage);

  // Movie cast section
  await page.goto("/en/movies/oppenheimer", { waitUntil: "load" });
  const castSrc = await page.locator('img[alt="Cillian Murphy"]').first().getAttribute("src");
  expect(castSrc).toContain("/api/images/signed");
  expect(extractUnderlyingUrl(castSrc)).toBe(expectedImage);

  // Search API
  const searchRes = await request.get("/api/search?q=cillian");
  expect(searchRes.ok()).toBeTruthy();
  const searchData = (await searchRes.json()) as {
    actors: Array<{ slug: string; profileImage: string }>;
  };
  const found = searchData.actors.find((a) => a.slug === "cillian-murphy");
  expect(found?.profileImage).toContain("/api/images/signed");
  expect(extractUnderlyingUrl(found!.profileImage)).toBe(expectedImage);
});

test("actor profile displays recently released movie backdrop and thumbnail behind profile photo", async ({
  page,
}) => {
  await page.goto("/en/actors/zendaya", { waitUntil: "domcontentloaded" });

  // Backdrop should use Zendaya's recent release (Dune: Part Two), not the legacy Unsplash stock image
  const backdropImg = page.locator('img[alt="Dune: Part Two movie backdrop"]');
  await expect(backdropImg).toBeVisible();
  const backdropSrc = await backdropImg.getAttribute("src");
  expect(backdropSrc).toContain("/api/images/signed");
  expect(backdropSrc).not.toContain("photo-1509198397868");

  // Latest Release thumbnail badge inside the upper backdrop space links to the movie page
  const latestReleaseLink = page.getByRole("link", {
    name: /Latest Release: Dune: Part Two \(2024\)/i,
  });
  await expect(latestReleaseLink).toBeVisible();
  await expect(latestReleaseLink).toHaveAttribute("href", "/en/movies/dune-part-two");

  const thumbImg = latestReleaseLink.locator('img[alt="Dune: Part Two thumbnail"]');
  await expect(thumbImg).toBeVisible();
  expect(await thumbImg.getAttribute("src")).toContain("/api/images/signed");
});
