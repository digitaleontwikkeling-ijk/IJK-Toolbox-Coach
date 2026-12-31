"use client";
/**
 * Gedeeld door Mijn aanvragen (medewerker), Toetsing en Beheer: de naam van de use case als titel van een aanvraag,
 * en een zoekveld dat de lijst filtert op naam, beschrijving, referentie, tool, uitkomst, status en (voor toetsers en
 * beheerders) de aanvrager.
 */
import { useId } from "react";
import { datum, kleurVan, toetserNaam, toolWeergave, type AdviesDto, type ContentDto } from "./client";

const MAX_NAAM = 90;

/** De naam van de use case: de eerste zin van de beschrijving (ingekort tot ±90 tekens), met een hoofdletter. */
export function useCaseNaam(beschrijving: string): string {
  const eerste = beschrijving.trim().split(/\n/)[0]!.split(/(?<=[.!?])\s/)[0]!.replace(/[.]$/, "").trim();
  const kort = eerste.length > MAX_NAAM ? `${eerste.slice(0, eerste.lastIndexOf(" ", MAX_NAAM) > 40 ? eerste.lastIndexOf(" ", MAX_NAAM) : MAX_NAAM)}…` : eerste;
  return kort.charAt(0).toUpperCase() + kort.slice(1);
}

/** De rest van de beschrijving onder de naam, als die meer zegt dan de naam zelf (ingekort). */
export function restVanBeschrijving(beschrijving: string): string | null {
  const b = beschrijving.trim();
  const naam = useCaseNaam(b).replace(/…$/, "");
  if (b.replace(/[.]$/, "").toLowerCase() === naam.toLowerCase()) return null;
  return b.length > 200 ? `${b.slice(0, 200)}…` : b;
}

/** Alle tekst waarop gezocht kan worden. */
function zoektekst(a: AdviesDto, c: ContentDto): string {
  const k = kleurVan(c, a.uitkomst);
  return [
    a.referentie,
    a.beschrijving,
    toolWeergave(c, a.tooladvies),
    ...(a.tooladvies.aanvullend ?? []).map((x) => toolWeergave(c, x)),
    k?.uitkomst,
    k?.id,
    c.teksten.statussen[a.status],
    datum(a.aangemaaktOp),
    a.aanvrager?.naam,
    a.aanvrager?.email,
    ...a.toetsers.map((t) => toetserNaam(c, t)),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/** Filtert op alle woorden uit de zoekvraag (elk woord moet ergens voorkomen). */
export function zoek(adviezen: AdviesDto[], vraag: string, c: ContentDto): AdviesDto[] {
  const woorden = vraag.toLowerCase().split(/\s+/).filter(Boolean);
  if (woorden.length === 0) return adviezen;
  return adviezen.filter((a) => {
    const t = zoektekst(a, c);
    return woorden.every((w) => t.includes(w));
  });
}

export function Zoekveld({ waarde, onWijzig, label, gevonden, totaal }: {
  waarde: string;
  onWijzig: (v: string) => void;
  label: string;
  gevonden: number;
  totaal: number;
}) {
  const id = useId();
  return (
    <div className="zoeken" role="search">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="search"
        value={waarde}
        onChange={(e) => onWijzig(e.target.value)}
        placeholder="Bijvoorbeeld een woord uit de naam, een referentienummer of een tool"
        autoComplete="off"
      />
      {/* Schermlezers horen hoeveel aanvragen er nog zichtbaar zijn. */}
      <p className="hulptekst" role="status">
        {waarde.trim() ? `${gevonden} van ${totaal} ${totaal === 1 ? "aanvraag" : "aanvragen"} gevonden.` : ""}
      </p>
    </div>
  );
}
