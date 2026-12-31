/** "Nieuw idee" begint altijd leeg; een onafgemaakt idee kun je bewust hervatten. */
import { expect, test } from "@playwright/test";
import { beantwoordFase1, geenRodeVlaggen, kies, login, naarChecks, start } from "./hulp";

test("Nieuw idee is leeg; onafgemaakt idee hervatten; afgerond idee komt niet terug", async ({ page }) => {
  await login(page, "Testmedewerker Chris");
  const beschrijving = page.getByLabel("Jouw use case");
  await expect(beschrijving).toHaveValue("");
  await expect(page).toHaveURL(/\/wizard\?concept=/);

  // Begin aan een idee; herladen houdt het vast.
  const opgeslagen = page.waitForResponse((r) => r.request().method() === "PUT" && r.url().includes("/api/concept/"));
  await beschrijving.fill("Een prototype voor mezelf met testdata (onafgemaakt).");
  await opgeslagen;
  await page.reload();
  await expect(beschrijving).toHaveValue("Een prototype voor mezelf met testdata (onafgemaakt).");

  // Via Mijn aanvragen naar Nieuw idee: leeg, met de vraag of je verder wilt met het onafgemaakte idee.
  await page.getByRole("link", { name: "Mijn aanvragen", exact: true }).click();
  await page.getByRole("navigation", { name: "Hoofdmenu" }).getByRole("link", { name: "Nieuwe use case" }).click();
  // Het startscherm, met de melding over het onafgemaakte idee.
  await expect(page.locator(".startscherm .info[role=status]")).toContainText("Je hebt nog een onafgemaakte use case");
  await page.getByRole("link", { name: "Verder met die use case" }).click();
  await expect(beschrijving).toHaveValue("Een prototype voor mezelf met testdata (onafgemaakt).");

  // Maak het idee af tot een advies.
  await page.getByRole("button", { name: "Volgende →" }).click();
  await beantwoordFase1(page);
  await naarChecks(page);
  await kies(page, "data", "Openbare informatie");
  await geenRodeVlaggen(page);
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  await expect(page.locator(".adviescard")).toBeVisible();

  // Nieuw idee na een advies: leeg en zonder melding (het advies staat in Mijn aanvragen).
  await page.getByRole("navigation", { name: "Hoofdmenu" }).getByRole("link", { name: "Nieuwe use case" }).click();
  await expect(page.getByText("Je hebt nog een onafgemaakte use case")).toHaveCount(0);
  await start(page);
  await expect(beschrijving).toHaveValue("");
  await expect(page.getByText("Je hebt nog een onafgemaakte use case")).toHaveCount(0);
});

test("een onafgemaakt idee kun je ook verwijderen", async ({ page }) => {
  await login(page, "Testmedewerker Chris");
  const beschrijving = page.getByLabel("Jouw use case");
  const opgeslagen = page.waitForResponse((r) => r.request().method() === "PUT" && r.url().includes("/api/concept/"));
  await beschrijving.fill("Een idee dat ik niet afmaak (testscenario).");
  await opgeslagen;

  await page.getByRole("navigation", { name: "Hoofdmenu" }).getByRole("link", { name: "Nieuwe use case" }).click();
  await expect(page.locator(".info[role=status]")).toContainText("Je hebt nog een onafgemaakte use case");
  // Eerst annuleren in de bevestiging: er gebeurt niets.
  page.once("dialog", (d) => void d.dismiss());
  await page.getByRole("button", { name: "Stop met die use case en begin opnieuw" }).click();
  await expect(page.getByRole("link", { name: "Verder met die use case" })).toBeVisible();
  // Dan bevestigen: het idee is weg en de melding komt niet terug.
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Stop met die use case en begin opnieuw" }).click();
  await expect(page.getByText("Je onafgemaakte use case is verwijderd.")).toBeVisible();
  await expect(page.getByText("Je hebt nog een onafgemaakte use case")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Start een gesprek met de IJK Toolbox Coach" })).toBeFocused();
  await page.getByRole("navigation", { name: "Hoofdmenu" }).getByRole("link", { name: "Nieuwe use case" }).click();
  await start(page);
  await expect(beschrijving).toHaveValue("");
  await expect(page.getByText("Je hebt nog een onafgemaakte use case")).toHaveCount(0);
});
