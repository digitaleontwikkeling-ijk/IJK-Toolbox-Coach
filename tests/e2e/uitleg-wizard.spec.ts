/** De uitlegpagina "Hoe werkt de IJK Toolbox Coach?" en de verwijzingen ernaar. */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { geenRodeVlaggen, kies, login, naarStap3, naarChecks } from "./hulp";

test("uitlegpagina is zonder inloggen te lezen en toegankelijk", async ({ page }) => {
  await page.goto("/hoe-werkt-het");
  await expect(page.getByRole("heading", { name: "Hoe werkt de IJK Toolbox Coach?", level: 1 })).toBeVisible();
  await expect(page.getByText("AI bepaalt niet wat wel of niet is toegestaan.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Waarom bepaalt AI niet zelf het advies?" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Welke informatie krijgt de AI-coach?" })).toBeVisible();
  await expect(page).toHaveTitle(/IJK Toolbox Coach/);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});

test("inlogpagina: alleen inloggen (het welkom staat op het startscherm); toegankelijk", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Inloggen", level: 1 })).toBeVisible();
  await expect(page.locator(".welkom, .startscherm")).toHaveCount(0);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});

test("een nieuw idee begint met het startscherm; na de knop volgen de stappenbalk en de eerste vraag", async ({ page }) => {
  await login(page, "Testmedewerker Bram", { nieuwIdee: false });
  await page.goto("/wizard");
  const start = page.locator(".startscherm");
  await expect(start.getByRole("heading", { name: "Welkom bij de IJK Toolbox Coach", level: 1 })).toBeVisible();
  // Buddy, de mascotte, staat bij de welkomsttekst en naast de berichten van de coach.
  await expect(start.getByRole("img", { name: "Buddy, de mascotte van de IJK Toolbox Coach" })).toBeVisible();
  await expect(start).toContainText("Welke tool past bij mijn use case?");
  await expect(start).toContainText("Kan en mag ik hiermee aan de slag?");
  await expect(page.locator(".stappenbalk")).toHaveCount(0);
  await expect(page.getByLabel("Jouw use case")).toHaveCount(0);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
  // Op een kleiner scherm, en ook als je op het startscherm naar beneden scrolde: na de knop staat de pagina bovenaan.
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.mouse.wheel(0, 2000);
  await page.getByRole("button", { name: "Start een gesprek met de IJK Toolbox Coach" }).click();
  await expect(start).toHaveCount(0);
  await expect(page.locator(".stappenbalk")).toBeVisible();
  await expect(page.getByLabel("Jouw use case")).toBeVisible();
  await expect(page.getByLabel("Jouw use case")).toBeFocused();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.getByRole("banner")).toBeInViewport();
});

test("links naar de uitleg: inlogpagina (voet), chatvenster en bij 'Waarom deze kleur?'", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Hoe werkt de IJK Toolbox Coach?" })).toBeVisible();

  // Chris: andere tests verwachten dat Bram geen adviezen heeft (gedeelde testdatabase).
  await login(page, "Testmedewerker Chris");
  const chatLink = page.locator(".chat").getByRole("link", { name: /Hoe werkt de IJK Toolbox Coach\?/ });
  await expect(chatLink).toHaveAttribute("target", "_blank");

  await naarStap3(page, "Een prototype voor mezelf met testdata.");
  await naarChecks(page);
  await kies(page, "data", "Openbare informatie");
  await geenRodeVlaggen(page);
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  // De link naar de uitleg staat in de voet van elke pagina.
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Hoe werkt de IJK Toolbox Coach?" })).toBeVisible();
});

test("na het tooladvies volgt eerst uitleg over fase 2: werking, vragen en waarom, en wat er daarna gebeurt", async ({ page }) => {
  await login(page, "Testmedewerker Chris");
  await naarStap3(page, "Een prototype voor mezelf met testdata.");
  await page.getByRole("button", { name: /past, verder/ }).click();

  await expect(page.getByRole("heading", { name: "Fase 2 · Kan en mag ik hiermee aan de slag?", level: 1 })).toBeFocused();
  for (const kop of ["Hoe werkt het?", "Welke vragen krijg je, en waarom?", "Wat gebeurt er daarna?"]) {
    await expect(page.getByRole("heading", { name: kop })).toBeVisible();
  }
  const uitleg = page.locator(".fase-uitleg");
  await expect(uitleg).toContainText("Gegevens: met welke gegevens ga je werken?");
  await expect(uitleg).toContainText("Hoe zelfstandiger de oplossing werkt, hoe belangrijker menselijke controle is.");
  for (const u of ["Direct aan de slag", "Aan de slag met voorwaarden", "Eerst laten toetsen", "Niet op deze manier"]) await expect(uitleg).toContainText(u);
  await expect(page.getByRole("button", { name: "Bekijk het advies →" })).toHaveCount(0);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);

  // Verder naar de checks; de uitleg is daarna opnieuw te lezen.
  await page.getByRole("button", { name: "Begin met de checks →" }).click();
  await expect(page.getByRole("heading", { name: /Zes checks/, level: 1 })).toBeFocused();
  await expect(page.locator("#veld-data")).toBeVisible();
  await page.getByRole("button", { name: "Lees de uitleg over deze fase opnieuw" }).click();
  await expect(page.getByRole("heading", { name: "Fase 2 · Kan en mag ik hiermee aan de slag?", level: 1 })).toBeVisible();

  // Terug naar stap 2 en weer verder: de uitleg is gelezen en komt niet nog eens.
  await page.getByRole("button", { name: "Begin met de checks →" }).click();
  await page.getByRole("button", { name: "← Terug" }).click();
  await page.getByRole("button", { name: /past, verder/ }).click();
  await expect(page.getByRole("heading", { name: /Zes checks/, level: 1 })).toBeVisible();
});
