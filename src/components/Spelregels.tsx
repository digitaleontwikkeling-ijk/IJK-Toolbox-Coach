"use client";
/**
 * De spelregels van een tool in drie kolommen (uit content/spelregels/<tool>.yaml): wat kun je ermee, wanneer moet je
 * extra opletten, en de belangrijkste spelregels. Ontbreekt een lijst, dan staat dat er (geen verzonnen regels).
 */
import type { ContentDto } from "./client";

export function Spelregels({ content, tool, kopNiveau = 4 }: { content: ContentDto; tool: string; kopNiveau?: 4 | 5 }) {
  const regels = content.spelregels[tool];
  const onbekend = content.teksten.tooladvies.spelregels_onbekend;
  if (!regels) return <p className="hulptekst">{onbekend}</p>;
  const k = content.teksten.spelregels_kopjes;
  const Kop = `h${kopNiveau}` as "h4" | "h5";
  const lijst = (titel: string, items: string[]) => (
    <div>
      <Kop>{titel}</Kop>
      {items.length ? <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul> : <p className="hulptekst">{onbekend}</p>}
    </div>
  );
  return (
    <div className="spelregels">
      {lijst(k.zelf_doen, regels.zelf_doen)}
      {lijst(k.eerst_toetsen, regels.eerst_toetsen)}
      {lijst(k.altijd, regels.altijd)}
    </div>
  );
}
