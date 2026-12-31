/**
 * "Waarom deze kleur?" in zinnen, voor toetsers en beheerders.
 *
 * De redenen komen uit de beslisregels zelf (`evalueer`), opnieuw berekend uit de vastgelegde antwoorden. Dat kan
 * alleen betrouwbaar als het advies met dezelfde regelset is gegeven en dezelfde kleur oplevert; anders geeft deze
 * functie null en toont de kaart de vastgelegde korte motivatie. Pure functie, geen nieuwe regels.
 */
import { evalueer, toolsInAdvies, type CheckAntwoord } from "./beslisregels";
import type { Regelset } from "./content-schema";
import { ANDERE_TOOL } from "./content-schema";

export interface KleurToelichting {
  intro: string;
  zinnen: string[];
  /** Per toetser-rol de zinnen die bij die rol horen: "Waarom krijg jij deze aanvraag?" */
  voorRol: Record<string, string[]>;
}

export interface ToelichtingInvoer {
  regelversie: string;
  uitkomst: string;
  tooladvies: { tool: string; aanvullend?: { tool: string }[] };
  antwoorden: { checks: Record<string, CheckAntwoord>; extraVragen: Record<string, boolean | "onzeker">; verdieping?: Record<string, string> };
  rodeVlaggen: Record<string, boolean | "onzeker">;
}

const hoofdletter = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function kleurToelichting(regelset: Regelset, a: ToelichtingInvoer): KleurToelichting | null {
  if (a.regelversie !== regelset.versie) return null;
  let u;
  try {
    u = evalueer(
      {
        checks: a.antwoorden.checks,
        extraVragen: a.antwoorden.extraVragen,
        rodeVlaggen: a.rodeVlaggen,
        verdieping: a.antwoorden.verdieping ?? {},
        toolBuitenToolbox: a.tooladvies.tool === ANDERE_TOOL,
        tools: toolsInAdvies(a.tooladvies),
      },
      regelset,
    );
  } catch {
    return null;
  }
  if (u.kleur !== a.uitkomst) return null;

  const uitkomstVan = (kleurId: string | undefined) => regelset.kleuren.find((k) => k.id === kleurId)?.uitkomst ?? kleurId ?? "";
  const minimum = (signaal: string): string | undefined => {
    if (signaal === "tool_buiten_toolbox") return regelset.tool_buiten_toolbox.minimale_uitkomst;
    if (signaal === "rode_vlag_onzeker") return regelset.rode_vlag_onzeker.minimale_uitkomst;
    if (signaal === "dpia") return regelset.dpia.klassen.find((k) => k.id === u.dpia.klasse)?.minimale_uitkomst;
    if (signaal === "ai_risico") return regelset.ai_risico.klassen.find((k) => k.id === u.aiRisico.klasse)?.minimale_uitkomst;
    if (signaal === "beheer") {
      const rangen = u.beheer.redenen.flatMap((r) => (r.minimaleUitkomst ? [regelset.kleuren.findIndex((k) => k.id === r.minimaleUitkomst)] : []));
      return rangen.length ? regelset.kleuren[Math.max(...rangen)]?.id : undefined;
    }
    return undefined;
  };

  // Bij welke toetser hoort elke reden? Check: de toetser van de check; beoordeling: de toetser(s) ervan.
  const rollenVan = (r: (typeof u.redenen)[number]): string[] => {
    if (r.soort === "check") {
      const t = regelset.checks.find((c) => c.id === r.checkId)?.toetser;
      return t ? [t] : [];
    }
    if (r.soort === "rode_vlag") return regelset.toetsers.map((t) => t.id);
    if (r.signaal === "dpia") return [regelset.dpia.toetser];
    if (r.signaal === "ai_risico") return [regelset.ai_risico.toetser];
    if (r.signaal === "beheer") return [regelset.beheer.toetser];
    if (r.signaal === "tool_buiten_toolbox") return regelset.tool_buiten_toolbox.toetsers;
    return regelset.rode_vlag_onzeker.toetsers;
  };
  const zinnen = u.redenen.map((r) => {
    if (r.soort === "check") {
      const waar = r.deelvraagNaam ? `${r.checkNaam} (${r.deelvraagNaam})` : r.checkNaam;
      return `Bij ${waar} is gekozen voor ‘${r.antwoordLabel}’.`;
    }
    if (r.soort === "rode_vlag") return `Op de aanvullende vraag over ${r.kort} is ‘ja’ geantwoord.`;
    const min = minimum(r.signaal);
    const tekst = r.signaal === "dpia" ? `Privacy: ${r.tekst}` : hoofdletter(r.tekst);
    return min ? `${tekst}. Daarom is de uitkomst minstens ‘${uitkomstVan(min)}’.` : `${tekst}.`;
  });

  const voorRol: Record<string, string[]> = {};
  u.redenen.forEach((r, i) => {
    for (const rol of rollenVan(r)) (voorRol[rol] ??= []).push(zinnen[i]!);
  });

  const kleur = regelset.kleuren.find((k) => k.id === u.kleur)!;
  // Laagste kleur: geen opsomming van alle (groene) antwoorden.
  if (regelset.kleuren[0]?.id === kleur.id) return { intro: `De uitkomst is ‘${kleur.uitkomst}’ (${kleur.id}): alle antwoorden geven groen.`, zinnen: [], voorRol: {} };
  const intro = zinnen.length
    ? `De uitkomst is ‘${kleur.uitkomst}’ (${kleur.id}). Dat komt door het volgende:`
    : `De uitkomst is ‘${kleur.uitkomst}’ (${kleur.id}): alle antwoorden geven groen.`;
  return { intro, zinnen, voorRol };
}

export interface Afwijking {
  sleutel: string;
  vraag: string;
  voorstel: string;
  gekozen: string;
}

/**
 * Waar koos de medewerker een lager risico dan de coach voorstelde (zekerheid hoog of middel)? Bijvoorbeeld:
 * de beschrijving noemt verzuim, de coach stelde Persoonsgegevens voor, de medewerker koos Intern. De uitkomst blijft
 * uit de antwoorden komen; dit is alleen een signaal voor de medewerker (nog aanpassen) en de toetser.
 */
export function afwijkingen(
  regelset: Regelset,
  checks: Record<string, CheckAntwoord>,
  voorstellen: Record<string, { voorstel: string; zekerheid: string }> | null | undefined,
): Afwijking[] {
  const rang = (kleur: string) => regelset.kleuren.findIndex((k) => k.id === kleur);
  const uit: Afwijking[] = [];
  for (const [sleutel, v] of Object.entries(voorstellen ?? {})) {
    if (v.zekerheid === "laag") continue;
    const [checkId, deelvraagId] = sleutel.split(".");
    const c = regelset.checks.find((x) => x.id === checkId);
    if (!c) continue; // bijvoorbeeld tool.ai_gebruik
    const ruw = checks[c.id];
    const gekozenIds = deelvraagId
      ? typeof ruw === "object" && ruw && !Array.isArray(ruw) ? [ruw[deelvraagId]].filter((x): x is string => typeof x === "string") : []
      : typeof ruw === "string" ? [ruw] : Array.isArray(ruw) ? ruw : [];
    const voorstel = c.antwoorden.find((a) => a.id === v.voorstel);
    const gekozen = c.antwoorden.filter((a) => gekozenIds.includes(a.id));
    if (!voorstel || gekozen.length === 0) continue;
    if (Math.max(...gekozen.map((a) => rang(a.kleur))) >= rang(voorstel.kleur)) continue;
    const d = deelvraagId ? c.deelvragen?.find((x) => x.id === deelvraagId) : undefined;
    uit.push({
      sleutel,
      vraag: d ? `${c.naam} (${d.naam})` : c.naam,
      voorstel: voorstel.kort ?? voorstel.label,
      gekozen: gekozen.map((a) => a.kort ?? a.label).join(", "),
    });
  }
  return uit;
}

/** Korte titel van de use case: de eerste zin, ingekort tot ongeveer 70 tekens. */
export function korteTitel(beschrijving: string): string {
  const zin = beschrijving.trim().split(/(?<=[.!?])\s|\n/)[0]!.replace(/[.!?]+$/, "");
  return zin.length > 70 ? `${zin.slice(0, 70).replace(/\s+\S*$/, "")}…` : zin;
}
