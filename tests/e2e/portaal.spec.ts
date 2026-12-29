/** Startpagina "IJK Digitale Ontwikkeling" met drie ingangen. */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("portaal: zonder inloggen te lezen, drie ingangen, toegankelijk en zonder horizontaal scrollen", async ({ page }) => {
  await page.goto("/portaal");
  await expect(page).toHaveTitle("IJK Digitale Ontwikkeling");
  await expect(page.getByRole("heading", { name: "IJK Digitale Ontwikkeling", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Ik heb een idee en wil aan de slag",
    "Ik wil weten waar we aan werken",
    "Ik wil ontdekken wat er mogelijk is",
  ]);
  // De kop en de melding van de coach horen niet op het portaal.
  await expect(page.locator(".kop, .melding-testdata")).toHaveCount(0);

  for (const width of [1280, 900, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  }

  await page.getByRole("link", { name: "Ga naar de IJK Toolbox Coach" }).click();
  await expect(page).toHaveURL(/\/login$/);
});
