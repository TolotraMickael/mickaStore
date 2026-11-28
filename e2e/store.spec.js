import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(
    /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com)\//,
    (route) => route.abort(),
  );
});

test("la boutique affiche les composants après l'initialisation", async ({
  page,
}) => {
  await page.goto("/index.html");

  await expect(page.locator("body")).not.toHaveClass(/app-booting/);
  await expect(page.locator("header.header-nav")).toBeVisible();
  await expect(page.locator("#shop-tabs")).toBeVisible();
  await expect(page.getByRole("button", { name: "Recharges par ID" })).toHaveClass(/active/);
  await expect(page.locator("#page-home")).toBeVisible();
  await expect(page.locator("#shop-proofs")).toBeVisible();
  await expect(page.locator("header.header-nav #desktop-nav")).toBeVisible();
  await expect(page.locator("#toast")).toBeAttached();
});

test("le lien profond #comptes affiche la page des comptes", async ({
  page,
}) => {
  await page.goto("/index.html#comptes");

  await expect(page.locator("body")).not.toHaveClass(/app-booting/);
  await expect(page.locator("#page-comptes")).toBeVisible();
});

test("les onglets de la boutique basculent entre recharges et comptes", async ({
  page,
}) => {
  await page.goto("/index.html");
  await page.locator("#btn-close-auth").click();

  await expect(page.locator("#page-home")).toBeVisible();
  await page.getByRole("button", { name: "Comptes prêts" }).click();
  await expect(page.locator("#page-comptes")).toBeVisible();
  await page.getByRole("button", { name: "Recharges par ID" }).click();
  await expect(page.locator("#page-home")).toBeVisible();
});

test("le checkout exige une connexion", async ({ page }) => {
  await page.goto("/checkout.html");

  await expect(
    page.getByRole("heading", { name: "Paiement sécurisé" }),
  ).toBeVisible();
  await expect(page.locator("#checkout-blocked")).toBeVisible();
  await expect(page.getByText("Connexion requise")).toBeVisible();
});

test("l'admin refuse la connexion sans Supabase", async ({ page }) => {
  await page.goto("/admin.html");

  await expect(page.locator("#admin-login")).toBeVisible();
  await expect(page.getByText("Connexion sécurisée Supabase")).toBeVisible();

  await page.locator("#admin-email").fill("admin@mickastore.mg");
  await page.locator("#admin-password").fill("admin123");
  await page.getByRole("button", { name: "Accéder au dashboard" }).click();

  await expect(page.locator("#admin-login-error")).toBeVisible();
  await expect(page.locator("#admin-login-error")).toContainText(
    "configurez Supabase",
  );
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("la navigation mobile change de page", async ({ page }) => {
    await page.goto("/index.html");
    await page.locator("#btn-close-auth").click();

    await page.locator("nav.header-menu-resp [data-page='historique']").click();
    await expect(page.locator("#page-historique")).toBeVisible();

    await page.locator("nav.header-menu-resp [data-page='boutique']").click();
    await expect(page.locator("#page-home")).toBeVisible();
  });
});
