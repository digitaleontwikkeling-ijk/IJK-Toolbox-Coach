"use client";
/**
 * "Wat ik al weet": de punten die de coach minimaal moet weten vóór het tooladvies (tools.yaml), met per punt of
 * het al bekend is. Niet alleen een kleur of icoon: de status staat er in tekst bij.
 */
import { punten } from "@/domain/fase1";
import type { StapProps } from "./types";

export function WatIkWeet({ content, data }: Pick<StapProps, "content" | "data">) {
  const t = content.teksten.fase1;
  const lijst = punten(content.tools, data.beschrijving, data.verduidelijking);
  return (
    <aside className="wat-ik-weet" aria-labelledby="wat-ik-weet-kop">
      <h3 id="wat-ik-weet-kop">{t.weten_titel}</h3>
      <ul>
        {lijst.map((p) => (
          <li key={p.id} className={p.bekend ? "wat-ik-weet__bekend" : "wat-ik-weet__open"}>
            <span aria-hidden="true">{p.bekend ? "✓" : "○"}</span> {p.naam}
            <span className="wat-ik-weet__status">
              {" "}({p.bron === "beschrijving" ? t.bekend_beschrijving : p.bron === "antwoord" ? t.bekend_antwoord : t.open})
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
