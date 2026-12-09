/**
 * Schrijfregels voor berichten van de coach (v0.2, na de eerste test): kort, zakelijk, zonder AI-opvulling.
 * De regels (maxima en verboden openingen en afsluiters) staan in content/teksten.yaml onder `schrijfregels`.
 */
export interface Schrijfregels {
  max_zinnen: number;
  max_woorden: number;
  verboden_openingen: string[];
  verboden_afsluiters: string[];
}

export const zinnen = (tekst: string) => tekst.split(/(?<=[.!?])\s+/).map((z) => z.trim()).filter(Boolean);
export const woorden = (tekst: string) => tekst.split(/\s+/).filter(Boolean).length;

/** Wat er mis is met een bericht (leeg = in orde). */
export function controleerBericht(tekst: string, r: Schrijfregels): string[] {
  const fouten: string[] = [];
  const t = tekst.trim();
  const klein = t.toLowerCase();
  if (zinnen(t).length > r.max_zinnen) fouten.push(`meer dan ${r.max_zinnen} zinnen`);
  if (woorden(t) > r.max_woorden) fouten.push(`meer dan ${r.max_woorden} woorden`);
  const opening = r.verboden_openingen.find((o) => klein.startsWith(o.toLowerCase()));
  if (opening) fouten.push(`verboden opening: "${opening}"`);
  const afsluiter = r.verboden_afsluiters.find((a) => klein.includes(a.toLowerCase()));
  if (afsluiter) fouten.push(`verboden afsluiter: "${afsluiter}"`);
  return fouten;
}

/**
 * Haalt verboden openingszinnen en afsluiters weg (de hele zin waarin ze staan). Blijft er niets over, dan de
 * oorspronkelijke tekst.
 */
export function zonderOpvulling(tekst: string, r: Schrijfregels): string {
  const over = zinnen(tekst).filter((z, i) => {
    const k = z.toLowerCase();
    if (i === 0 && r.verboden_openingen.some((o) => k.startsWith(o.toLowerCase()))) return false;
    return !r.verboden_afsluiters.some((a) => k.includes(a.toLowerCase()));
  });
  return over.length ? over.join(" ") : tekst.trim();
}
