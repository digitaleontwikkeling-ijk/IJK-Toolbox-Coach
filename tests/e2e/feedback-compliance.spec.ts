/**
 * Feedback van de AI governance & compliance officer (testscenario's T01–T05, december 2026):
 * een vaag doel krijgt nog geen vragen of tooladvies, "Iets anders" zonder tekst geeft een duidelijke melding, en het
 * tooladvies is geen toestemming.
 */
import { expect, test } from "@playwright/test";
import { beantwoordFase1, login, vinkAan } from "./hulp";

test("T02: een vaag doel krijgt eerst de vraag om een concreet werkdoel", async ({ page }) => {
  await login(page, "Testmedewerker Anna", { weergave: "gesprek" });
  await page.getByLabel("Jouw use case").fill("Ik wil iets met AI om tijd te besparen.");
  await page.getByRole("button", { name: "Volgende →" }).click();
  await expect(page.locator(".foutmelding")).toContainText("Je beschrijving is nog te algemeen om een tool te adviseren.");
  await expect(page.getByRole("heading", { name: /Vraag 1 van/ })).toHaveCount(0);

  // Concreet gemaakt: dan wel de vragen.
  await page.getByLabel("Jouw use case").fill("Ik wil uit fictieve vergadernotities een conceptactielijst maken voor mijn team.");
  await page.getByRole("button", { name: "Volgende →" }).click();
  await expect(page.getByRole("heading", { name: /Vraag 1 van|Ik heb nog/ })).toBeVisible();
});

test("'Iets anders' zonder eigen antwoord: een melding die zegt wat je moet doen", async ({ page }) => {
  await login(page, "Testmedewerker Anna");
  await page.getByLabel("Jouw use case").fill("Ik wil uit fictieve vergadernotities een conceptactielijst maken voor mijn team.");
  await page.getByRole("button", { name: "Volgende →" }).click();
  const eerste = page.locator('[id^="veld-verduidelijking-"]', { has: page.getByRole("group", { name: /Waar staan de gegevens/ }) });
  const veld = (await eerste.getAttribute("id"))!.replace(/^veld-/, "");
  await vinkAan(page, veld, "Iets anders");
  await page.getByRole("button", { name: "Volgende →" }).click();
  await expect(page.locator(".foutmelding")).toContainText('Je koos "Iets anders". Vul je eigen antwoord in');

  await page.locator(`#${veld}-eigen`).fill("zie beschrijving");

  // Tooladvies: mogelijk passend, geen toestemming.
  await beantwoordFase1(page);
  await expect(page.locator(".tool-toetsing")).toContainText("Of je deze tool voor jouw use case mag gebruiken en welke voorwaarden daarbij gelden, ontdek je in de volgende stap.");
});
