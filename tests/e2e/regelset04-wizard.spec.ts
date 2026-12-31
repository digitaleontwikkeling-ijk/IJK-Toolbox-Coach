/** Regelset 0.4: Impact (BIV), hulpteksten, AI Act-signaal, contact volgt en "ter informatie" voor toetsers. */
import { expect, test } from "@playwright/test";
import { geenRodeVlaggen, kies, kiesImpact, login, naarStap3, naarChecks } from "./hulp";

test.describe.configure({ mode: "serial" });
let referentie = "";

test("stap 3 toont Impact in drie deelvragen (zonder voorbeelden) en hulpteksten; 'Wat moet je extra regelen?' niet bij de vraag", async ({ page }) => {
  await login(page, "Testmedewerker Anna");
  await naarStap3(page, "Een prototype voor mezelf met testdata.");
  await naarChecks(page);

  const impact = page.locator("#veld-impact");
  for (const naam of ["Beschikbaarheid", "Integriteit", "Vertrouwelijkheid"]) {
    await expect(impact.getByRole("group", { name: new RegExp(naam) })).toBeVisible();
  }
  // Geen voorbeelden bij de keuzes (keuze IJK: verwarrend, sluiten vaak niet aan op de use case).
  await expect(impact).not.toContainText("Een afdeling of klantproces ligt stil.");
  await expect(impact).toContainText("telt de hoogste score van deze drie vragen");
  await expect(page.locator("#veld-data")).toContainText("Een kopie van echte gegevens of een testomgeving met productiegegevens is géén testdata.");
  await expect(page.locator("#veld-autonomie")).toContainText("Beslist de tool, of beslis jij op basis van wat de tool aangeeft?");
  // "Wat moet je extra regelen?" hoort bij het advies, niet bij de vraag.
  await expect(page.locator("#veld-afhankelijkheid")).not.toContainText("Wat moet je extra regelen?");
  await expect(page.locator("#veld-persoonlijke_inlog_of_secrets")).toContainText("Copilot workflows draaien standaard op je eigen account");
  await expect(page.locator("#veld-proces_zonder_eigenaar")).toBeVisible();
});

test("AI-risico: AI keurt zelfstandig facturen goed (scenario 11, regelset 0.8)", async ({ page }) => {
  await login(page, "Testmedewerker Anna");
  await naarStap3(page, "AI keurt facturen zelfstandig goed voor betaling.");
  await naarChecks(page);
  await kies(page, "data", "Interne informatie");
  await kies(page, "systemen", "Geen");
  await kies(page, "gebruikers", "Alleen ikzelf");
  await kies(page, "autonomie", "Acties uitvoeren");
  await kiesImpact(page, { integriteit: "Serieuze gevolgen" });
  await kies(page, "afhankelijkheid", "Persoonlijk gebruik");
  // AI Flows gebruikt AI: de vraag staat al op Ja (de medewerker bevestigt).
  await expect(page.locator("#veld-ai_gebruik")).toContainText("Voorgesteld op basis van de gekozen tool");
  await expect(page.locator("#veld-ai_gebruik").getByLabel("Ja", { exact: true })).toBeChecked();
  await expect(page.getByRole("group", { name: "Over AI in je oplossing" })).toBeVisible();
  // Facturen, geen mensen: de vragen over betrokkenen verschijnen niet.
  await kies(page, "ai_invloed", "Nee: AI heeft geen invloed op persoonlijke besluiten.");
  await expect(page.locator("#veld-ai_domein")).toHaveCount(0);
  await kies(page, "ai_uitlegbaarheid", "Gedeeltelijk: ik kan dit voor een deel uitleggen.");
  await geenRodeVlaggen(page);
  await expect(page.locator(".voortgang")).toContainText("zijn beantwoord");
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  const card = page.locator(".adviescard");
  await expect(page.getByRole("heading", { name: "Eerst laten toetsen", level: 2 })).toBeVisible();
  // De achtergrond (privacy en AI, techniek, je antwoorden) staat ingeklapt.
  const achtergrond = card.locator(".achtergrond");
  await expect(achtergrond).toBeHidden();
  await card.getByText(/^Achtergrond bij jouw advies/).click();
  await expect(achtergrond).toContainText("AI: beperkt risico vastgesteld");
  await expect(achtergrond).toContainText("De uitkomsten van AI zijn volgens jouw inschatting gedeeltelijk uitlegbaar.");
  await expect(achtergrond).toContainText("Uitlegbaarheid van AI-uitkomsten: Gedeeltelijk");
  await expect(achtergrond).toContainText("Privacy: niet van toepassing");
  await expect(achtergrond).toContainText("Integriteit: serieuze gevolgen");
  // Op de adviescard onder "Let op": wat je extra moet regelen, alleen bij het gekozen antwoord, met wat je doet.
  await expect(card.getByRole("heading", { name: "Waar moet je rekening mee houden?" })).toBeVisible();
  await expect(card.locator(".let-op")).toContainText("Gebruik en beheer: persoonlijk gebruik");
  await expect(card.locator(".let-op")).toContainText("Leg vast hoe je oplossing werkt");
  await expect(card).not.toContainText("Organisatiebreed gebruik: + monitoring");
});

test("rood zonder alternatief: status 'Contact volgt' (scenario 9)", async ({ page }) => {
  await login(page, "Testmedewerker Anna");
  await naarStap3(page, "Een prototype voor mezelf met testdata.");
  await naarChecks(page);
  await kies(page, "data", "Openbare informatie");
  await kiesImpact(page, { vertrouwelijkheid: "Grote gevolgen" });
  await geenRodeVlaggen(page);
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  const card = page.locator(".adviescard");
  await expect(page.getByRole("heading", { name: "Niet op deze manier", level: 2 })).toBeVisible();
  await expect(card).toContainText("Grote gevolgen (Gevolgen – Vertrouwelijkheid).");
  await expect(card).toContainText("Status: Contact volgt.");
  await expect(card).toContainText("Team Digitale Ontwikkeling neemt contact met je op");
  await expect(card).toContainText("Wie kijkt mee?");
  // Regelset 0.10.2: de toetsers krijgen een melding; de medewerker ziet dat.
  await expect(card).toContainText("Zij zijn op de hoogte gebracht van dit advies.");
  referentie = (await page.locator(".adviescard__voet strong").innerText()).trim();
});

test("toetser ziet het rode advies ter informatie, zonder besluitformulier", async ({ page }) => {
  await login(page, "Testtoetser Compliance", { nieuwIdee: false });
  await expect(page.getByRole("heading", { name: /Ter informatie/ })).toBeVisible();
  await page.getByRole("link", { name: referentie }).click();
  await expect(page.getByText("Alleen ter informatie; je hoeft geen advies te geven.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Advies vastleggen" })).toHaveCount(0);
});

test("'i'-knopje bij een keuze toont de toelichting, kiest het antwoord niet, en sluit met Escape", async ({ page }) => {
  await login(page, "Testmedewerker Chris");
  await naarStap3(page, "Een prototype voor mezelf met testdata.");
  await naarChecks(page);

  const data = page.locator("#veld-data");
  const info = data.getByRole("button", { name: "Uitleg bij Persoonsgegevens" });
  await expect(info).toHaveAttribute("aria-expanded", "false");
  await info.click();
  await expect(info).toHaveAttribute("aria-expanded", "true");
  await expect(data.locator(".keuze__uitleg")).toContainText("Persoonsgegevens: Informatie over medewerkers, klanten of andere personen.");
  await expect(data.getByLabel("Persoonsgegevens", { exact: true })).not.toBeChecked();

  // Een ander knopje vervangt de toelichting; Escape sluit hem.
  await data.getByRole("button", { name: "Uitleg bij Openbare informatie" }).click();
  await expect(data.locator(".keuze__uitleg")).toContainText("Openbare informatie: Informatie die iedereen mag bekijken.");
  await page.keyboard.press("Escape");
  await expect(data.locator(".keuze__uitleg")).toBeHidden();

  // Elke keuze bij de checks heeft een knopje; bij Gevolgen per deelvraag (regelset 0.9.5).
  await expect(page.locator("#veld-autonomie").getByRole("button", { name: /^Uitleg bij/ })).toHaveCount(6);
  await expect(page.locator("#veld-impact").getByRole("button", { name: /^Uitleg bij/ })).toHaveCount(12);
});
