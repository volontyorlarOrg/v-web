import { expect, test, type Page } from "@playwright/test";

const LOCALES = ["uz", "ru", "en"] as const;

async function isMobile(page: Page) {
  return (page.viewportSize()?.width ?? 1280) < 1024;
}

async function openNavigation(page: Page) {
  if (await isMobile(page)) {
    await page.getByRole("button", { name: /menu/i }).click();
  }
}

test.describe("locale routing", () => {
  for (const locale of LOCALES) {
    test(`the ${locale} home page renders in ${locale}`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    });
  }

  test("the prefix-less root redirects to a locale", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/(uz|ru|en)$/);
  });

  test("switching language keeps the same page", async ({ page }) => {
    await page.goto("/uz/partners");
    const header = page.getByRole("banner");
    await header.getByRole("button", { name: /Til: O‘zbekcha/ }).click();
    await page.getByRole("menuitem", { name: "Русский", exact: true }).click();
    await expect(page).toHaveURL(/\/ru\/partners$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");

    await header.getByRole("button", { name: /Язык: Русский/ }).click();
    await page.getByRole("menuitem", { name: "English", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/partners$/);
  });

  test("every page declares canonical, alternate, and social URLs", async ({
    page,
  }) => {
    await page.goto("/en/about");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    for (const locale of LOCALES) {
      await expect(
        page.locator(`link[rel="alternate"][hreflang="${locale}"]`),
      ).toHaveCount(1);
    }
    await expect(
      page.locator('link[rel="alternate"][hreflang="x-default"]'),
    ).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "http://localhost:3000/opengraph-image.png",
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      "http://localhost:3000/opengraph-image.png",
    );

    const socialImage = await page.request.get("/opengraph-image.png");
    expect(socialImage.status()).toBe(200);
    expect(socialImage.headers()["content-type"]).toBe("image/png");
  });
});

test.describe("crawler endpoints", () => {
  test("robots.txt is served and holds the unconfigured origin back", async ({
    page,
  }) => {
    const response = await page.request.get("/robots.txt");
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toContain("User-Agent: *");
    expect(body).toContain("Disallow: /");
    expect(body).not.toContain("Sitemap:");
  });

  test("sitemap.xml is served and publishes nothing without an origin", async ({
    page,
  }) => {
    const response = await page.request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("xml");

    const body = await response.text();
    expect(body).toContain("<urlset");
    expect(body).not.toContain("<loc>");
  });

  test("every page tells crawlers not to index the unconfigured origin", async ({
    page,
  }) => {
    await page.goto("/uz");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  });

  test("no ownership is claimed while the verification tokens are unset", async ({
    page,
  }) => {
    await page.goto("/uz");
    await expect(
      page.locator('meta[name="google-site-verification"]'),
    ).toHaveCount(0);
    await expect(page.locator('meta[name="yandex-verification"]')).toHaveCount(
      0,
    );
    await expect(page.locator('meta[name="msvalidate.01"]')).toHaveCount(0);
  });

  test("declares a large icon in a format a search engine can render", async ({
    page,
  }) => {
    await page.goto("/uz");
    const icons = page.locator('link[rel="icon"]');
    const count = await icons.count();
    expect(count).toBeGreaterThan(0);

    const raster: Array<{ href: string; size: number }> = [];
    for (let index = 0; index < count; index += 1) {
      const icon = icons.nth(index);
      const type = (await icon.getAttribute("type")) ?? "";
      const href = (await icon.getAttribute("href")) ?? "";
      const sizes = (await icon.getAttribute("sizes")) ?? "";
      if (type === "image/svg+xml") continue;
      raster.push({
        href,
        size: Number.parseInt(sizes.split("x")[0], 10) || 0,
      });
    }

    expect(
      raster.length,
      "an SVG-only favicon is invisible to Google",
    ).toBeGreaterThan(0);
    expect(Math.max(...raster.map((icon) => icon.size))).toBeGreaterThanOrEqual(
      48,
    );

    for (const icon of raster) {
      const response = await page.request.get(icon.href);
      expect(response.status(), icon.href).toBe(200);
    }
  });

  test("the manifest is linked, served, and points at icons that exist", async ({
    page,
  }) => {
    await page.goto("/uz");
    const href = await page
      .locator('link[rel="manifest"]')
      .getAttribute("href");
    expect(href).toBeTruthy();

    const response = await page.request.get(href!);
    expect(response.status()).toBe(200);

    const manifest = await response.json();
    expect(manifest.name).toBe("Volontyorlar");
    expect(manifest.start_url).toBe("/");

    for (const icon of manifest.icons) {
      const asset = await page.request.get(icon.src);
      expect(asset.status(), icon.src).toBe(200);
    }
  });
});

test.describe("navigation", () => {
  test("reaches the main pages from the header", async ({ page }) => {
    await page.goto("/en");
    await openNavigation(page);
    await page
      .getByRole("banner")
      .getByRole("link", { name: "About" })
      .click();
    await expect(page).toHaveURL(/\/en\/about$/);

    await openNavigation(page);
    await page
      .getByRole("banner")
      .getByRole("link", { name: "Contact" })
      .click();
    await expect(page).toHaveURL(/\/en\/contact$/);
  });

  test("every header item opens its own page", async ({ page }) => {
    const pages = [
      ["Opportunities", /\/en\/opportunities$/],
      ["For organisations", /\/en\/organisations$/],
      ["About", /\/en\/about$/],
      ["Blog", /\/en\/blog$/],
      ["Contact", /\/en\/contact$/],
    ] as const;
    await page.goto("/en");
    for (const [name, url] of pages) {
      await openNavigation(page);
      await page.getByRole("banner").getByRole("link", { name }).click();
      await expect(page).toHaveURL(url);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    }
  });

  test("the About page shows both founders with their photos", async ({ page }) => {
    await page.goto("/en/about");
    for (const name of ["Arslon Rajabov", "Abdulaziz Yusupaliev"]) {
      const photo = page.getByRole("img", { name });
      await expect(photo).toBeVisible();
      await expect
        .poll(() => photo.evaluate((img: HTMLImageElement) => (img.complete ? img.naturalWidth : 0)))
        .toBeGreaterThan(0);
    }
  });

  test("the legal pages load from the footer", async ({ page }) => {
    await page.goto("/en");
    const footer = page.getByRole("contentinfo");
    await footer.getByRole("link", { name: "Privacy" }).click();
    await expect(page).toHaveURL(/\/en\/privacy$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Terms" })
      .click();
    await expect(page).toHaveURL(/\/en\/terms$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("the join call to action stays on a verified destination", async ({
    page,
  }) => {
    await page.goto("/en");
    const cta = page
      .getByRole("main")
      .getByRole("link", { name: "Become a volunteer" })
      .first();
    const href = await cta.getAttribute("href");
    expect(href).toBe("/en/contact");
  });
});

test.describe("production information architecture", () => {
  for (const path of ["/v1", "/v2", "/v3", "/uz/v3", "/en/course"]) {
    test(`${path} is not a public route`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
    });
  }

  test("no navigation link points at an exploration route", async ({
    page,
  }) => {
    await page.goto("/uz");
    const hrefs = await page
      .locator("a[href]")
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute("href") ?? ""),
      );
    expect(hrefs.length).toBeGreaterThan(5);
    expect(hrefs.filter((href) => /\/v[123](\/|$)/.test(href))).toEqual([]);
  });

  test("an unknown URL returns a 404 page", async ({ page }) => {
    const response = await page.goto("/uz/does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });

  test("nothing overflows horizontally", async ({ page }) => {
    for (const path of ["/uz", "/en/about", "/uz/opportunities", "/uz/opportunities/spring-tree-planting"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });

  test("plain HTTP keeps transport-only headers disabled", async ({ page }) => {
    const response = await page.goto("/en");
    const headers = response?.headers() ?? {};

    expect(headers["content-security-policy"]).not.toContain(
      "upgrade-insecure-requests",
    );
    expect(headers["strict-transport-security"]).toBeUndefined();
    expect(headers["x-content-type-options"]).toBe("nosniff");
  });
});

test.describe("public volunteer profiles", () => {
  test("serves an available profile at the exact root username URL", async ({
    page,
  }, testInfo) => {
    const response = await page.goto("/aziza_uz");

    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toContain("noindex");
    await expect(page).toHaveURL(/\/aziza_uz$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Aziza Karimova",
    );
    await expect(page.getByText("@aziza_uz")).toBeVisible();
    await expect(page.getByText("+998901234567")).toBeVisible();
    await expect(page.getByText("School 110")).toBeVisible();
    await expect(page.getByText("Tashkent", { exact: true })).toBeVisible();
    const activity = page.getByRole("region", { name: "Activity" });
    await expect(activity.getByRole("listitem")).toHaveCount(3);
    const reward = activity
      .getByRole("listitem")
      .filter({ hasText: "Profile completed" });
    await expect(reward).toContainText("+50 XP");
    await expect(reward).toContainText("Oct 11, 2026");
    await expect(activity.getByText("Riverside tree planting")).toBeVisible();
    await expect(activity.getByText("3 h · +30 XP")).toBeVisible();
    await expect(activity.getByText("Community cleanup")).toBeVisible();
    await expect(activity.getByText("Community Foundation")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Instagram: @aziza.volunteers" }),
    ).toHaveAttribute("href", "https://www.instagram.com/aziza.volunteers/");
    await expect(
      page.getByRole("link", { name: /example\.com\/aziza/ }),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex.*nofollow/,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/aziza_uz$/,
    );

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    for (const theme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.reload();
      await expect(reward).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: testInfo.outputPath(`profile-reward-${theme}.png`),
        fullPage: true,
        animations: "disabled",
      });
    }
  });

  test("shows only the always-on parts of a profile whose owner hid the rest", async ({
    page,
  }) => {
    const response = await page.goto("/sardor_uz");

    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Sardor Aliyev",
    );
    await expect(page.getByText("@sardor_uz")).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Participation" }),
    ).toBeVisible();
    await expect(page.getByRole("term")).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Activity" })).toHaveCount(0);
    await expect(page.getByText("+998901234567")).toHaveCount(0);
  });

  test("normalizes uppercase usernames and does not expose hidden profiles", async ({
    page,
  }) => {
    await page.goto("/AZIZA_UZ");
    await expect(page).toHaveURL(/\/aziza_uz$/);

    const hidden = await page.goto("/hidden_user");
    expect(hidden?.status()).toBe(404);
  });

  test("redirects the private localized implementation to the root URL", async ({
    page,
  }) => {
    await page.goto("/en/profiles/aziza_uz");
    await expect(page).toHaveURL(/\/aziza_uz$/);
  });
});

test.describe("mobile menu", () => {
  test.skip(
    ({ viewport }) => (viewport?.width ?? 1280) >= 1024,
    "desktop shows inline navigation",
  );

  test("opens and closes by touch", async ({ page }) => {
    await page.goto("/en");
    const trigger = page.getByRole("button", { name: /menu/i });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await trigger.tap();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("banner").getByRole("link", { name: "About" }),
    ).toBeVisible();

    await trigger.tap();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  test("opens and closes from the keyboard", async ({ page }) => {
    await page.goto("/en");
    const trigger = page.getByRole("button", { name: /menu/i });

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });
});

test.describe("the home page", () => {
  test("opens on the hero with its two calls to action", async ({ page }) => {
    await page.goto("/en");
    const hero = page.locator('section[aria-labelledby="hero-title"]');
    await expect(hero.getByRole("heading", { level: 1 })).toHaveText("A step toward good.");
    await expect(hero.getByRole("link", { name: "Become a volunteer" })).toHaveAttribute("href", "/en/contact");
    await expect(hero.getByRole("link", { name: "See opportunities" })).toHaveAttribute("href", "#imkoniyatlar");
  });

  test("shows the live volunteer total from the backend", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByTestId("live-count")).toHaveText("4,012");
    await page.goto("/uz");
    await expect(page.getByTestId("live-count")).toHaveText("4\u00a0012");
  });

  test("lets a visitor write a name on the badge", async ({ page }) => {
    await page.goto("/en");
    const name = page.getByRole("textbox", { name: "Your name" });
    await name.fill("Aziza");
    await expect(name).toHaveValue("Aziza");
  });

  test("filters the opportunities by type", async ({ page }) => {
    await page.goto("/en");
    const section = page.locator("#imkoniyatlar");
    const cards = section.locator("ul[role=list] > li");
    await expect(cards).toHaveCount(3);

    await section.getByRole("button", { name: "Participation" }).click();
    await expect(section.getByRole("button", { name: "Participation" })).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(2);
    for (const card of await cards.all()) {
      await expect(card.getByText("Participation", { exact: true })).toBeVisible();
    }

    await section.getByRole("button", { name: "Volunteering" }).click();
    await expect(cards).toHaveCount(3);
  });

  test("checks a username against the platform rule as it is typed", async ({ page }) => {
    await page.goto("/en");
    const input = page.getByRole("textbox", { name: "Username" });
    const status = page.locator("#portfolio-username-status");

    await input.fill("Ab");
    await expect(status).toHaveText("At least 5 characters are needed.");

    await input.fill("aziza.uz");
    await expect(status).toHaveText("Only lowercase Latin letters, digits or _.");

    await input.fill("aziza_uz");
    await expect(status).toHaveText("volontyorlar.uz/aziza_uz fits. Sign up and choose it.");
  });

  test("opens the first question and toggles the rest", async ({ page }) => {
    await page.goto("/en");
    const questions = page.locator("#savollar details");
    await expect(questions).toHaveCount(7);
    await expect(questions.first()).toHaveAttribute("open", "");
    await questions.nth(2).locator("summary").click();
    await expect(questions.nth(2)).toHaveAttribute("open", "");
  });

  test("shows the backend's top three and opens each profile at /<username>", async ({ page }) => {
    await page.goto("/en");
    const podium = page.getByRole("list", { name: "Top three on the leaderboard" });
    await expect(podium.locator("li")).toHaveCount(3);
    await expect(podium.locator("li").nth(1)).toContainText("Aziza Karimova");
    await expect(podium).not.toContainText("Sardor Aliyev");
    const first = podium.getByRole("link", { name: /Aziza Karimova/ });
    await expect(first).toHaveAttribute("href", "/aziza_uz");
    await first.click();
    await expect(page).toHaveURL(/\/aziza_uz$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Aziza");
  });

  test("keeps every section visible with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en");
    await expect(page.locator("html")).not.toHaveAttribute("data-motion", "");
    for (const id of ["imkoniyatlar", "portfolio", "darajalar", "tashkilotlar", "jamoa", "savollar"]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    const opacities = await page
      .locator(".level-badge, .podium-who")
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).opacity));
    expect(opacities.every((value) => value === "1")).toBe(true);
  });

  test("offers no sign-in link while the product application has no origin", async ({
    page,
  }) => {
    await page.goto("/en");
    await expect(page.getByRole("banner").getByRole("link", { name: "Log in" })).toHaveCount(0);
  });
});

test.describe("opportunities", () => {
  test("lists open opportunities above finished ones", async ({ page }) => {
    await page.goto("/en/opportunities");
    await expect(page.getByRole("heading", { level: 1, name: "Opportunities" })).toBeVisible();
    const open = page.locator("section[aria-labelledby=open-title] > ul > li");
    const past = page.locator("section[aria-labelledby=past-title] > ul > li");
    await expect(open).toHaveCount(4);
    await expect(past).toHaveCount(2);
    await expect(past.first().getByText("Finished", { exact: true })).toBeVisible();
  });

  test("filters by type and searches with links that work without scripts", async ({ page }) => {
    await page.goto("/en/opportunities");
    await page.getByRole("link", { name: "Participation" }).click();
    await expect(page).toHaveURL(/\/en\/opportunities\?kind=competition$/);
    await expect(page.getByRole("link", { name: "Participation" })).toHaveAttribute("aria-current", "page");
    await expect(page.locator("section[aria-labelledby=open-title] > ul > li")).toHaveCount(2);

    await page.getByRole("searchbox").fill("harbour");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/kind=competition&q=harbour/);
    await expect(page.locator("section[aria-labelledby=open-title] > ul > li")).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("opens an opportunity from its card", async ({ page }) => {
    await page.goto("/en/opportunities");
    await page.getByRole("link", { name: "Spring tree planting" }).click();
    await expect(page).toHaveURL(/\/en\/opportunities\/spring-tree-planting$/);
    await expect(page.getByRole("heading", { level: 1, name: "Spring tree planting" })).toBeVisible();
  });

  test("shows the opportunity with its facts and structured data", async ({ page }) => {
    await page.goto("/en/opportunities/spring-tree-planting");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "What you need" })).toBeVisible();
    await expect(page.getByText("Why do you want to help the park?")).toBeVisible();
    await expect(page.getByText("09:00–13:00 each day")).toBeVisible();
    await expect(page.getByText("18 of 30 spots left")).toBeVisible();
    await expect(page.getByText("The organiser reviews every application.")).toBeVisible();
    await expect(page.getByText("up to 40 XP").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "View on map" })).toHaveAttribute("href", /google\.com\/maps/);
    const types = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? "{}")["@type"]));
    expect(types).toEqual(expect.arrayContaining(["Event", "BreadcrumbList"]));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/uz\/opportunities\/spring-tree-planting$/);
  });

  test("keeps the apply button within reach on a phone", async ({ page }) => {
    test.skip(!(await isMobile(page)), "the sticky bar is for small screens");
    await page.goto("/en/opportunities/spring-tree-planting");
    const apply = page.getByRole("link", { name: "Apply" }).last();
    await expect(apply).toBeInViewport();
  });

  test("marks a finished opportunity and offers no application", async ({ page }) => {
    await page.goto("/en/opportunities/autumn-clean-up");
    await expect(page.getByText("Applications closed")).toBeVisible();
    await expect(page.getByRole("complementary", { name: "At a glance" }).getByRole("link", { name: "Apply" })).toHaveCount(0);
    await expect(page.getByRole("complementary", { name: "At a glance" }).getByText("Finished")).toBeVisible();
    await expect(page.locator("main > div > .sticky")).toHaveCount(0);
    await expect(page.getByText(/spots? left/)).toHaveCount(0);
  });

  test("answers 404 for an unknown opportunity", async ({ page }) => {
    const response = await page.goto("/en/opportunities/no-such-event");
    expect(response?.status()).toBe(404);
  });

  test("links each home card to its own page", async ({ page }) => {
    await page.goto("/en");
    const first = page.locator("#imkoniyatlar ul[role=list] > li").first();
    await expect(first.getByRole("link", { name: "Spring tree planting" })).toHaveAttribute(
      "href",
      "/en/opportunities/spring-tree-planting",
    );
  });
});
