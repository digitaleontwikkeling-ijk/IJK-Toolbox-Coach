/**
 * Fase 1 (tools 0.10): eerst genoeg weten, dan pas tooladvies. Pure functies, zonder AI.
 *
 * - Welke punten uit `minimum_info` zijn al bekend (uit de beschrijving of uit een antwoord)? REUSE → ASK:
 *   wat de beschrijving al zegt, wordt niet gevraagd.
 * - Welke vragen stelt de wizard daarom nog (ervaring altijd)?
 * - Welk ervaringsniveau en welke ondersteuning horen bij het antwoord en de tool? Ervaring verandert nooit de kleur.
 * - Welke stappen staan er in "Zo pak je het aan", en welke punten onder "Let op"?
 */
import type { Regelset, ToolsConfig } from "./content-schema";

/** Komt het trefwoord voor? Korte woorden (3 tekens of minder) alleen als heel woord. */
export function komtVoor(tekst: string, woord: string): boolean {
  const t = tekst.toLowerCase();
  const w = woord.toLowerCase();
  if (w.length > 3) return t.includes(w);
  return new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`, "u").test(t);
}

export interface VerduidelijkingItem {
  vraag: string;
  antwoord: string;
  opties?: string[];
  gekozen?: string[];
  punt?: string;
}

export interface Punt {
  id: string;
  naam: string;
  bekend: boolean;
  /** Waar het vandaan komt: de beschrijving, een antwoord, of (nog) nergens. */
  bron: "beschrijving" | "antwoord" | null;
}

/** Zegt de beschrijving dit punt al? Elke groep trefwoorden moet een treffer hebben. */
export function inBeschrijving(p: ToolsConfig["minimum_info"][number], beschrijving: string): boolean {
  if (p.altijd_vragen || p.herkennen.length === 0) return false;
  return p.herkennen.every((groep) => groep.some((w) => komtVoor(beschrijving, w)));
}

/**
 * Is de beschrijving te vaag om te adviseren? Kort (minder dan `te_vaag.min_woorden` woorden) én geen taak en geen
 * resultaat te herkennen, zoals "Ik wil iets met AI om tijd te besparen". Dan eerst een concreet werkdoel.
 */
export function teVaag(tools: ToolsConfig, beschrijving: string): boolean {
  const woordenAantal = beschrijving.trim().split(/\s+/).filter(Boolean).length;
  if (woordenAantal >= tools.te_vaag.min_woorden) return false;
  const herkend = (id: string) => {
    const p = tools.minimum_info.find((x) => x.id === id);
    return p ? inBeschrijving(p, beschrijving) : false;
  };
  return !herkend("taak") && !herkend("resultaat");
}

/** De checklist "Wat we al weten". */
export function punten(tools: ToolsConfig, beschrijving: string, verduidelijking: VerduidelijkingItem[]): Punt[] {
  return tools.minimum_info.map((p) => {
    if (verduidelijking.some((v) => v.punt === p.id && v.antwoord.trim())) return { id: p.id, naam: p.naam, bekend: true, bron: "antwoord" };
    if (inBeschrijving(p, beschrijving)) return { id: p.id, naam: p.naam, bekend: true, bron: "beschrijving" };
    return { id: p.id, naam: p.naam, bekend: false, bron: null };
  });
}

/** Zijn alle punten bekend? Pas dan geeft de coach een tooladvies. */
export function genoegVoorTooladvies(tools: ToolsConfig, beschrijving: string, verduidelijking: VerduidelijkingItem[]): boolean {
  return punten(tools, beschrijving, verduidelijking).every((p) => p.bekend);
}

/** De vragen voor de punten die de beschrijving nog niet zegt (ervaring altijd), in de volgorde van de content. */
export function vragenVoorPunten(tools: ToolsConfig, beschrijving: string): { vraag: string; opties: string[]; punt: string }[] {
  return tools.minimum_info
    .filter((p) => !inBeschrijving(p, beschrijving))
    .map((p) => ({
      vraag: p.vraag,
      opties: p.id === "ervaring" ? tools.ervaring.niveaus.map((n) => n.label) : p.opties,
      punt: p.id,
    }));
}

/** Het ervaringsniveau uit het antwoord op de ervaringsvraag, of null (niet beantwoord of een eigen antwoord). */
export function ervaringUit(tools: ToolsConfig, verduidelijking: VerduidelijkingItem[]): string | null {
  const v = verduidelijking.find((x) => x.punt === "ervaring");
  if (!v) return null;
  const gekozen = v.gekozen?.length ? v.gekozen : [v.antwoord];
  // Bij meer dan één gekozen niveau telt het laagste (de meeste ondersteuning).
  const ids = tools.ervaring.niveaus.filter((n) => gekozen.includes(n.label)).map((n) => n.id);
  return ids[0] ?? null;
}

export interface Ondersteuning {
  id: string;
  naam: string;
  tekst: string;
  stap?: string;
  /** Vraagt de tool meer ervaring dan de medewerker heeft? Dan deze uitleg bij het tooladvies. */
  opmerking?: string;
  /** En dan eerst begeleiding, zonder licentie- of accountaanvraag (per tool in tools.yaml). */
  eerstBegeleiding?: boolean;
}

/**
 * De ondersteuning bij een ervaringsniveau en een tool. Vraagt de tool een hoger niveau, dan minimaal de
 * ondersteuning uit `per_tool` (de zwaarste van de twee). Geen niveau bekend: null.
 */
export function ondersteuningVoor(tools: ToolsConfig, ervaring: string | null | undefined, tool: string): Ondersteuning | null {
  const e = tools.ervaring;
  const niveau = e.niveaus.findIndex((n) => n.id === ervaring);
  if (niveau < 0) return null;
  const volgorde = e.ondersteuning.map((o) => o.id);
  let id = e.niveaus[niveau]!.ondersteuning;
  const eis = e.per_tool.find((p) => p.tool === tool);
  const lager = eis ? niveau < e.niveaus.findIndex((n) => n.id === eis.minimaal) : false;
  if (eis && lager && volgorde.indexOf(eis.ondersteuning_als_lager) < volgorde.indexOf(id)) id = eis.ondersteuning_als_lager;
  const o = e.ondersteuning.find((x) => x.id === id)!;
  return { id: o.id, naam: o.naam, tekst: o.tekst, ...(o.stap ? { stap: o.stap } : {}), ...(eis && lager ? { opmerking: eis.opmerking, ...(eis.eerst_begeleiding ? { eerstBegeleiding: true } : {}) } : {}) };
}

/** Is begeleiding van Team DO nodig (meebouwen of opstart)? Dan toont de adviescard "Begeleiding aanvragen". */
export function begeleidingNodig(o: Ondersteuning | null): boolean {
  return o?.id === "meebouwen" || o?.id === "opstart";
}

/**
 * Vraagt de tool meer ervaring dan je hebt, en staat bij die tool eerst_begeleiding aan? Dan eerst begeleiding: geen licentie of account
 * aanvragen (die stap en de knop vervallen); Team DO bekijkt eerst of de tool past.
 */
export function alleenMetBegeleiding(o: Ondersteuning | null | undefined): boolean {
  return !!o?.eerstBegeleiding;
}

export interface AanpakStap {
  id: string;
  tekst: string;
}

export const MIN_STAPPEN = 3;
export const MAX_STAPPEN = 5;

/**
 * "Zo pak je het aan": 3 tot 5 concrete stappen, uit de content (geen vrije tekst van de coach).
 * - Direct aan de slag: de stappen van de tool.
 * - Met voorwaarden: elke voorwaarde wordt een stap, aangevuld met de stappen van de tool.
 * - Eerst toetsen: wat er nu gebeurt en wat je al kunt doen.
 * - Niet op deze manier: het alternatief als plan, of Team DO neemt contact op.
 * Begeleiding (meebouwen, opstart, check-in) komt er als stap bij, behalve bij Niet op deze manier.
 */
export function aanpakStappen(
  tools: ToolsConfig,
  invoer: {
    vervolgactie: string;
    tool: string;
    voorwaarden: string[];
    alternatieven: string[];
    ondersteuning: Ondersteuning | null;
    /** Niet op deze manier door een aanvullende vraag: de stappen die bij die vraag horen (regelset). */
    vlagStappen?: AanpakStap[];
  },
): AanpakStap[] {
  const a = tools.aanpak;
  const vanTool = a.per_tool[invoer.tool] ?? a.algemeen;
  const steun = invoer.ondersteuning?.stap ? [{ id: `ondersteuning_${invoer.ondersteuning.id}`, tekst: invoer.ondersteuning.stap }] : [];
  let stappen: AanpakStap[];
  switch (invoer.vervolgactie) {
    // Vraagt de tool meer ervaring dan je hebt (opmerking)? Dan eerst begeleiding en geen licentie aanvragen.
    case "accountaanvraag":
      stappen = alleenMetBegeleiding(invoer.ondersteuning) ? [...steun, ...vanTool.slice(1)] : [vanTool[0]!, ...steun, ...vanTool.slice(1)];
      break;
    case "accountaanvraag_met_voorwaarden":
      stappen = [
        ...(alleenMetBegeleiding(invoer.ondersteuning) ? [] : [vanTool[0]!]),
        ...steun,
        ...invoer.voorwaarden.map((v, i) => ({ id: `voorwaarde_${i + 1}`, tekst: v })),
        ...vanTool.slice(1),
      ];
      break;
    case "toetsing":
      stappen = [...a.toetsing.slice(0, 2), ...steun, ...a.toetsing.slice(2)];
      break;
    default: {
      // Eerst wat je concreet doet: de stappen bij de aanvullende vraag, of anders het alternatief zelf.
      const plan = invoer.vlagStappen?.length
        ? invoer.vlagStappen
        : invoer.alternatieven.map((x, i) => ({ id: `alternatief_${i + 1}`, tekst: x }));
      stappen = plan.length
        ? [...plan.slice(0, MAX_STAPPEN - a.alleen_vastleggen.length), ...a.alleen_vastleggen]
        : [...a.alleen_vastleggen_geen_alternatief];
    }
  }
  // Dubbele teksten eruit, maximaal vijf; te weinig? Aanvullen met de algemene stappen (vóór de laatste stap
  // "doorloop de wizard opnieuw" bij Niet op deze manier).
  const uniek = stappen.filter((s, i) => stappen.findIndex((x) => x.tekst === s.tekst) === i);
  const slot = invoer.vervolgactie === "alleen_vastleggen" && plan(invoer) ? uniek.splice(-a.alleen_vastleggen.length) : [];
  for (const s of a.algemeen) if (uniek.length + slot.length < MIN_STAPPEN && !uniek.some((x) => x.id === s.id)) uniek.push(s);
  uniek.push(...slot);
  return uniek.slice(0, MAX_STAPPEN);
}

/** Is er bij Niet op deze manier een plan (stappen bij de vraag of een alternatief)? */
function plan(invoer: { alternatieven: string[]; vlagStappen?: AanpakStap[] }): boolean {
  return (invoer.vlagStappen?.length ?? 0) > 0 || invoer.alternatieven.length > 0;
}

export interface LetOp {
  id: string;
  risico: string;
  maatregel: string;
}

/**
 * "Let op": maximaal drie risico's uit de checks, elk met een maatregel, plus de maatregelen bij beheer. Uit de gekozen antwoorden waar de regelset iets bij
 * zegt wat je extra moet regelen (bijvoorbeeld bij Afhankelijkheid). Geen risico's: een lege lijst (dan geen kop).
 */
export function letOpPunten(regelset: Regelset, checks: Record<string, unknown>, verdieping: Record<string, string> = {}): LetOp[] {
  const lijst = (v: unknown): string[] =>
    typeof v === "string" ? [v] : Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  // Beheer en onderhoud (regelset 0.10): de maatregelen bij de antwoorden. In `verdieping` staan alleen de vragen
  // die bij dit advies zijn gesteld (zie beslisInvoerUit), dus geen eigen relevantieregels hier.
  const gebruik = lijst(checks.afhankelijkheid);
  const beheer = regelset.beheer.regels
    .filter((b) => verdieping[b.gegeven] === b.antwoord && (!b.alleen_bij || b.alleen_bij.some((a) => gebruik.includes(a))))
    .map((b): LetOp => {
      const g = regelset.gegevens.find((x) => x.id === b.gegeven);
      const label = g?.antwoorden.find((a) => a.id === b.antwoord)?.label ?? b.antwoord;
      return { id: `${b.gegeven}.${b.antwoord}`, risico: `${g?.naam ?? b.gegeven}: ${label.charAt(0).toLowerCase()}${label.slice(1)}`, maatregel: b.maatregel };
    });
  const uitChecks = regelset.checks
    .flatMap((c) =>
      c.antwoorden
        .filter((a) => a.extra_regelen && lijst(checks[c.id]).includes(a.id))
        .map((a) => {
          const naam = a.kort ?? a.label;
          return { id: `${c.id}.${a.id}`, risico: `${c.naam}: ${naam.charAt(0).toLowerCase()}${naam.slice(1)}`, maatregel: a.let_op ?? a.extra_regelen! };
        }),
    )
    .slice(0, 3);
  return [...uitChecks, ...beheer].slice(0, 6);
}

/**
 * REUSE: stelde de coach in fase 1 precies de vraag van een check (zelfde vraag, gekozen uit de antwoorden van die
 * check, zonder eigen antwoord), dan geldt dat antwoord in fase 2 en wordt de vraag niet opnieuw gesteld. Geeft per
 * check de gekozen antwoord-id's.
 */
export function checksUitFase1(regelset: Regelset, verduidelijking: VerduidelijkingItem[]): Record<string, string[]> {
  const uit: Record<string, string[]> = {};
  for (const c of regelset.checks) {
    if (c.deelvragen.length > 0) continue;
    const v = verduidelijking.find((x) => x.vraag.trim() === c.vraag.trim());
    const gekozen = v?.gekozen ?? [];
    if (!v || gekozen.length === 0 || (v as { eigen?: string }).eigen?.trim()) continue;
    const ids = gekozen.map((label) => c.antwoorden.find((a) => a.label === label)?.id);
    if (ids.some((x) => !x)) continue;
    uit[c.id] = c.meerdere ? (ids as string[]) : [ids[0]!];
  }
  return uit;
}
