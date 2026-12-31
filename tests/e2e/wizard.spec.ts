import { expect, test } from "@playwright/test";
import { geenRodeVlaggen, kies, kiesImpact, login, naarStap3, rustigeVerdieping, vinkAan, naarChecks } from "./hulp";

test.describe.configure({ mode: "serial" });

test("volledige wizard met mock-coach: verzuimdashboard → Eerst toetsen, aanvraag, Mijn aanvragen", async ({ page }) => {
  await login(page, "Testmedewerker Anna");

  await naarStap3(page, "Ik wil een verzuimdashboard van mijn afdeling, met gegevens uit AFAS. Het is voor de afdeling.");
  // De mock-coach adviseert HubBI (AFAS); de medewerker kiest zelf Claude Code.
  await expect(page.getByRole("heading", { name: "HubBI", level: 3 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Spelregels voor HubBI" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Wat kun je ermee?" })).toBeVisible();
  await page.getByRole("button", { name: "Zelf een tool kiezen" }).click();
  await page.locator(`label[for="tool-claude_code"]`).click();
  await naarChecks(page, "Claude Code past, verder →");

  // Stap 3: de coach heeft voorgesteld; voorgestelde waarde is geselecteerd.
  await expect(page.getByRole("heading", { name: /Zes checks/ })).toBeVisible();
  await expect(page.getByLabel("Persoonsgegevens", { exact: true })).toBeChecked();
  await expect(page.getByLabel("Mijn afdeling of team", { exact: true })).toBeChecked();
  await expect(page.getByText("Voorgesteld door de coach").first()).toBeVisible();

  // Zonder de aanvullende vragen (rode vlaggen) kun je niet verder: duidelijke foutmelding.
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  await expect(page.locator(".foutmelding")).toContainText("Nog niet alle vragen zijn beantwoord");
  await expect(page.locator(".foutmelding")).toContainText("1. Accounts en wachtwoorden");

  await kies(page, "bijzondere_persoonsgegevens", "Ja");
  // Verzuim: zieke medewerkers zijn een kwetsbare groep → 2 privacy-indicatoren.
  await rustigeVerdieping(page, { kwetsbare_groepen: "Ja" });
  await geenRodeVlaggen(page);

  // Terug en weer vooruit: niets kwijt.
  await page.getByRole("button", { name: "← Terug" }).click();
  await expect(page.getByRole("heading", { name: /Welke tool past/ })).toBeVisible();
  await naarChecks(page, "Claude Code past, verder →");
  await expect(page.getByLabel("Ja", { exact: true }).first()).toBeChecked();

  await page.getByRole("button", { name: "Bekijk het advies →" }).click();

  // Stap 4: de adviescard.
  const card = page.locator(".adviescard");
  await expect(page.getByRole("heading", { name: "Eerst laten toetsen", level: 2 })).toBeFocused();
  await expect(page.locator(".adviescard__boven")).toContainText("Jouw advies");
  await expect(card).toContainText("Geadviseerde tool: Claude Code");
  await expect(card.getByRole("heading", { name: "Waarom is toetsing nodig?" })).toBeVisible();
  await expect(card).toContainText("Je use case moet eerst worden beoordeeld voordat je ermee aan de slag kunt.");
  await expect(card).toContainText("Claude Code");
  await expect(card).toContainText("Persoonsgegevens (Gegevens), Mijn afdeling of team (Gebruikers) en Serieuze gevolgen (Gevolgen – Vertrouwelijkheid).");
  await expect(card).toContainText("AI governance & compliance officer");
  await expect(card).toContainText("architect Digitale Ontwikkeling");
  await card.getByText(/^Achtergrond bij jouw advies/).click();
  const achtergrond = card.locator(".achtergrond");
  await expect(achtergrond).toContainText("Privacy: waarschijnlijk een volledige DPIA nodig");
  await expect(achtergrond).toContainText("Je werkt met gegevens van mensen in een kwetsbare positie.");
  await expect(achtergrond).toContainText("Gegevens van mensen in een kwetsbare positie: Ja");
  await expect(achtergrond).toContainText("AI: niet van toepassing");
  await expect(achtergrond).toContainText("Dit is een eerste beoordeling op basis van jouw antwoorden en de richtlijnen van IJK.");
  await expect(card).toContainText(/TC-\d{4}-\d{4}/);
  await expect(card).toContainText("adviesregister");
  // De coach legt uit in het chatvenster.
  await expect(page.locator(".chat")).toContainText('Je advies is "Eerst laten toetsen"');

  // Indienen rondt meteen af: naar Mijn aanvragen, het advies staat bovenaan.
  const ref = (await page.locator(".adviescard__voet strong").innerText()).trim();
  await expect(card).toContainText("Hiermee rond je je advies ook meteen af. Je vindt je aanvraag daarna bij Mijn aanvragen.");
  await page.getByRole("button", { name: "Aanvraag indienen voor toetsing" }).click();
  await page.waitForURL(/\/mijn-aanvragen\?afgerond=/);
  const rij = page.locator(".aanvraag").first();
  await expect(rij).toContainText(ref);
  await expect(rij).toContainText("Eerst laten toetsen");
  await expect(rij).toContainText("In toetsing");
});

test("Er is iets veranderd: wizard start opnieuw met vorige antwoorden en geeft een nieuw advies", async ({ page }) => {
  await login(page, "Testmedewerker Anna");
  await page.goto("/mijn-aanvragen");
  await page.getByRole("button", { name: /Er is iets veranderd/ }).first().click();
  await page.waitForURL(/\/wizard\?concept=/);
  await expect(page.getByText("Je past een eerder advies aan")).toBeVisible();
  await expect(page.getByLabel("Jouw use case")).toHaveValue(/verzuimdashboard/);

  await page.getByRole("button", { name: "Volgende →" }).click();
  await naarChecks(page, "Claude Code past, verder →");
  // Vorige antwoorden staan er nog; de wijziging: alleen voor mezelf, met testdata.
  await expect(page.getByLabel("Mijn afdeling of team", { exact: true })).toBeChecked();
  await kies(page, "data", "Openbare informatie");
  await kies(page, "systemen", "Geen");
  await kies(page, "gebruikers", "Alleen ikzelf");
  await kies(page, "autonomie", "Ondersteunen");
  await kiesImpact(page);
  await kies(page, "afhankelijkheid", "Experiment");
  // Bij Experiment vervallen de beheervragen; de aanvullende vraag over beheer komt dan terug (regelset 0.10.1).
  await kies(page, "proces_zonder_eigenaar", "Nee");
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();

  await expect(page.getByRole("heading", { name: "Direct aan de slag", level: 2 })).toBeVisible();
  await expect(page.locator(".adviescard")).toContainText(/TC-\d{4}-\d{4}/);
  // Claude Code: beheer bij Team Digitale Ontwikkeling; de aanvraag gaat per e-mail naar hun adres.
  await expect(page.locator(".adviescard")).toContainText("De knop opent een e-mail aan Team Digitale Ontwikkeling (digitaleontwikkeling@ijk.nl)");
  await page.getByRole("button", { name: "Account aanvragen voor Claude Code" }).click();
  await expect(page.locator(".adviescard")).toContainText("Status: Account aangevraagd");
  await expect(page.locator(".adviescard")).toContainText("Verstuur de e-mail aan Team Digitale Ontwikkeling (digitaleontwikkeling@ijk.nl)");
  // De e-mail: aan de beheerder, met het onderwerp "Aanvraag licentie <tool> - <naam>" (opnieuw te openen).
  const mail = await page.getByRole("link", { name: "Open de e-mail aan Team Digitale Ontwikkeling opnieuw" }).getAttribute("href");
  expect(mail).toMatch(/^mailto:digitaleontwikkeling@ijk\.nl\?subject=/);
  const url = new URL(mail!);
  expect(url.searchParams.get("subject")).toBe("Aanvraag licentie Claude Code - Testmedewerker Anna");
  expect(url.searchParams.get("body")).toContain("licentie aanvragen voor de Claude Code-licentie");
  expect(url.searchParams.get("body")).toContain("Testmedewerker Anna");

  // Het nieuwe advies staat naast het vorige in Mijn aanvragen.
  const nieuweRef = (await page.locator(".adviescard__voet strong").innerText()).trim();
  await page.goto("/mijn-aanvragen");
  await expect(page.locator(".aanvraag", { hasText: nieuweRef })).toContainText("Account aangevraagd");
  await expect(page.locator(".aanvraag", { hasText: "In toetsing" }).first()).toBeVisible();
});

test("een medewerker ziet alleen zijn eigen aanvragen", async ({ page }) => {
  await login(page, "Testmedewerker Bram");
  await page.goto("/mijn-aanvragen");
  await expect(page.getByText("Je hebt nog geen adviezen")).toBeVisible();
  const res = await page.request.get("/api/mijn-aanvragen");
  expect((await res.json()).adviezen).toEqual([]);
});

test("rode vlag: Niet op deze manier, met alternatief en zonder aanvraagknop", async ({ page }) => {
  await login(page, "Testmedewerker Bram");
  await naarStap3(page, "Ik wil een rooster-app met echte gegevens zonder toetsing op internet zetten (testscenario).");
  await naarChecks(page);
  await kies(page, "open_zonder_toetsing", "Ja");
  // "AI beslist over mensen" verschijnt alleen bij Autonomie = Beslissen (regelset 0.8).
  await expect(page.locator("#veld-ai_beslist_over_mensen")).toHaveCount(0);
  await rustigeVerdieping(page);
  // "Beheer en verantwoordelijkheid" vervalt als de beheervragen worden gesteld (regelset 0.10.1).
  for (const v of ["persoonlijke_inlog_of_secrets", "proces_zonder_eigenaar"]) {
    if (await page.locator(`#veld-${v}`).count()) await kies(page, v, "Nee");
  }
  // Coach is onzeker over sommige checks: die moet de medewerker bevestigen of zijn al voorgesteld.
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  const card = page.locator(".adviescard");
  await expect(page.getByRole("heading", { name: "Niet op deze manier", level: 2 })).toBeVisible();
  await expect(card).toContainText("een oplossing met echte gegevens die zonder toetsing openstaat");
  await expect(card).toContainText("Eerst toetsen, dan pas delen.");
  // Regelset 0.10.2: de toetsers krijgen een melding; de medewerker ziet dat.
  await expect(card).toContainText("Zij zijn op de hoogte gebracht van dit advies.");
  await expect(card).not.toContainText("Rode vlag");
  // Waarom: de aanvullende vraag met Ja. Hoe: het alternatief en concrete stappen bij die vraag.
  await expect(card).toContainText("Bij de laatste controle antwoordde je Ja op: een oplossing met echte gegevens die zonder toetsing openstaat.");
  await expect(card.getByRole("heading", { name: "Hoe ga je verder?" })).toBeVisible();
  await expect(card.locator("ol.aanpak li[data-stap=vlag_niet_openzetten]")).toBeVisible();
  await expect(card.locator("ol.aanpak li").last()).toHaveAttribute("data-stap", "rood_opnieuw");
  // In de antwoorden: ook bij de aanvullende vraag de kleur (rood), net als bij de checks.
  await card.getByText(/^Achtergrond bij jouw advies/).click();
  await expect(card.locator(".achtergrond")).toContainText("Toegang voor anderen: Ja rood");
  await expect(card.getByRole("button", { name: /Account aanvragen|Aanvraag indienen/ })).toHaveCount(0);

  // Ook hier kun je afronden: het gesprek wordt opgeruimd, het advies blijft in het register.
  await card.getByRole("button", { name: "Afronden" }).click();
  await page.waitForURL(/\/mijn-aanvragen\?afgerond=/);
  await expect(page.locator(".aanvraag").first()).toContainText("Niet op deze manier");
  // Er is geen concept (met gesprek) meer dat bij dit advies hoort.
  const concept = await (await page.request.get("/api/concept")).json();
  expect(concept.concept?.adviesId ?? null).toBeNull();
});

test("meerdere antwoorden: collega's én klanten bij Gebruikers → de hoogste kleur telt", async ({ page }) => {
  await login(page, "Testmedewerker Bram");
  await naarStap3(page, "Een overzicht van openstaande facturen voor mijn team.");
  await naarChecks(page);
  await expect(page.locator("#veld-gebruikers")).toContainText("Je kunt meerdere antwoorden kiezen.");
  await expect(page.locator("#veld-impact")).not.toContainText("Je kunt meerdere antwoorden kiezen.");
  await kies(page, "data", "Interne informatie");
  await kies(page, "systemen", "Geen");
  await kies(page, "gebruikers", "Een paar collega's");
  await vinkAan(page, "gebruikers", "Klanten of andere mensen buiten IJK");
  await expect(page.locator("#veld-gebruikers").getByLabel("Een paar collega's", { exact: true })).toBeChecked();
  await expect(page.locator("#veld-gebruikers").getByLabel("Klanten of andere mensen buiten IJK", { exact: true })).toBeChecked();
  await kies(page, "autonomie", "Ondersteunen");
  await kiesImpact(page, { beschikbaarheid: "Beperkte gevolgen" });
  await kies(page, "afhankelijkheid", "Persoonlijk gebruik");
  await geenRodeVlaggen(page);
  await page.getByRole("button", { name: "Bekijk het advies →" }).click();
  const card = page.locator(".adviescard");
  await expect(page.getByRole("heading", { name: "Eerst laten toetsen", level: 2 })).toBeVisible();
  await expect(card).toContainText("Klanten of andere mensen buiten IJK (Gebruikers).");
  // Beide gekozen antwoorden staan op de adviescard (onder "Achtergrond").
  await card.getByText(/^Achtergrond bij jouw advies/).click();
  const rij = card.locator(".achtergrond__checks > li", { hasText: "Gebruikers" });
  await expect(rij).toContainText("Een paar collega's");
  await expect(rij).toContainText("Klanten of andere mensen buiten IJK");
});
