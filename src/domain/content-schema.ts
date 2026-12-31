/**
 * Schema's voor de content-bestanden in `content/`.
 *
 * Naast de vorm van de bestanden controleren we ook de onderlinge verwijzingen
 * (bestaat een genoemde kleur, toetser of check?), zodat een fout in de YAML
 * bij het opstarten opvalt en niet pas bij een advies.
 */
import { z } from "zod";

const id = z.string().regex(/^[a-z0-9_]+$/, "gebruik alleen kleine letters, cijfers en _");
const tekst = z.string().trim().min(1);
const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "verwacht een hexkleur zoals #50A78A");

export const VERVOLGACTIES = [
  "accountaanvraag",
  "accountaanvraag_met_voorwaarden",
  "toetsing",
  "alleen_vastleggen",
] as const;

const kleurSchema = z.object({
  id,
  uitkomst: tekst,
  hex,
  tekstkleur: hex,
  vervolgactie: z.enum(VERVOLGACTIES),
  /** Welke toetsers horen bij deze uitkomst: geen, per oranje check, of alle toetsers samen. */
  toetsers: z.enum(["geen", "per_check", "alle"]).default("geen"),
  /** Geen alternatief bij deze uitkomst? Dan neemt Team Digitale Ontwikkeling contact op. */
  contact_als_geen_alternatief: z.boolean().default(false),
  /** Bij deze uitkomst krijgen de toetsers een melding (ter informatie), ook als er geen aanvraag is (regelset 0.10.2). */
  melding_toetsers: z.boolean().default(false),
  motivatie: tekst,
});

const antwoordSchema = z.object({
  id,
  label: tekst,
  /** Korte naam voor "Waarom deze kleur?" (standaard het label). */
  kort: tekst.optional(),
  /** Toelichting achter het "i"-knopje bij deze keuze. */
  uitleg: tekst.optional(),
  kleur: id,
  voorwaarde: tekst.optional(),
  alternatief: tekst.optional(),
  /** Wat je extra moet regelen bij dit antwoord. */
  extra_regelen: tekst.optional(),
  /** Hetzelfde voluit, als maatregel onder "Let op" op de adviescard (regelset 0.9.3). */
  let_op: tekst.optional(),
});

const hulpSchema = z.array(z.object({ kop: tekst.optional(), tekst })).default([]);

const deelvraagSchema = z.object({
  id,
  naam: tekst,
  vraag: tekst,
  /** Voorbeeld per antwoord-id. Alleen voor de coach; niet zichtbaar in de wizard. */
  voorbeelden: z.record(id, tekst).default({}),
});

const checkSchema = z.object({
  id,
  nummer: z.number().int().positive(),
  naam: tekst,
  vraag: tekst,
  toetser: id,
  /** Mag de medewerker meerdere antwoorden kiezen? De hoogste kleur telt. */
  meerdere: z.boolean().default(false),
  hulp: hulpSchema,
  antwoorden: z.array(antwoordSchema).min(1),
  /** Deelvragen met dezelfde schaal (bijvoorbeeld Impact: B, I, V). De hoogste kleur telt. */
  deelvragen: z.array(deelvraagSchema).default([]),
});

const extraVraagSchema = z.object({
  id,
  check: id,
  toon_bij: z.array(id).min(1),
  vraag: tekst,
  uitleg: tekst.optional(),
  /** Mag de medewerker "Weet ik niet zeker" antwoorden? (telt bij de privacy-telling als indicator) */
  onzeker_mogelijk: z.boolean().default(false),
});

const rodeVlagSchema = z.object({
  id,
  nummer: z.number().int().positive(),
  /** Alleen stellen bij deze antwoorden op een check; anders is het antwoord "nee". */
  toon_bij: z.object({ check: id, antwoorden: z.array(id).min(1) }).optional(),
  /** Korte titel boven de vraag (regelset 0.9.5), bijvoorbeeld "Accounts en wachtwoorden". */
  titel: tekst.optional(),
  vraag: tekst,
  uitleg: tekst.optional(),
  kort: tekst,
  alternatief: tekst.optional(),
  /** "Zo pak je het aan" bij ja: concrete stappen (regelset 0.9.2). */
  aanpak: z.array(z.object({ id, tekst })).max(4).default([]),
});

/**
 * De gegevens die de verdieping (privacy en AI) kent. De afleidingen uit de checks staan in
 * `verdieping.ts`; de vragen en teksten in de regelset. Beide moeten precies deze id's kennen.
 */
export const GEGEVEN_IDS = [
  "ai_gebruik",
  "kwetsbare_groepen",
  "koppeling_datasets",
  "grote_schaal",
  "profilering",
  "geautomatiseerd_besluit",
  "significante_gevolgen",
  "ai_invloed",
  "ai_doorslaggevend",
  "ai_domein",
  "ai_discriminatie",
  "ai_herziening",
  "ai_transparantie",
  "ai_toezicht",
  "ai_uitlegbaarheid",
  "beheer_beheerder",
  "beheer_afgestemd",
  "beheer_onderhoud",
  "beheer_vertrek",
] as const;
export type GegevenId = (typeof GEGEVEN_IDS)[number];
/** DPIA-indicatoren kunnen ook uit de extra vraag over bijzondere persoonsgegevens komen. */
export const DPIA_BRONNEN = [...GEGEVEN_IDS, "bijzondere_persoonsgegevens"] as const;

const gegevenSchema = z.object({
  id: z.enum(GEGEVEN_IDS),
  spoor: z.enum(["basis", "dpia", "ai", "beheer"]),
  /** Onder welke check de vraag verschijnt. */
  plek: id,
  naam: tekst,
  vraag: tekst,
  /** Waarom vragen we dit? (korte zin onder de vraag) */
  uitleg: tekst,
  /** Inleiding als er al gedeeltelijke informatie is (de vraag wordt dan een verduidelijking). */
  signaal: tekst.optional(),
  antwoorden: z.array(z.object({ id, label: tekst })).min(2),
});
export type Gegeven = z.infer<typeof gegevenSchema>;

const klasseMetMinimum = z.object({ id, naam: tekst, minimale_uitkomst: id.optional() });

export const regelsetSchema = z
  .object({
    versie: tekst,
    gevalideerd: z.boolean(),
    kleuren: z.array(kleurSchema).min(1),
    toetsers: z.array(z.object({ id, naam: tekst })).min(1),
    checks: z.array(checkSchema).min(1),
    extra_vragen: z.array(extraVraagSchema).default([]),
    rode_vlag_kleur: id,
    rode_vlaggen: z.array(rodeVlagSchema).default([]),
    /** Verdieping: vragen voor privacy (pre-DPIA) en AI-risico. */
    gegevens: z.array(gegevenSchema),
    dpia: z.object({
      toetser: id,
      indicatoren: z.array(z.object({ id: z.enum(DPIA_BRONNEN), naam: tekst })).length(8),
      /** Oplopend op "vanaf"; de eerste begint bij 0. */
      klassen: z.array(klasseMetMinimum.extend({ vanaf: z.number().int().min(0) })).min(1),
      motivatie: tekst,
    }),
    ai_risico: z.object({
      toetser: id,
      /** Van laag naar hoog. */
      klassen: z.array(klasseMetMinimum).min(1),
      regels: z.array(z.object({ gegeven: z.enum(GEGEVEN_IDS), antwoord: id, klasse: id, voorwaarde: tekst.optional() })),
      motivatie: tekst,
    }),
    /**
     * Beheer en onderhoud (regelset 0.10): vragen onder Gebruik en beheer, alleen bij tools waarmee je iets bouwt dat
     * beheerd moet worden. Wanneer welke vraag verschijnt, staat in src/domain/verdieping.ts.
     */
    beheer: z.object({
      toetser: id,
      /** Tools (id uit tools.yaml) waarbij de vragen verschijnen, als hoofdtool of als aanvullende tool. */
      tools: z.array(id).min(1),
      /** Ook bij een tool buiten de IJK Toolbox. */
      ook_bij_tool_buiten_toolbox: z.boolean(),
      /** Antwoorden bij Gebruik en beheer waarbij de vragen niet verschijnen (bijvoorbeeld Experiment). */
      niet_bij: z.array(id).default([]),
      /** Antwoorden bij Gebruik en beheer die structureel gebruik door anderen zijn (dan ook de vragen over afstemming en vertrek). */
      structureel: z.array(id).min(1),
      /** Aanvullende vraag die vervalt als de beheervragen worden gesteld. */
      vervangt_rode_vlag: id.optional(),
      /** Per antwoord: wat je moet regelen, eventueel met een minimale kleur en alleen bij bepaald gebruik. */
      regels: z.array(
        z.object({
          gegeven: z.enum(GEGEVEN_IDS),
          antwoord: id,
          maatregel: tekst,
          minimale_uitkomst: id.optional(),
          alleen_bij: z.array(id).optional(),
        }),
      ),
      motivatie: tekst,
    }),
    /** "Weet ik niet zeker" bij een aanvullende vraag: minstens deze kleur, met deze toetsers. */
    rode_vlag_onzeker: z.object({ minimale_uitkomst: id, toetsers: z.array(id).min(1), motivatie: tekst }),
    /** Een tool buiten de IJK Toolbox: minstens deze kleur en altijd deze toetsers. */
    tool_buiten_toolbox: z.object({
      minimale_uitkomst: id,
      toetsers: z.array(id).min(1),
      motivatie: tekst,
    }),
    motivatie_rode_vlag: tekst,
  })
  .superRefine((r, ctx) => {
    const fout = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    const kleurIds = new Set(r.kleuren.map((k) => k.id));
    const toetserIds = new Set(r.toetsers.map((t) => t.id));
    const checkById = new Map(r.checks.map((c) => [c.id, c]));
    const extraIds = new Set(r.extra_vragen.map((e) => e.id));
    const vlagIds = new Set(r.rode_vlaggen.map((v) => v.id));

    dubbel(r.kleuren.map((k) => k.id), "kleur", fout);
    dubbel(r.checks.map((c) => c.id), "check", fout);
    dubbel(r.rode_vlaggen.map((v) => v.id), "rode vlag", fout);
    dubbel(r.rode_vlaggen.flatMap((v) => v.aanpak.map((a) => a.id)), "aanpakstap bij een rode vlag", fout);
    dubbel(r.extra_vragen.map((e) => e.id), "extra vraag", fout);

    if (!kleurIds.has(r.rode_vlag_kleur)) fout(`rode_vlag_kleur: onbekende kleur "${r.rode_vlag_kleur}"`);

    for (const c of r.checks) {
      if (!toetserIds.has(c.toetser)) fout(`check ${c.id}: onbekende toetser "${c.toetser}"`);
      dubbel(c.antwoorden.map((a) => a.id), `antwoord in check ${c.id}`, fout);
      for (const a of c.antwoorden) {
        if (!kleurIds.has(a.kleur)) fout(`check ${c.id}, antwoord ${a.id}: onbekende kleur "${a.kleur}"`);
      }
      if (c.deelvragen.length && c.meerdere) fout(`check ${c.id}: deelvragen en meerdere antwoorden gaan niet samen`);
      dubbel(c.deelvragen.map((d) => d.id), `deelvraag in check ${c.id}`, fout);
      for (const d of c.deelvragen) {
        for (const a of Object.keys(d.voorbeelden)) {
          if (!c.antwoorden.some((x) => x.id === a)) fout(`check ${c.id}, deelvraag ${d.id}: onbekend antwoord "${a}"`);
        }
      }
    }

    for (const e of r.extra_vragen) {
      const c = checkById.get(e.check);
      if (!c) fout(`extra vraag ${e.id}: onbekende check "${e.check}"`);
      else for (const a of e.toon_bij) {
        if (!c.antwoorden.some((x) => x.id === a)) fout(`extra vraag ${e.id}: onbekend antwoord "${a}"`);
      }
    }

    for (const v of r.rode_vlaggen) {
      if (!v.toon_bij) continue;
      const c = checkById.get(v.toon_bij.check);
      if (!c) fout(`rode vlag ${v.id}: onbekende check "${v.toon_bij.check}"`);
      else for (const a of v.toon_bij.antwoorden) {
        if (!c.antwoorden.some((x) => x.id === a)) fout(`rode vlag ${v.id}: onbekend antwoord "${a}"`);
      }
    }

    // Verdieping
    dubbel(r.gegevens.map((g) => g.id), "gegeven", fout);
    for (const g of GEGEVEN_IDS) if (!r.gegevens.some((x) => x.id === g)) fout(`gegevens: "${g}" ontbreekt`);
    for (const g of r.gegevens) {
      if (!checkById.has(g.plek)) fout(`gegeven ${g.id}: onbekende plek (check) "${g.plek}"`);
      dubbel(g.antwoorden.map((a) => a.id), `antwoord bij gegeven ${g.id}`, fout);
    }
    const antwoordBestaat = (gegeven: string, antwoord: string) =>
      r.gegevens.find((g) => g.id === gegeven)?.antwoorden.some((a) => a.id === antwoord) ?? false;
    if (!toetserIds.has(r.dpia.toetser)) fout(`dpia: onbekende toetser "${r.dpia.toetser}"`);
    dubbel(r.dpia.indicatoren.map((i) => i.id), "DPIA-indicator", fout);
    if (r.dpia.klassen[0]?.vanaf !== 0) fout("dpia: de eerste klasse moet vanaf 0 gelden");
    for (let i = 1; i < r.dpia.klassen.length; i++) {
      if (r.dpia.klassen[i]!.vanaf <= r.dpia.klassen[i - 1]!.vanaf) fout("dpia: klassen moeten oplopen");
    }
    for (const k of [...r.dpia.klassen, ...r.ai_risico.klassen]) {
      if (k.minimale_uitkomst && !kleurIds.has(k.minimale_uitkomst)) fout(`klasse ${k.id}: onbekende kleur "${k.minimale_uitkomst}"`);
    }
    if (!toetserIds.has(r.ai_risico.toetser)) fout(`ai_risico: onbekende toetser "${r.ai_risico.toetser}"`);
    const aiKlassen = new Set(r.ai_risico.klassen.map((k) => k.id));
    for (const regel of r.ai_risico.regels) {
      if (!aiKlassen.has(regel.klasse)) fout(`ai_risico: onbekende klasse "${regel.klasse}"`);
      if (!antwoordBestaat(regel.gegeven, regel.antwoord)) fout(`ai_risico: onbekend antwoord "${regel.antwoord}" bij ${regel.gegeven}`);
    }
    if (!toetserIds.has(r.beheer.toetser)) fout(`beheer: onbekende toetser "${r.beheer.toetser}"`);
    const gebruik = checkById.get("afhankelijkheid");
    const gebruikBestaat = (a: string) => gebruik?.antwoorden.some((x) => x.id === a) ?? false;
    for (const a of [...r.beheer.niet_bij, ...r.beheer.structureel]) if (!gebruikBestaat(a)) fout(`beheer: onbekend antwoord "${a}" bij Gebruik en beheer`);
    if (r.beheer.vervangt_rode_vlag && !r.rode_vlaggen.some((v) => v.id === r.beheer.vervangt_rode_vlag)) {
      fout(`beheer: onbekende aanvullende vraag "${r.beheer.vervangt_rode_vlag}"`);
    }
    for (const regel of r.beheer.regels) {
      if (!regel.gegeven.startsWith("beheer_")) fout(`beheer: regel bij "${regel.gegeven}" is geen beheervraag`);
      if (!antwoordBestaat(regel.gegeven, regel.antwoord)) fout(`beheer: onbekend antwoord "${regel.antwoord}" bij ${regel.gegeven}`);
      if (regel.minimale_uitkomst && !kleurIds.has(regel.minimale_uitkomst)) fout(`beheer: onbekende kleur "${regel.minimale_uitkomst}"`);
      for (const a of regel.alleen_bij ?? []) if (!gebruikBestaat(a)) fout(`beheer: onbekend antwoord "${a}" bij Gebruik en beheer`);
    }
    if (!kleurIds.has(r.rode_vlag_onzeker.minimale_uitkomst)) {
      fout(`rode_vlag_onzeker: onbekende kleur "${r.rode_vlag_onzeker.minimale_uitkomst}"`);
    }
    for (const t of r.rode_vlag_onzeker.toetsers) {
      if (!toetserIds.has(t)) fout(`rode_vlag_onzeker: onbekende toetser "${t}"`);
    }
    if (!kleurIds.has(r.tool_buiten_toolbox.minimale_uitkomst)) {
      fout(`tool_buiten_toolbox: onbekende kleur "${r.tool_buiten_toolbox.minimale_uitkomst}"`);
    }
    for (const t of r.tool_buiten_toolbox.toetsers) {
      if (!toetserIds.has(t)) fout(`tool_buiten_toolbox: onbekende toetser "${t}"`);
    }
  });

function dubbel(ids: string[], wat: string, fout: (m: string) => void) {
  const gezien = new Set<string>();
  for (const i of ids) {
    if (gezien.has(i)) fout(`dubbele ${wat}: "${i}"`);
    gezien.add(i);
  }
}

export type Regelset = z.infer<typeof regelsetSchema>;
export type Kleur = Regelset["kleuren"][number];
export type Check = Regelset["checks"][number];
export type Antwoord = Check["antwoorden"][number];
export type RodeVlag = Regelset["rode_vlaggen"][number];
export type Deelvraag = Check["deelvragen"][number];
export type Vervolgactie = (typeof VERVOLGACTIES)[number];

export const spelregelsSchema = z.object({
  tool: id,
  zelf_doen: z.array(tekst).min(1),
  eerst_toetsen: z.array(tekst).min(1),
  altijd: z.array(tekst).min(1),
});
export type Spelregels = z.infer<typeof spelregelsSchema>;

/** Gereserveerd tool-id voor "Een andere tool (nog niet in de IJK Toolbox)". */
export const ANDERE_TOOL = "andere_tool";

export const toolsSchema = z
  .object({
    versie: tekst,
    tools: z
      .array(
        z.object({
          id,
          naam: tekst,
          /** Wat de tool doet staat in de adviesregels (adviesregels.yaml, beheerbaar); hier alleen vaste gegevens. */
          categorie: z.enum(["werken", "automatiseren", "bouwen", "ai_modellen"]),
          /** De rol van de tool in een oplossing (vast label, bijvoorbeeld "Ontwikkeltool"). */
          rol: tekst,
          spelregels: tekst,
          /**
           * Gebruikt deze tool zelf AI? Een sterk signaal: de vraag "Gebruikt je oplossing AI?" wordt dan
           * vooraf op "Ja" gezet, maar de medewerker bevestigt of past aan (het gaat om wat de oplossing doet).
           */
          ai: z.boolean().optional(),
          /** Wie de tool beheert en waar je een licentie of account aanvraagt (de aanvraag gaat per e-mail hierheen). */
          beheer: z
            .object({
              naam: tekst,
              email: z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i, "beheer.email: geen geldig e-mailadres"),
              licentie: tekst.optional(),
              /** Naam van de licentie in de aanvraagmail ({licentie}); anders "<tool>-licentie". */
              licentienaam: tekst.optional(),
            })
            .optional(),
          /** Bij een tool zonder eigen beheer: hoe je er toegang toe krijgt ("Hoe krijg ik toegang tot deze tool?"). */
          toegang: tekst.optional(),
          /** Geen eigen beheer: het beheer (en de accountaanvraag) van deze tool geldt (tools 0.24). */
          beheer_via: id.optional(),
          /**
           * Teksten voor de medewerker bij het tooladvies (tools 0.12). De adviesregels zijn instructies voor de
           * coach en komen nooit letterlijk in beeld.
           */
          uitleg: z.object({
            /** Korte omschrijving onder de naam op de toolkaart. Ontbreekt hij, dan de rol. */
            kort: tekst.optional(),
            /** Waar de tool voor bedoeld is, in één of twee korte zinnen. */
            waarom: tekst,
            /** Waar de tool niet geschikt voor is (ook gebruikt als de tool als alternatief afvalt). */
            niet_geschikt_voor: tekst,
          }),
          /** Optioneel logo, bijvoorbeeld iconen/hubbi.png (png, svg of webp, max. 200 kB). */
          icoon: z
            .string()
            .regex(/^iconen\/[a-z0-9_-]+\.(png|svg|webp)$/, "icoon: verwacht iconen/<naam>.png, .svg of .webp")
            .optional(),
        }),
      )
      .min(1),
    behoeften: z.array(z.object({ id, omschrijving: tekst, tools: z.array(id).min(1) })).min(1),
    /** Wat de coach minimaal moet weten vóór het tooladvies (tools 0.10). */
    minimum_info: z
      .array(
        z.object({
          id,
          naam: tekst,
          vraag: tekst,
          opties: z.array(tekst).max(6).default([]),
          /** Elke groep moet een treffer in de beschrijving hebben; dan is het punt al bekend. */
          herkennen: z.array(z.array(tekst).min(1)).default([]),
          altijd_vragen: z.boolean().default(false),
        }),
      )
      .min(1),
    /** Te vaag om te adviseren: korter dan dit aantal woorden en geen taak of resultaat te herkennen (tools 0.13). */
    te_vaag: z.object({ min_woorden: z.number().int().min(1) }),
    ervaring: z.object({
      team_do: z.object({ naam: tekst, email: z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i) }),
      niveaus: z.array(z.object({ id, naam: tekst, label: tekst, ondersteuning: id })).min(2),
      ondersteuning: z.array(z.object({ id, naam: tekst, tekst, stap: tekst.optional() })).min(1),
      per_tool: z
        .array(z.object({ tool: id, minimaal: id, ondersteuning_als_lager: id, opmerking: tekst, eerst_begeleiding: z.boolean().default(false) }))
        .default([]),
    }),
    aanpak: z.object({
      per_tool: z.record(id, z.array(z.object({ id, tekst })).min(1)),
      algemeen: z.array(z.object({ id, tekst })).min(3),
      toetsing: z.array(z.object({ id, tekst })).min(3),
      alleen_vastleggen: z.array(z.object({ id, tekst })).min(1),
      alleen_vastleggen_geen_alternatief: z.array(z.object({ id, tekst })).min(3),
    }),
  })
  .strict()
  .superRefine((t, ctx) => {
    const toolIds = new Set(t.tools.map((x) => x.id));
    const fout = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    dubbel(t.tools.map((x) => x.id), "tool", fout);
    if (toolIds.has(ANDERE_TOOL)) fout(`tool-id "${ANDERE_TOOL}" is gereserveerd voor een tool buiten de toolbox`);
    for (const x of t.tools) {
      if (!x.beheer_via) continue;
      if (x.beheer) fout(`tool ${x.id}: beheer en beheer_via kunnen niet allebei`);
      if (!t.tools.find((y) => y.id === x.beheer_via)?.beheer) fout(`tool ${x.id}: beheer_via "${x.beheer_via}" is geen tool met beheer`);
    }
    dubbel(t.behoeften.map((x) => x.id), "behoefte", fout);
    for (const b of t.behoeften) {
      for (const tool of b.tools) if (!toolIds.has(tool)) fout(`behoefte ${b.id}: onbekende tool "${tool}"`);
    }
    if (!t.minimum_info.some((p) => p.id === "ervaring")) fout("minimum_info: het punt ervaring ontbreekt");
    const niveaus = t.ervaring.niveaus.map((n) => n.id);
    const steun = new Set(t.ervaring.ondersteuning.map((o) => o.id));
    for (const n of t.ervaring.niveaus) if (!steun.has(n.ondersteuning)) fout(`ervaring ${n.id}: onbekende ondersteuning`);
    for (const p of t.ervaring.per_tool) {
      if (!toolIds.has(p.tool)) fout(`ervaring.per_tool: onbekende tool "${p.tool}"`);
      if (!niveaus.includes(p.minimaal)) fout(`ervaring.per_tool ${p.tool}: onbekend niveau`);
      if (!steun.has(p.ondersteuning_als_lager)) fout(`ervaring.per_tool ${p.tool}: onbekende ondersteuning`);
    }
    for (const tool of Object.keys(t.aanpak.per_tool)) if (!toolIds.has(tool)) fout(`aanpak: onbekende tool "${tool}"`);
    const stapIds = [
      ...Object.values(t.aanpak.per_tool).flat(),
      ...t.aanpak.algemeen,
      ...t.aanpak.toetsing,
      ...t.aanpak.alleen_vastleggen,
      ...t.aanpak.alleen_vastleggen_geen_alternatief,
    ].map((x) => x.id);
    dubbel(stapIds, "aanpakstap", fout);
  });
export type ToolsConfig = z.infer<typeof toolsSchema>;

/**
 * Het beheer dat voor een tool geldt: het eigen beheer, of dat van de tool bij beheer_via (bijvoorbeeld Azure OpenAI
 * via AI Flows). `via` = de tool waarvan het beheer komt (voor het mailsjabloon).
 */
export function beheerVanTool(tools: Pick<ToolsConfig, "tools">, toolId: string) {
  const t = tools.tools.find((x) => x.id === toolId);
  if (t?.beheer) return { beheer: t.beheer, via: t.id };
  const v = t?.beheer_via ? tools.tools.find((x) => x.id === t.beheer_via) : undefined;
  return v?.beheer ? { beheer: v.beheer, via: v.id } : { beheer: undefined, via: toolId };
}

export const STATUSSEN = [
  "advies_gegeven",
  "account_aangevraagd",
  "in_toetsing",
  "goedgekeurd",
  "goedgekeurd_met_voorwaarden",
  "afgewezen",
  "contact_volgt",
] as const;
export type Status = (typeof STATUSSEN)[number];

export const tekstenSchema = z.object({
  app: z.object({ naam: tekst, testdata_melding: tekst }),
  welkom: z.object({
    fases_titel: tekst,
    fases_uitleg: z.array(tekst).length(2),
    start_knop: tekst,
    start_hint: tekst, titel: tekst, buddy_alt: tekst, tekst: z.array(tekst).min(1), inloggen: tekst }),
  schrijfregels: z.object({
    max_zinnen: z.number().int().min(1),
    max_woorden: z.number().int().min(5),
    verboden_openingen: z.array(tekst),
    verboden_afsluiters: z.array(tekst),
  }),
  fase1: z.object({
    vraag_kop: tekst,
    nog_vragen: tekst,
    verplicht: tekst,
    waarom_titel: tekst,
    niet_geschikt: tekst,
    begeleiding_titel: tekst,
    eigen_leeg: tekst,
    te_vaag: tekst,
    te_vaag_voorbeeld: tekst,
  }),
  aanpak: z.object({
    kop: tekst,
    intro: tekst,
    tool_label: tekst,
    betekenis: z.record(z.enum(VERVOLGACTIES), tekst),
    waarom_titel: tekst,
    waarom_tool: tekst,
    waarom_aansluiting: tekst,
    waarom_uitkomst_titel: z.record(z.enum(VERVOLGACTIES), tekst),
    aangegeven: tekst,
    daarom: z.record(z.enum(VERVOLGACTIES), tekst),
    waarom_vlag: tekst,
    zo_kan_het: tekst,
    stappen_titel: tekst,
    let_op_titel: tekst,
    achtergrond: tekst,
    ondersteuning: tekst,
    begeleiding_knop: tekst,
    alleen_begeleiding: tekst,
    nog_niet_ingediend: tekst,
    impact_uitleg: tekst,
    geldig_titel: tekst,
    geldig_intro: tekst,
    geldig: z.array(tekst).min(1),
    toetsers_titel: tekst,
    meekijkers_titel: tekst,
    /** Bij een uitkomst met melding_toetsers (rood): de toetsers zijn op de hoogte. */
    toetsers_ingelicht: tekst,
    toetser_uitleg: tekst,
    wat_nu_titel: tekst,
    vragen_hint: tekst,
    begeleiding_onderwerp: tekst,
    begeleiding_tekst: tekst,
  }),
  fases: z.array(z.object({ naam: tekst, stappen: z.array(z.number().int()) })),
  stappen: z.array(z.object({ nummer: z.number().int(), titel: tekst, instructie: tekst })).length(4),
  spelregels_kopjes: z.object({ zelf_doen: tekst, eerst_toetsen: tekst, altijd: tekst }),
  vervolgacties: z.record(z.enum(VERVOLGACTIES), z.object({ knop: z.string(), uitleg: tekst })),
  statussen: z.record(z.enum(STATUSSEN), tekst),
  /** Status "Advies gegeven" bij Eerst toetsen: nog niet ingediend bij de toetsers. */
  status_nog_niet_ingediend: tekst,
  afronden: z.object({ knop: tekst, met_actie: tekst }),
  onafgemaakt: z.object({ melding: tekst, knop: tekst, verwijderen: tekst, bevestig: tekst, verwijderd: tekst }),
  fase2_uitleg: z.object({
    titel: tekst,
    intro: tekst,
    hoe_titel: tekst,
    hoe: z.array(tekst).min(1),
    vragen_titel: tekst,
    vragen_intro: tekst,
    waarom_per_check: z.record(z.string(), tekst),
    aanvullend: tekst,
    daarna_titel: tekst,
    daarna_intro: tekst,
    per_vervolgactie: z.record(z.enum(VERVOLGACTIES), tekst),
    register: tekst,
    knop: tekst,
    opnieuw_lezen: tekst,
  }),
  aanvullende_vragen: z.object({ titel: tekst, intro: tekst, vraag_label: tekst, geen: tekst }),
  hoe_werkt_het: z.object({
    titel: tekst,
    link: tekst,
    intro: z.array(tekst).min(1),
    wie_titel: tekst,
    rijen: z.array(z.object({ onderdeel: tekst, wie: tekst, hoe: tekst })).min(1),
    waarom_titel: tekst,
    waarom_intro: tekst,
    waarom: z.array(tekst).min(1),
    privacy_titel: tekst,
    privacy_intro: tekst,
    privacy: z.array(tekst).min(1),
    zonder_ai_titel: tekst,
    zonder_ai: z.array(tekst).min(1),
    demo_melding: tekst,
    kleur_hint: tekst,
  }),
  na_actie: z.object({
    account_aangevraagd: tekst,
    in_toetsing: tekst,
    goedgekeurd: tekst,
    goedgekeurd_met_voorwaarden: tekst,
    afgewezen: tekst,
    contact_volgt: tekst,
  }),
  besluiten: z.object({ goedgekeurd: tekst, goedgekeurd_met_voorwaarden: tekst, afgewezen: tekst }),
  toetsing: z.object({
    titel: tekst,
    intro: tekst,
    besluit_titel: tekst,
    welke: tekst,
    waarom_jij_titel: tekst,
    waarom_jij_intro: tekst,
    waarom_jij_geen: tekst,
    wat_vragen_we: tekst,
    afwijking_titel: tekst,
    afwijking: tekst,
    besluit_label: tekst,
    besluit_rol: tekst,
    besluit_als: tekst,
    besluit_knop: tekst,
    besluit_kies: tekst,
    besluit_gelukt: tekst,
    besluit_fout: tekst,
    besluit_geen: tekst,
    toelichting_voorwaarden: tekst,
    toelichting_afwijzing: tekst,
    ter_informatie: tekst,
    ter_informatie_uitleg: tekst,
  }),
  extra_regelen_titel: tekst,
  mailsjablonen_beheer: z.object({
    titel: tekst, intro: tekst, velden_titel: tekst, aan: tekst, onderwerp: tekst, tekst: tekst, opslaan: tekst,
    herstellen: tekst, opgeslagen: tekst, hersteld: tekst, fout: tekst, aangepast: tekst, standaard: tekst,
  }),
  adviesregels_beheer: z.object({
    titel: tekst, intro: tekst, versie: tekst, algemeen: tekst, aantal: tekst, aantal_inactief: tekst, inactief: tekst, aandacht: tekst,
    soorten_titel: tekst, soorten: z.object({ beschrijving: tekst, toepassing: tekst, voorkeur: tekst, uitsluiting: tekst, combinatie: tekst, algemeen: tekst, voorwaarde: tekst, voorbeeld: tekst }), soorten_uitleg: z.object({ beschrijving: tekst, toepassing: tekst, voorkeur: tekst, uitsluiting: tekst, combinatie: tekst, algemeen: tekst, voorwaarde: tekst, voorbeeld: tekst }),
    velden: z.object({ id: tekst, titel: tekst, soort: tekst, tool: tekst, prioriteit: tekst, tekst: tekst, boven: tekst, bij: tekst, nooit_hoofdtool: tekst, trefwoorden: tekst, actief: tekst }),
    id_hulp: tekst, prioriteit_hulp: tekst, tekst_hulp: z.object({ beschrijving: tekst, toepassing: tekst, voorkeur: tekst, uitsluiting: tekst, combinatie: tekst, algemeen: tekst, voorwaarde: tekst, voorbeeld: tekst }), trefwoorden_hulp: tekst,
    toevoegen: tekst, nieuwe_regel: tekst, opslaan: tekst, annuleren: tekst, herstellen: tekst, verwijderen: tekst, terugzetten: tekst,
    status: z.object({ standaard: tekst, aangepast: tekst, nieuw: tekst }),
    opgeslagen: tekst, toegevoegd: tekst, hersteld: tekst, verwijderd: tekst, teruggezet: tekst, geannuleerd: tekst, fout: tekst,
    bevestig_verwijderen: tekst, bevestig_terugzetten: tekst, verwijderde_titel: tekst, historie_titel: tekst, historie_leeg: tekst,
    historie_toegevoegd: tekst, historie_gewijzigd: tekst, historie_verwijderd: tekst, vorige_terugzetten: tekst,
  }),
  tooladvies: z.object({ aanvullend_titel: tekst, alternatieven_titel: tekst, geen_goedkeuring: tekst, keuzehulp_titel: tekst, behoeften_titel: tekst, behoeften_uitleg: tekst, spelregels_titel: tekst, spelregels_intro: tekst, spelregels_onbekend: tekst, beheer_onbekend: tekst, toegang_titel: tekst }),
  beheer_tool: tekst,
  aanvraag_naar: tekst,
  aanvraag_mail: z.object({ onderwerp: tekst, tekst: tekst, opnieuw: tekst }),
  beheer_onbekend: tekst,
  /** Toetsers en beheerders: overzicht van alle vragen en antwoorden. */
  overzicht: z.object({
    titel: tekst,
    intro: tekst,
    intro_oud: tekst,
    kolom_vraag: tekst,
    kolom_antwoord: tekst,
    kolom_herkomst: tekst,
    herkomst: z.object({ zelf: tekst, voorstel: tekst, aangepast: tekst, afgeleid: tekst, niet_gesteld: tekst }),
  }),
  /** Adviescard voor de medewerker (compact; details onder "Meer over dit advies"). */
  achtergrond: z.object({
    titel: tekst, intro: tekst, privacy_ai_titel: tekst,
    privacy_kop: tekst, privacy_klasse: z.record(z.string(), tekst), privacy_niet_actief: tekst,
    privacy_uitleg: z.record(z.string(), tekst), privacy_niet_nodig: tekst,
    ai_kop: tekst, ai_klasse: z.record(z.string(), tekst), ai_niet_actief: tekst,
    ai_uitleg: z.record(z.string(), tekst), ai_niet_nodig: tekst,
    meegenomen: tekst, regelen_ai: tekst,
    techniek_titel: tekst, techniek_sub: tekst, techniek_geen: tekst,
    techniek: z.record(z.string(), z.object({ titel: tekst, tekst: tekst })),
    antwoorden_titel: tekst, antwoorden_intro: tekst, checks_titel: tekst, aanvullend_titel: tekst,
    privacy_groep: tekst, ai_groep: tekst, laatste_titel: tekst, laatste_geen: tekst, laatste_geen_uitleg: tekst,
    weten_titel: tekst, weten: z.array(tekst).min(1),
    privacy_feiten: z.array(z.string()), ai_feiten: z.array(z.string()),
    privacy_vragen: z.array(z.string()), ai_vragen: z.array(z.string()),
    beheer_groep: tekst, beheer_vragen: z.array(z.string()),
    namen: z.record(z.string(), tekst),
    zinnen: z.record(z.string(), z.record(z.string(), tekst)),
  }),
  adviescard: z.object({
    beoordelingen_titel: tekst,
    meer_over_advies: tekst,
    /** Toetsers en beheerders. */
    beoordelingen_toetser: tekst,
    beoordelingen_toetser_intro: tekst,
    extra_regelen_toetser: tekst,
    usecase_titel: tekst,
    herkomst_medewerker: tekst,
    herkomst_toetser: tekst,
  }),
  contact_opnieuw: z.object({ melding: tekst, knop: tekst }),
  beheer: z.object({ titel: tekst, intro: tekst }),
  verdieping: z.object({
    privacy_intro: tekst,
    privacy_intro_onzeker: tekst,
    ai_titel: tekst,
    ai_intro: tekst,
    ai_intro_onzeker: tekst,
    beheer_titel: tekst,
    beheer_intro: tekst,
    tool_voorstel: tekst,
    voortgang: tekst,
    voortgang_een: tekst,
    voortgang_klaar: tekst,
  }),
  /** Stap 3 als gesprek: één vraag tegelijk (de lijst blijft beschikbaar). */
  gesprek: z.object({
    instructie: tekst,
    intro: tekst,
    intro_zonder_coach: tekst,
    kop_check: tekst,
    kop_aanvullend: tekst,
    al_bekend: tekst,
    chat_label: tekst,
    chat_label_klaar: tekst,
    chat_label_advies: tekst,
    chat_plaatshouder_advies: tekst,
    advies_intro: tekst,
    terugkijken: tekst,
    chat_plaatshouder: tekst,
    chat_stuur: tekst,
    denkt: tekst,
    eerdere_berichten: tekst,
    volgende: tekst,
    wijzig: tekst,
    jouw_antwoord: tekst,
    klaar: tekst,
    naar_gesprek: tekst,
    fase1_intro: z.array(tekst).min(1),
    beschrijving_label: tekst,
    verduidelijking_kop_een: tekst,
    verduidelijking_kop_twee: tekst,
    zoekt_tool: tekst,
    vult_checks: tekst,
    niet_beschikbaar: tekst,
    fase2: z.object({
      intro: tekst,
      hoe_titel: tekst,
      hoe: tekst,
      daarna_titel: tekst,
      daarna_intro: tekst,
      per_vervolgactie: z.record(id, tekst),
      verder_titel: tekst,
      verder: z.array(tekst).min(1),
      knop: tekst,
    }),
    uitleg_bij: z.array(id).default([]),
    kleur_hint: tekst,
    vervolgactie_uitleg: z.record(id, tekst).default({}),
    kop_beschrijving: tekst,
    kop_tool: tekst,
    kop_fase2: tekst,
    fase1_vraag: tekst,
    beschrijving_hulp: z.array(tekst).min(1),
    chat_label_start: tekst,
    leest: tekst,
    niet_beantwoord: tekst,
    tooladvies_intro: tekst,
    tool_vraag: tekst,
  }),
  privacy: z.object({
    titel: tekst,
    niet_nodig: tekst,
    per_klasse: z.record(z.string(), tekst),
    indicatoren_titel: tekst,
    geen_indicatoren: tekst,
  }),
  ai: z.object({ titel: tekst, niet_nodig: tekst, per_klasse: z.record(z.string(), tekst), redenen_titel: tekst, feiten_titel: tekst }),
  techniek: z.object({ titel: tekst, intro: tekst, punten: z.record(z.string(), tekst) }),
  disclaimer: tekst,
  andere_tool: z.object({
    optie: tekst,
    naam_label: tekst,
    link_label: tekst,
    link_hulp: tekst,
    link_fout: tekst,
    uitleg: tekst,
    kenmerk: tekst,
  }),
  coach_niet_beschikbaar: tekst,
});
export type Teksten = z.infer<typeof tekstenSchema>;
