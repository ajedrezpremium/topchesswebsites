import { expect, test } from "@playwright/test";

const TAGLINE = "Chess websites for Chess lovers";

test("root redirects to the official English locale", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(TAGLINE);
});

test("home renders in the five languages", async ({ page }) => {
  for (const path of ["/en", "/es", "/fr", "/pt", "/de"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }), path).toContainText(TAGLINE);
  }
});

test("Galician locale was removed", async ({ page }) => {
  const response = await page.goto("/gl");
  expect(response?.status()).toBe(404);
});

test("magic-link code on the root is forwarded to the callback", async ({ request }) => {
  const response = await request.get("/?code=test-code", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers()["location"]).toContain("/en/auth/callback?code=test-code");
});

test("category landing pages exist and unknown ones 404", async ({ page }) => {
  const ok = await page.goto("/en/categorias/aprender");
  expect(ok?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const missing = await page.goto("/en/categorias/not-a-category");
  expect(missing?.status()).toBe(404);
});

test("sitemap lists localized category pages", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const body = await response.text();
  for (const locale of ["en", "es", "fr", "pt", "de"]) {
    expect(body).toContain(`/${locale}/categorias/`);
  }
});

test("avatars page renders", async ({ page }) => {
  await page.goto("/en/avatares");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
