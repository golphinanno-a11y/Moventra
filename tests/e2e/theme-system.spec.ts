import { expect, test } from "@playwright/test";

test("SSR injects theme-* class from cookie without flash and enforces nonce-based CSP for inline styles", async ({
  page,
  request,
}) => {
  const ssrRes = await request.get("/en", {
    headers: { Cookie: "cineverse-theme=light" },
  });
  expect(ssrRes.status()).toBe(200);
  const csp = ssrRes.headers()["content-security-policy"] ?? "";
  expect(csp).toMatch(/style-src 'self' 'nonce-[A-Za-z0-9+/=]+'/);
  expect(csp.split(";").find((d) => d.trim().startsWith("style-src "))).not.toContain(
    "'unsafe-inline'"
  );

  const html = await ssrRes.text();
  expect(html).toContain('class="theme-light"');
  expect(html).toContain('data-theme="light"');
  expect(html).toContain('data-resolved-theme="light"');
  expect(html).toMatch(/<style[^>]+nonce="/);
  expect(html).toMatch(/<script[^>]+nonce="/);

  const violations: string[] = [];
  await page.addInitScript(() => {
    window.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { __cspViolations?: string[] }).__cspViolations ??= [];
      (window as unknown as { __cspViolations?: string[] }).__cspViolations!.push(
        `${event.violatedDirective}:${event.blockedURI}`
      );
    });
  });

  await page.goto("/en", { waitUntil: "load" });
  const domViolations = await page.evaluate(
    () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? []
  );
  const styleAndScriptTagViolations = domViolations.filter(
    (entry) => !entry.startsWith("script-src:eval")
  );
  expect(styleAndScriptTagViolations).toEqual(violations);
});

test("lazy theme chunks load on demand, Framer Motion menu toggles cleanly, and CLS stays 0", async ({
  page,
}) => {
  await page.goto("/en/actors/cillian-murphy", { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  await page.evaluate(() => {
    (window as unknown as { __toggleCls?: number }).__toggleCls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & {
          value?: number;
          hadRecentInput?: boolean;
        };
        if (!shift.hadRecentInput && shift.value) {
          (window as unknown as { __toggleCls: number }).__toggleCls += shift.value;
        }
      }
    }).observe({ type: "layout-shift", buffered: false });
  });

  // Select Light theme via accessible Framer Motion listbox and verify only Light & Dark options exist
  await page.getByRole("button", { name: "Select specific theme" }).click();
  const listbox = page.getByRole("listbox", { name: "Available themes" });
  await expect(listbox).toBeVisible();
  await expect(listbox.getByRole("option")).toHaveCount(2);
  await expect(listbox.getByRole("option", { name: /Light theme/i })).toBeVisible();
  await expect(listbox.getByRole("option", { name: /Dark theme/i })).toBeVisible();
  await expect(listbox.getByRole("option", { name: /System theme/i })).toHaveCount(0);
  await expect(listbox.getByRole("option", { name: /High contrast theme/i })).toHaveCount(0);

  await listbox.getByRole("option", { name: /Light theme/i }).click();

  await expect(page.locator("html")).toHaveAttribute("data-resolved-theme", "light");
  await expect(page.locator("html")).toHaveClass(/theme-light/);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.themeChunks ?? "")
    )
    .toContain("light");

  // Verify crisp contrast of headings, actor profile name (white over cover backdrop), body, and footer in Light Theme
  const lightChecks = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const actorName = document.querySelector("h1.actor-profile-name");
    const actorNameStyle = actorName ? getComputedStyle(actorName) : null;
    const sectionHeading = document.querySelector("h2, h3");
    const sectionHeadingStyle = sectionHeading ? getComputedStyle(sectionHeading) : null;
    const footer = document.querySelector("footer");
    const footerStyle = footer ? getComputedStyle(footer) : null;
    return {
      bodyBg: body.backgroundColor,
      bodyColor: body.color,
      actorNameColor: actorNameStyle?.color ?? null,
      sectionHeadingColor: sectionHeadingStyle?.color ?? null,
      footerBg: footerStyle?.backgroundColor ?? null,
    };
  });
  expect(lightChecks.bodyBg).toBe("rgb(248, 250, 252)");
  expect(lightChecks.bodyColor).toBe("rgb(15, 23, 42)");
  expect(lightChecks.actorNameColor).toBe("rgb(255, 255, 255)");
  expect(lightChecks.sectionHeadingColor).toBe("rgb(15, 23, 42)");
  expect(lightChecks.footerBg).toBe("rgb(241, 245, 249)");

  // Switch back to Dark theme and verify lazy chunk + zero layout shift
  await page.getByRole("button", { name: "Select specific theme" }).click();
  await page.getByRole("option", { name: /Dark theme/i }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-resolved-theme",
    "dark"
  );
  await expect(page.locator("html")).toHaveClass(/theme-dark/);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.themeChunks ?? "")
    )
    .toContain("dark");

  await page.waitForTimeout(300);
  const toggleCls = await page.evaluate(
    () => (window as unknown as { __toggleCls?: number }).__toggleCls ?? 0
  );
  expect(toggleCls).toBeLessThan(0.001);
});

test("Theme API per-route overrides keep trailers in dark and docs in light while respecting reduced motion", async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();

  // Set global user preference to light, then navigate to trailer / movie route (dark override)
  await page.goto("/en", { waitUntil: "load" });
  await page.getByRole("button", { name: "Select specific theme" }).click();
  await page.getByRole("option", { name: /Light theme/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await page.goto("/en/movies/challengers", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("data-route-theme", "dark");
  const movieOverrideBg = await page
    .locator('[data-theme-override="dark"]')
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(movieOverrideBg).toBe("rgb(8, 8, 8)");

  // Verify light metadata pills (year, runtime, genres) render with black text in Light Theme
  const pillColors = await page
    .locator(".movie-details-meta > span")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
  expect(pillColors.length).toBeGreaterThan(2);
  for (const color of pillColors) {
    expect(color).toBe("rgb(0, 0, 0)");
  }

  // Switch global preference to dark, then navigate to docs route (light override)
  await page.getByRole("button", { name: "Select specific theme" }).click();
  await page.getByRole("option", { name: /Dark theme/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.goto("/en/docs", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-route-theme", "light");
  const docsBg = await page
    .locator('[data-theme-override="light"]')
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(docsBg).toBe("rgb(255, 255, 255)");

  await context.close();
});

test("per-user DB persistence syncs theme preference across separate devices/contexts", async ({
  browser,
}) => {
  const userName = `ThemeCrossDevice-${Date.now()}`;
  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await pageA.request.post("/api/reviews/session", {
    data: { token: "e2e-review-token", name: userName },
  });
  await pageA.goto("/en", { waitUntil: "load" });
  await pageA.getByRole("button", { name: "Select specific theme" }).click();
  await pageA.getByRole("option", { name: /Light theme/i }).click();
  await expect(pageA.locator("html")).toHaveAttribute("data-theme", "light");

  // Verify homepage Light Theme contrast on MovieCard & preserved Hero text
  const homeLightContrast = await pageA.evaluate(() => {
    const firstCard = document.querySelector("article");
    const cardHeading = firstCard?.querySelector("h3");
    const trailerBtn = firstCard?.querySelectorAll("button");
    const lastBtn = trailerBtn?.[trailerBtn.length - 1];
    const heroHeading = document.querySelector(".cinematic-hero-stage h1");
    return {
      cardBg: firstCard ? getComputedStyle(firstCard).backgroundColor : null,
      cardHeadingColor: cardHeading ? getComputedStyle(cardHeading).color : null,
      trailerBtnColor: lastBtn ? getComputedStyle(lastBtn).color : null,
      heroHeadingColor: heroHeading ? getComputedStyle(heroHeading).color : null,
    };
  });
  expect(homeLightContrast.cardBg).toBe("rgb(255, 255, 255)");
  expect(homeLightContrast.cardHeadingColor).toBe("rgb(15, 23, 42)");
  expect(homeLightContrast.trailerBtnColor).toBe("rgb(15, 23, 42)");
  expect(homeLightContrast.heroHeadingColor).toBe("rgb(255, 255, 255)");

  await contextA.close();

  // Separate device/context with empty localStorage & theme cookie signs in as same user
  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  await pageB.request.post("/api/reviews/session", {
    data: { token: "e2e-review-token", name: userName },
  });
  await pageB.goto("/en", { waitUntil: "load" });
  await expect(pageB.locator("html")).toHaveAttribute("data-theme", "light", {
    timeout: 10_000,
  });
  await contextB.close();
});
