/**
 * De gegevens van een (onafgemaakte) wizard. Wordt als concept opgeslagen,
 * zodat terug/vooruit en herladen geen gegevens kost.
 */
import { z } from "zod";

const kort = z.string().trim().max(500);
const id = z.string().regex(/^[a-z0-9_]+$/).max(64);

/** Vragen vóór het tooladvies: de minimale informatie (tools.yaml) plus die van de coach, één tegelijk. */
export const MAX_VERDUIDELIJKENDE_VRAGEN = 5;
/** Vragen die de coach zelf mag toevoegen. */
export const MAX_COACH_VRAGEN = 2;

export const chatBerichtSchema = z.object({
  rol: z.enum(["coach", "medewerker"]),
  tekst: z.string().trim().min(1).max(2000),
  /** In het gesprek (stap 3): bij welke vraag (veld-id) het bericht hoort, of "klaar" na de laatste vraag. */
  bij: z.string().regex(/^[a-z0-9_-]+$/).max(130).optional(),
});
export type ChatBericht = z.infer<typeof chatBerichtSchema>;

/** Een tool die (nog) niet in de IJK Toolbox zit (tool = ANDERE_TOOL). */
/** Tijdens het typen mag het concept nog onvolledig zijn; `toolGekozen` controleert bij het advies. */
export const andereToolSchema = z.object({
  naam: z.string().max(100).default(""),
  /** Optioneel. Alleen een http(s)-link telt (zie `geldigeLink`), zodat een link nooit iets anders kan uitvoeren. */
  link: z.string().max(500).default(""),
});

/** Een geldige http(s)-link, of leeg. */
export function geldigeLink(link: string | undefined): boolean {
  const l = (link ?? "").trim();
  return l === "" || /^https?:\/\/[^\s<>"]+$/i.test(l);
}
export type AndereTool = z.infer<typeof andereToolSchema>;

export const tooladviesSchema = z.object({
  behoefte: id.optional(),
  tool: id,
  /** Alleen bij tool = ANDERE_TOOL. */
  andereTool: andereToolSchema.optional(),
  motivatie: z.string().max(1000).default(""),
  /** Wat de medewerker wil bereiken (van de coach). */
  doel: z.string().max(300).optional(),
  /** De rol van de hoofdtool in de oplossing. */
  rol: z.string().max(300).optional(),
  /** Aanvullende tools bij de hoofdtool, met hun rol. Fase 2 gaat over de hoofdtool. */
  aanvullend: z.array(z.object({ tool: id, rol: z.string().max(300) })).max(2).optional(),
  /** Afgewogen alternatieven en waarom die minder passen. */
  alternatieven: z.array(z.object({ tool: id, waarom_niet: z.string().max(300) })).max(3).optional(),
  /** Waarom deze tool: 2 of 3 redenen die naar de antwoorden verwijzen (tools 0.10). */
  redenen: z.array(z.string().max(300)).max(3).optional(),
  /** Waar de tool niet geschikt voor is. */
  niet_geschikt_voor: z.string().max(300).optional(),
  /** Ervaringsniveau van de medewerker (id uit tools.yaml). Verandert de kleur nooit. */
  ervaring: id.optional(),
  /** Versie van de adviesregels bij dit advies (adviesregels.yaml + aantal beheerwijzigingen). */
  regelsversie: z.string().max(40).optional(),
  /** Kwam het advies van de coach, of koos de medewerker zelf? */
  bron: z.enum(["coach", "medewerker"]),
  geaccepteerd: z.boolean().default(false),
});
export type Tooladvies = z.infer<typeof tooladviesSchema>;

export const checkVoorstelSchema = z.object({
  voorstel: id,
  zekerheid: z.enum(["hoog", "middel", "laag"]),
  vervolgvraag: z.string().max(500).optional(),
});

export const wizardDataSchema = z.object({
  stap: z.number().int().min(1).max(4).default(1),
  beschrijving: z.string().max(4000).default(""),
  verduidelijking: z
    .array(
      z.object({
        vraag: kort,
        antwoord: z.string().max(1000).default(""),
        /** Antwoordopties van de coach; leeg = open vraag. Een eigen antwoord kan altijd. */
        opties: z.array(z.string().trim().max(100)).max(6).default([]),
        /** Gekozen opties (meerdere mogelijk) en een eigen antwoord ("Iets anders"). `antwoord` = beide samen. */
        gekozen: z.array(z.string().trim().max(100)).max(6).default([]),
        eigen: z.string().max(500).default(""),
        /** Bij een vraag over de minimale informatie: het punt (tools.yaml). Die vragen zijn verplicht. */
        punt: id.optional(),
      }),
    )
    .max(MAX_VERDUIDELIJKENDE_VRAGEN)
    .default([]),
  /** Heeft de coach al om verduidelijking gevraagd? (maximaal één ronde) */
  verduidelijkingGevraagd: z.boolean().default(false),
  tooladvies: tooladviesSchema.nullable().default(null),
  /** Tools die de medewerker niet wil (bij "andere tool vragen"). */
  uitgeslotenTools: z.array(id).max(10).default([]),
  /** check-id → antwoord-id, of een lijst bij een check met meerdere antwoorden. */
  checks: z.record(id, z.union([id, z.array(id).max(10), z.record(id, id)])).default({}),
  /** Voorstellen van de coach per check, om te tonen wat de coach dacht. */
  /** Sleutel: check-id, of check-id.deelvraag-id bij Impact. */
  coachVoorstellen: z.record(z.string().regex(/^[a-z0-9_]+(\.[a-z0-9_]+)?$/).max(130), checkVoorstelSchema).default({}),
  checksVoorgesteld: z.boolean().default(false),
  /** Heeft de medewerker de uitleg vóór fase 2 gezien? (één keer per idee) */
  fase2UitlegGezien: z.boolean().default(false),
  /** Gesprek: velden (id's zoals in stap 3) die de medewerker heeft bevestigd. */
  bevestigd: z.array(z.string().regex(/^[a-z0-9_-]+$/).max(130)).max(200).default([]),
  /** Extra vragen: ja/nee, of "onzeker" als de vraag dat toestaat. */
  extraVragen: z.record(id, z.union([z.boolean(), z.literal("onzeker")])).default({}),
  /** Verdiepingsvragen (privacy en AI): gegeven-id → antwoord-id. Alleen relevante vragen tellen mee. */
  verdieping: z.record(id, id).default({}),
  /** Aanvullende vragen: ja/nee, of "onzeker" (weet ik niet zeker). */
  rodeVlaggen: z.record(id, z.union([z.boolean(), z.literal("onzeker")])).default({}),
  chat: z.array(chatBerichtSchema).max(200).default([]),
  /** Bij "Er is iets veranderd": het advies waarop dit concept voortbouwt. */
  vorigAdviesId: z.string().uuid().nullable().default(null),
});
export type WizardData = z.infer<typeof wizardDataSchema>;

export function legeWizard(): WizardData {
  return wizardDataSchema.parse({});
}
