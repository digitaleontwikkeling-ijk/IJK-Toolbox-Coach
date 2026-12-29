/** De statische demo: volledige keten in de browser, zonder server. */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const B = "/IJK-Toolbox-Coach";

async function login(page: Page, naam: string) {
  await page.goto(`${B}/login/`);
  await page.getByRole("button", { name: new RegExp(naam) }).click();
  await page.waitForURL((url) => !url.pathname.includes("/login"));
  await page.waitForLoadState("networkidle");
}

test("demo: medewerker → toetsers → besluit, beheer, en geen WCAG-overtredingen", async ({ page }) => {
  const fouten: string[] = [];
  page.on("pageerror", (e) => fouten.push(e.message));

  await page.goto(`${B}/`);
  await page.waitForURL(`**${B}/login/`);
  await expect(page.getByText("Alles blijft in je eigen browser")).toBeVisible();

  await login(page, "Testmedewerker Anna");
  await expect(page).toHaveURL(new RegExp(`${B}/wizard/(\\?concept=.*)?$`));
  await page.getByLabel("Jouw use case").fill("HR-gegevens van mijn afdeling wekelijks automatisch in AFAS verwerken.");
  await page.getByRole("button", { name: "Volgende →" }).click();
  // Eerst de vragen (één tegelijk), met "Dit wil ik weten voordat ik een tool adviseer"; pas daarna het tooladvies.
  const vraagKop = page.locator("h2").filter({ hasText: /^(Ik heb nog|Vraag \d+ van \d+)/ });
  await expect(vraagKop.first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dit wil ik weten voordat ik een tool adviseer" })).toBeVisible();
  for (let n = 0; n < 6 && (await vraagKop.count()); n++) {
    const kop = await vraagKop.first().innerText();
    const veld = page.locator('[id^="veld-verduidelijking-"]').first();
    await veld.locator(".keuze__opties").getByText("Iets anders", { exact: true }).click();
    await veld.locator('input[id$="-eigen"]').fill("zie beschrijving");
    await page.getByRole("button", { name: "Volgende →" }).first().click();
    await expect(async () => {
      const nu = (await vraagKop.count()) ? await vraagKop.first().innerText().catch(() => "") : "";
      expect(nu !== kop).toBe(true);
    }).toPass();
  }
  await expect(page.getByRole("heading", { name: "HubBI", level: 3 })).toBeVisible();
  await page.getByRole("button", { name: "HubBI past, verder →" }).click();
  // Eerst de uitleg over fase 2.
  await expect(page.getByRole("heading", { name: "Fase 2 · Mag ik dit doen?" })).toBeVisible();
  await page.getByRole("button", { name: "Vervolg de vragen →" }).click();
  // Het gesprek: de coach stelt de vragen één voor één; zijn voorstellen bevestig je, de rest op "Nee".
  const actief = page.locator(".gesprek__bericht--actief");
  await expect(actief.getByLabel("Persoonsgegevens", { exact: true })).toBeChecked();
  const verder = actief.getByRole("button", { name: "Volgende →" });
  for (let i = 0; i < 60 && (await verder.count()); i++) {
    if ((await actief.locator(".keuze__opties input:checked").count()) === 0) {
      await actief.locator(".keuze__opties label").getByText("Nee", { exact: true }).first().click();
    }
    await verder.click();
  }
  await expect(page.getByText("Dat waren alle vragen.")).toBeVisible();
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  await expect(page.getByRole("heading", { name: "Eerst toetsen", level: 2 })).toBeVisible();
  // In het gesprek: de tekst bij Eerst toetsen verwijst naar het chatveld eronder, zonder knop "Vraag stellen".
  await expect(page.locator(".adviescard")).toContainText("Vragen stel je hieronder.");
  // Wat, waarom, hoe: de redenen en 3 tot 5 concrete stappen.
  await expect(page.locator(".adviescard").getByRole("heading", { name: "Waarom dit advies?" })).toBeVisible();
  await expect(page.locator(".adviescard").getByRole("heading", { name: "Zo pak je het aan" })).toBeVisible();
  const stappen = await page.locator(".adviescard ol.aanpak > li").count();
  expect(stappen).toBeGreaterThanOrEqual(3);
  expect(stappen).toBeLessThanOrEqual(5);
  await expect(page.getByRole("button", { name: "Vraag stellen" })).toHaveCount(0);
  const ref = (await page.locator(".adviescard__voet strong").innerText()).trim();
  expect((await new AxeBuilder({ page }).withTags(["wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Aanvraag indienen voor toetsing" }).click();
  await expect(page.locator(".adviescard")).toContainText("Status: In toetsing");

  // Afronden → Mijn aanvragen; herladen: gegevens blijven (localStorage).
  await page.getByRole("button", { name: "Afronden" }).click();
  await page.waitForURL(`**${B}/mijn-aanvragen/?afgerond=${ref}`);
  await expect(page.locator(".aanvraag", { hasText: ref })).toBeVisible();
  await page.reload();
  await expect(page.locator(".aanvraag", { hasText: ref })).toContainText("In toetsing");

  // Beide toetsers
  for (const [naam, besluit, toelichting] of [
    ["Testtoetser Compliance", "Goedgekeurd met voorwaarden", "Eerst een DPIA uitvoeren."],
    ["Testtoetser Architect", "Goedgekeurd", ""],
  ] as const) {
    await login(page, naam);
    // Toetsers beginnen op hun eigen pagina.
    await expect(page).toHaveURL(new RegExp(`${B}/toetsing/$`));
    await expect(page.locator(".aanvraag", { hasText: ref })).toContainText("Ingediend door: Testmedewerker");
    await page.getByRole("link", { name: ref }).click();
    await page.getByText(besluit, { exact: true }).click();
    if (toelichting) await page.getByLabel(/Welke voorwaarden gelden/).fill(toelichting);
    await page.getByRole("button", { name: "Advies vastleggen" }).click();
    await expect(page.getByText("Je advies is vastgelegd.")).toBeVisible();
  }

  await login(page, "Testmedewerker Anna");
  await page.getByRole("link", { name: "Mijn aanvragen", exact: true }).click();
  await expect(page.locator(".aanvraag", { hasText: ref })).toContainText("Goedgekeurd met voorwaarden");
  await page.locator(".aanvraag", { hasText: ref }).getByRole("link", { name: /Bekijk advies/ }).click();
  await expect(page.locator(".adviescard")).toContainText("Eerst een DPIA uitvoeren.");

  await login(page, "Testbeheerder");
  await expect(page).toHaveURL(new RegExp(`${B}/beheer/$`));
  await expect(page.getByText("Regelset versie")).toBeVisible();
  await expect(page.getByRole("link", { name: ref })).toBeVisible();
  // Adviesregels beheren in de demo: deactiveren en terug naar de standaard (zelfde controles als de server).
  const groep = page.locator("details.adviesregels-groep", { has: page.getByRole("heading", { name: /^HubBI/ }) });
  await groep.locator("> summary").click();
  const regel = groep.locator("details.adviesregel", { has: page.locator("summary", { hasText: "Wanneer HubBI" }) });
  await regel.locator("> summary").click();
  await regel.getByLabel("Actief (wordt gebruikt bij nieuwe adviezen)").uncheck();
  await regel.getByRole("button", { name: "Opslaan" }).click();
  await expect(regel.locator("> summary")).toContainText("inactief");
  await regel.getByRole("button", { name: "Standaard herstellen" }).click();
  await expect(regel.getByText("De standaardregel geldt weer.")).toBeVisible();

  // Medewerker heeft geen toegang tot toetsing.
  await login(page, "Testmedewerker Bram");
  await page.goto(`${B}/toetsing/`);
  await expect(page.getByRole("heading", { name: "Geen toegang" })).toBeVisible();

  // Uitlegpagina in de demo, met de melding over de oefencoach.
  await page.goto(`${B}/hoe-werkt-het/`);
  await expect(page.getByRole("heading", { name: "Hoe werkt de coach?", level: 1 })).toBeVisible();
  await expect(page.getByText("In deze demo is de coach een oefencoach zonder AI.")).toBeVisible();

  // Demo leegmaken
  await page.getByRole("button", { name: "Demo leegmaken" }).click();
  await page.waitForURL(`**${B}/login/`);
  expect(fouten).toEqual([]);
});

test("demo: het portaal opent de Toolbox Coach", async ({ page }) => {
  await page.goto(`${B}/portaal/`);
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(3);
  await page.getByRole("link", { name: "Ga naar de IJK Toolbox Coach" }).click();
  await page.waitForURL(`**${B}/login/`);
});
