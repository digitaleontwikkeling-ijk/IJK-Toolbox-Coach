import { expect, type FrameLocator, type Page } from "@playwright/test";

/**
 * Inloggen. Standaard daarna naar de wizard met een nieuw, leeg idee (tests delen één database).
 * Met { nieuwIdee: false } blijf je op de startpagina die bij de rol hoort.
 */
export async function login(page: Page, naam: string, opties: { nieuwIdee?: boolean; weergave?: "lijst" | "gesprek" } = {}) {
  // De wizard opent standaard als gesprek. De meeste tests gebruiken het formulier (een voorkeur per browser).
  if ((opties.weergave ?? "lijst") === "lijst") {
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("toolbox-coach.weergave", "lijst");
      } catch {
        // geen opslag
      }
    });
  }
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(naam) }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  // /wizard begint altijd met een nieuw, leeg idee.
  if (opties.nieuwIdee !== false) {
    await page.goto("/wizard");
    await start(page);
  }
}

/** Het startscherm van een nieuw idee: klik op "Start een gesprek met de IJK Toolbox Coach". */
export async function start(page: Page) {
  await page.getByRole("button", { name: "Start een gesprek met de IJK Toolbox Coach" }).click();
}

/**
 * Kiest precies dit antwoord binnen het blok van een check, extra vraag of rode vlag.
 * Bij een check met meerdere antwoorden worden andere aangevinkte antwoorden eerst uitgezet.
 */
export async function kies(page: Page, veld: string, label: string) {
  // Wacht tot het formulier er staat (niet meer "De coach vult de checks in…").
  await expect(page.getByText("De coach vult de checks alvast voor je in…")).toHaveCount(0);
  const blok = page.locator(`#veld-${veld} > fieldset`).first();
  await blok.waitFor();
  const opties = blok.locator(":scope > .keuze__opties input");
  let gevonden = false;
  for (let i = 0; i < (await opties.count()); i++) {
    const invoer = opties.nth(i);
    const id = await invoer.getAttribute("id");
    // Bij opties met een voorbeeldtekst staat het label apart (.keuze__label).
    const lab = page.locator(`label[for="${id}"]`);
    const tekst = (await lab.locator(".keuze__label").count()) ? await lab.locator(".keuze__label").innerText() : await lab.innerText();
    const isDit = tekst === label;
    if (isDit) gevonden = true;
    const isVakje = (await invoer.getAttribute("type")) === "checkbox";
    // Selectievakjes: precies dit antwoord aan, de rest uit. Keuzerondjes: alleen dit antwoord aanklikken.
    if (isVakje ? (await invoer.isChecked()) !== isDit : isDit) {
      await page.locator(`label[for="${id}"]`).click();
      await expect(invoer).toBeChecked({ checked: isDit });
    }
  }
  if (!gevonden) throw new Error(`Antwoord "${label}" bestaat niet bij "${veld}".`);
}

/** Vinkt een extra antwoord aan bij een check met meerdere antwoorden. */
export async function vinkAan(page: Page, veld: string, label: string) {
  const l = page.locator(`#veld-${veld} > fieldset > .keuze__opties`).getByText(label, { exact: true });
  const id = await l.getAttribute("for");
  if (!(await page.locator(`#${id}`).isChecked())) await l.click();
}

/** Impact: per deelvraag (beschikbaarheid, integriteit, vertrouwelijkheid) een niveau. Niet genoemd = Nauwelijks. */
export async function kiesImpact(page: Page, niveaus: Partial<Record<"beschikbaarheid" | "integriteit" | "vertrouwelijkheid", string>> = {}) {
  for (const d of ["beschikbaarheid", "integriteit", "vertrouwelijkheid"] as const) {
    await kies(page, `impact-${d}`, niveaus[d] ?? "Nauwelijks gevolgen");
  }
}

export const RODE_VLAGGEN = [
  "persoonlijke_inlog_of_secrets",
  "ai_beslist_over_mensen",
  "open_zonder_toetsing",
  "proces_zonder_eigenaar",
];

/** Antwoorden op de verdiepingsvragen (privacy, AI en beheer) die het risico niet verhogen. */
export const RUSTIGE_VERDIEPING: Record<string, string> = {
  ai_gebruik: "Nee",
  kwetsbare_groepen: "Nee",
  koppeling_datasets: "Nee",
  grote_schaal: "Nee",
  profilering: "Nee",
  geautomatiseerd_besluit: "Nee",
  significante_gevolgen: "Nee",
  ai_invloed: "Nee: AI heeft geen invloed op persoonlijke besluiten.",
  ai_doorslaggevend: "Ondersteunend: AI geeft informatie of advies, maar een mens beslist.",
  ai_domein: "Iets anders",
  ai_discriminatie: "Nee",
  ai_herziening: "Ja, altijd",
  ai_transparantie: "Ja, iedereen wordt hierover geïnformeerd.",
  ai_toezicht: "Ja, structureel",
  ai_uitlegbaarheid: "Goed: ik kan duidelijk uitleggen hoe de uitkomst tot stand komt.",
  // Beheer en onderhoud (regelset 0.10): goed geregeld.
  beheer_beheerder: "Collega/team",
  beheer_afgestemd: "Ja, inclusief eigenaar en achtervang",
  beheer_onderhoud: "Ja, zelfstandig",
  beheer_vertrek: "Collega neemt over",
};

/**
 * Beantwoordt de zichtbare verdiepingsvragen die nog open staan met een rustig antwoord
 * (of met `antwoorden[id]`). Herhaalt, omdat een antwoord nieuwe vragen kan laten verschijnen.
 */
export async function rustigeVerdieping(page: Page, antwoorden: Record<string, string> = {}) {
  for (let ronde = 0; ronde < 10; ronde++) {
    let gedaan = false;
    for (const blok of await page.locator("div.verdieping[id^=veld-]").all()) {
      const id = (await blok.getAttribute("id"))!.replace(/^veld-/, "");
      if ((await blok.locator("input:checked").count()) > 0) continue;
      await kies(page, id, antwoorden[id] ?? RUSTIGE_VERDIEPING[id] ?? "Nee");
      gedaan = true;
    }
    if (!gedaan) return;
  }
}

/** Alle zichtbare aanvullende vragen op "Nee", en open verdiepingsvragen rustig beantwoorden. */
export async function geenRodeVlaggen(page: Page) {
  await rustigeVerdieping(page);
  for (const v of RODE_VLAGGEN) {
    if ((await page.locator(`#veld-${v}`).count()) === 0) continue;
    await kies(page, v, "Nee");
  }
}

export async function naarStap3(page: Page, beschrijving: string) {
  await page.getByLabel("Jouw use case").fill(beschrijving);
  await page.getByRole("button", { name: "Volgende →" }).click();
  await beantwoordFase1(page);
  await expect(page.getByRole("heading", { name: /Welke tool past/ })).toBeVisible();
}

/** De koppen boven de vragen vóór het tooladvies (formulier en gesprek). */
export const FASE1_VRAAGKOP = /^(De coach heeft nog|Ik heb nog|Vraag \d+ van \d+)/;

/**
 * Beantwoordt de vragen vóór het tooladvies (tools 0.10: verplicht). Een vraag zonder antwoord krijgt een eigen
 * antwoord ("Iets anders") dat niets aan het tooladvies verandert, of het antwoord uit `antwoorden` (vraag → optie).
 */
export async function beantwoordFase1(page: Page | FrameLocator, antwoorden: Record<string, string> = {}) {
  // Ook in een iframe (Teams-tabblad): dezelfde locators.
  const scope = page as Page;
  const kop = scope.locator("h2").filter({ hasText: FASE1_VRAAGKOP });
  const tool = scope.getByRole("heading", { name: /Welke tool past|Mijn advies/ });
  await expect(kop.or(tool).first()).toBeVisible();
  for (let n = 0; n < 10 && (await kop.count()) > 0; n++) {
    const tekst = await kop.first().innerText();
    const velden = scope.locator('[id^="veld-verduidelijking-"]');
    for (let i = 0; i < (await velden.count()); i++) {
      const veld = velden.nth(i);
      const vraag = (await veld.locator("legend").first().innerText()).trim();
      const gewenst = Object.entries(antwoorden).find(([v]) => vraag.startsWith(v))?.[1];
      if (gewenst) {
        const optie = veld.locator(".keuze__opties").getByText(gewenst, { exact: true });
        const id = await optie.getAttribute("for");
        if (!(await scope.locator(`#${id}`).isChecked())) await optie.click();
        continue;
      }
      if ((await veld.locator(".keuze__opties input:checked").count()) > 0) continue;
      await veld.locator(".keuze__opties").getByText("Iets anders", { exact: true }).click();
      await veld.locator('input[id$="-eigen"]').fill("zie beschrijving");
    }
    await scope.getByRole("button", { name: "Volgende →" }).first().click();
    await expect(async () => {
      const nu = (await kop.count()) ? await kop.first().innerText().catch(() => "") : "";
      expect(nu !== tekst).toBe(true);
    }).toPass({ timeout: 15_000 });
  }
}

/**
 * Van stap 2 naar de checks: klik op "<tool> past, verder" en daarna, als het uitlegscherm
 * over fase 2 verschijnt (één keer per idee), op "Begin met de checks".
 */
export async function naarChecks(page: Page, knop: string | RegExp = /past, verder/, opties: { weergave?: "lijst" | "gesprek" } = {}) {
  await page.getByRole("button", { name: knop }).click();
  const begin = page.getByRole("button", { name: /^(Begin met de checks|Vervolg de vragen) →$/ });
  await expect(begin.or(page.getByRole("heading", { name: /Zes checks/ })).first()).toBeVisible();
  if (await begin.isVisible()) await begin.click();
  await expect(page.getByRole("heading", { name: /Zes checks/ })).toBeVisible();
  // Standaard toont de wizard het gesprek. De meeste tests vullen de lijst met alle vragen in.
  if ((opties.weergave ?? "lijst") === "lijst") await naarLijst(page);
}

/** Stap 3 in het formulier (voorkeur gezet door `login`): de lijst met alle vragen staat open. */
export async function naarLijst(page: Page) {
  await expect(page.getByRole("button", { name: "Terug naar het gesprek" })).toBeVisible();
}
