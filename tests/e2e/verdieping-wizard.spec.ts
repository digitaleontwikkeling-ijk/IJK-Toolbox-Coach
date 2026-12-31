/**
 * Regelset 0.8: privacy en AI geïntegreerd in de checks (scenario's 8, 13, 14 en 16 van de opdracht).
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { beantwoordFase1, geenRodeVlaggen, kies, kiesImpact, login, naarChecks, naarStap3, rustigeVerdieping, vinkAan } from "./hulp";

test("vragen verschijnen alleen als ze nodig zijn; terugzetten naar openbare gegevens haalt ze weer weg", async ({ page }) => {
  await login(page, "Testmedewerker Chris");
  await naarStap3(page, "Een overzicht van verlof voor mijn team (testscenario).");
  await page.getByRole("button", { name: "Zelf een tool kiezen" }).click();
  await page.locator(`label[for="tool-claude_code"]`).click();
  await naarChecks(page, "Claude Code past, verder →");

  await kies(page, "data", "Openbare informatie");
  await kies(page, "systemen", "Systemen koppelen");
  await expect(page.locator("#veld-kwetsbare_groepen")).toHaveCount(0);

  // Persoonsgegevens: de privacyvragen verschijnen onder de checks, met een korte uitleg waarom.
  await kies(page, "data", "Persoonsgegevens");
  await expect(page.getByText("Denk bijvoorbeeld aan kinderen").first()).toBeVisible();
  await expect(page.locator("#veld-kwetsbare_groepen")).toBeVisible();
  // Koppelen is een signaal, geen bewijs: een verduidelijking met inleiding (geen nieuwe vraag over systemen).
  await expect(page.locator("#veld-koppeling_datasets")).toContainText("Je koppelt systemen");
  await kies(page, "kwetsbare_groepen", "Ja");
  // Ook bij de extra vraag over bijzondere persoonsgegevens kun je twijfel aangeven.
  await kies(page, "bijzondere_persoonsgegevens", "Weet ik niet zeker");

  // Toegankelijkheid van stap 3 met de extra vragen.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${v.id} (${v.nodes.length}×) ${v.help}`)).toEqual([]);

  // Terug naar openbaar: de privacyvragen verdwijnen en tellen niet meer mee.
  await kies(page, "data", "Openbare informatie");
  await expect(page.locator("#veld-kwetsbare_groepen")).toHaveCount(0);
  await kiesImpact(page);
  await rustigeVerdieping(page);
  await geenRodeVlaggen(page);
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  const card = page.locator(".adviescard");
  await expect(card).toContainText("Privacy: niet van toepassing");
  await expect(card).not.toContainText("kwetsbare positie");

  // Opnieuw persoonsgegevens: het eerdere antwoord staat er weer (niets kwijt).
  await page.getByRole("button", { name: "← Terug" }).click();
  await kies(page, "data", "Persoonsgegevens");
  await expect(page.locator("#veld-kwetsbare_groepen").getByLabel("Ja", { exact: true })).toBeChecked();
});

test("toetsenbord: een verdiepingsvraag beantwoorden met pijltjes, en de voortgang wordt bijgewerkt", async ({ page }) => {
  await login(page, "Testmedewerker Chris");
  await naarStap3(page, "Een prototype voor mezelf met testdata.");
  await naarChecks(page);
  // Wacht tot de coach klaar is met voorinvullen (anders wordt het formulier net opnieuw opgebouwd).
  await expect(page.getByText("De coach vult de checks alvast voor je in…")).toHaveCount(0);
  await expect(page.locator("#veld-data input:checked").first()).toBeChecked();
  const voortgang = page.locator(".voortgang");
  await expect(voortgang).toHaveAttribute("role", "status");
  const ja = page.locator("#veld-ai_gebruik").getByLabel("Ja", { exact: true });
  const nee = page.locator("#veld-ai_gebruik").getByLabel("Nee", { exact: true });
  await expect(ja).toBeVisible();
  // Gebruikt de gekozen tool AI, dan staat "Ja" al voorgesteld (en telt de vraag al als beantwoord).
  const alBeantwoord = await ja.isChecked();
  const voor = await voortgang.innerText();
  // Opnieuw proberen als het formulier net opnieuw wordt opgebouwd (bijvoorbeeld een laat voorstel van de coach).
  await expect(async () => {
    await ja.focus();
    await page.keyboard.press("ArrowDown");
    await expect(nee).toBeChecked({ timeout: 1000 });
    await expect(nee).toBeFocused({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  if (!alBeantwoord) await expect(voortgang).not.toHaveText(voor);
});

test("verduidelijkende vragen: meerdere antwoorden kiezen, en 'Iets anders' met een eigen antwoord", async ({ page }) => {
  await login(page, "Testmedewerker Chris");
  await page.getByLabel("Jouw use case").fill("Vergaderingen moeten automatisch worden uitgeschreven");
  await page.getByRole("button", { name: "Volgende →" }).click();
  const gegevens = page.getByRole("group", { name: /Met welke gegevens ga je werken\?/ });
  // De focus staat op de eerste keuze van de eerste vraag.
  await expect(gegevens.getByRole("checkbox").first()).toBeFocused();
  await expect(gegevens).toContainText("Je kunt meerdere antwoorden kiezen.");
  await vinkAan(page, "verduidelijking-0", "Interne informatie");
  await vinkAan(page, "verduidelijking-0", "Weet ik niet zeker");
  // De vraag over gebruik komt uit de minimale informatie (tools.yaml); de coach vraagt het niet nog een keer.
  await expect(page.getByRole("group", { name: /Wie gaat de oplossing gebruiken/ })).toHaveCount(0);
  const gebruik = page.locator('[id^="veld-verduidelijking-"]', { has: page.getByRole("group", { name: /Hoe vaak en door wie wordt jouw oplossing gebruikt/ }) });
  const veld = (await gebruik.getAttribute("id"))!.replace(/^veld-/, "");
  await vinkAan(page, veld, "Regelmatig, door mijn team");
  await vinkAan(page, veld, "Iets anders");
  const eigen = page.getByLabel("Jouw eigen antwoord op: Hoe vaak en door wie wordt jouw oplossing gebruikt?");
  await expect(eigen).toBeFocused();
  await eigen.fill("Twee externe adviseurs");

  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${v.id} (${v.nodes.length}×) ${v.help}`)).toEqual([]);

  // Zonder antwoord op de verplichte vragen geen tooladvies.
  await page.getByRole("button", { name: "Volgende →" }).click();
  await expect(page.locator(".foutmelding")).toContainText("Kies een antwoord; dat heb ik nodig voor het tooladvies.");
  await beantwoordFase1(page);
  // Vooruit en terug: alle keuzes en het eigen antwoord staan er nog.
  await expect(page.getByRole("heading", { name: /Welke tool past/ })).toBeVisible();
  await page.getByRole("button", { name: "← Terug" }).click();
  await expect(page.getByLabel("Interne informatie", { exact: true })).toBeChecked();
  await expect(page.getByLabel("Weet ik niet zeker")).toBeChecked();
  await expect(page.getByLabel("Regelmatig, door mijn team")).toBeChecked();
  await expect(page.getByLabel("Jouw eigen antwoord op: Hoe vaak en door wie wordt jouw oplossing gebruikt?")).toHaveValue("Twee externe adviseurs");

  // REUSE: de vraag over gegevens is gelijk aan check 1; het antwoord uit fase 1 geldt daar (niet opnieuw vragen).
  await page.getByRole("button", { name: "Volgende →" }).click();
  await naarChecks(page);
  const data = page.locator("#veld-data > fieldset").first();
  await expect(data.getByLabel("Weet ik niet zeker", { exact: true }).first()).toBeChecked();
  await expect(data.getByLabel("Interne informatie", { exact: true })).toBeChecked();
});

test("aanvullende vraag 'Weet ik niet zeker' → Eerst toetsen, met beide toetsers", async ({ page }) => {
  await login(page, "Testmedewerker Chris");
  await naarStap3(page, "Een prototype voor mezelf met testdata.");
  await naarChecks(page);
  await kies(page, "data", "Openbare informatie");
  await kies(page, "systemen", "Geen");
  await kies(page, "gebruikers", "Alleen ikzelf");
  await kies(page, "autonomie", "Ondersteunen");
  await kiesImpact(page);
  await kies(page, "afhankelijkheid", "Experiment");
  await kies(page, "open_zonder_toetsing", "Weet ik niet zeker");
  await geenRodeVlaggen(page);
  // geenRodeVlaggen zet alle zichtbare vragen op Nee: zet de twijfel terug.
  await kies(page, "open_zonder_toetsing", "Weet ik niet zeker");
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  const card = page.locator(".adviescard");
  await expect(page.getByRole("heading", { name: "Eerst laten toetsen", level: 2 })).toBeVisible();
  await expect(card).toContainText("Niet zeker bij: een oplossing met echte gegevens die zonder toetsing openstaat.");
  await card.getByText(/^Achtergrond bij jouw advies/).click();
  await expect(card.locator(".achtergrond")).toContainText("Toegang voor anderen: Weet ik niet zeker");
  await expect(card).toContainText("AI governance & compliance officer");
  await expect(card).toContainText("architect Digitale Ontwikkeling");
});

test("beheer en onderhoud (regelset 0.10): alleen bij een bouwtool en niet bij Experiment; maatregel op de adviescard", async ({ page }) => {
  await login(page, "Testmedewerker Chris");
  await naarStap3(page, "Een overzicht van verlof voor mijn team (testscenario).");
  await page.getByRole("button", { name: "Zelf een tool kiezen" }).click();
  await page.locator(`label[for="tool-claude_code"]`).click();
  await naarChecks(page, "Claude Code past, verder →");

  const groep = page.getByRole("group", { name: "Over het beheer van je oplossing" });
  await kies(page, "afhankelijkheid", "Experiment");
  await expect(groep).toHaveCount(0);
  await expect(page.locator("#veld-proces_zonder_eigenaar")).toBeVisible();
  // Persoonlijk gebruik: alleen wie beheert en of die het kan onderhouden.
  await kies(page, "afhankelijkheid", "Persoonlijk gebruik");
  await expect(groep).toBeVisible();
  await expect(groep).toContainText("Wie gaat de oplossing beheren?");
  await expect(page.locator("#veld-beheer_afgestemd")).toHaveCount(0);
  // Teamgebruik: ook afstemming en vertrek.
  await kies(page, "afhankelijkheid", "Teamgebruik");
  await expect(page.locator("#veld-beheer_vertrek")).toBeVisible();
  // De aanvullende vraag "Beheer en verantwoordelijkheid" vervalt dan (regelset 0.10.1).
  await expect(page.locator("#veld-proces_zonder_eigenaar")).toHaveCount(0);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${v.id} (${v.nodes.length}×) ${v.help}`)).toEqual([]);

  await kies(page, "beheer_vertrek", "Afhankelijk van één persoon");
  await kiesImpact(page);
  await rustigeVerdieping(page);
  await geenRodeVlaggen(page);
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  const card = page.locator(".adviescard");
  await expect(card).toContainText("Zorg dat een tweede persoon de oplossing kent en kan overnemen");
});
