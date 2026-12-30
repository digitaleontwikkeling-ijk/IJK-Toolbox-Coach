/** Uitleg wat AI wel en niet doet in de tool. Teksten uit content/teksten.yaml (hoe_werkt_het). */
import type { Teksten } from "@/domain/content-schema";
import { BuddyGroot } from "./Buddy";

/** "Label: tekst" → label vet. */
function Punt({ tekst }: { tekst: string }) {
  const i = tekst.indexOf(": ");
  return <li>{i > 0 ? <><strong>{tekst.slice(0, i + 1)}</strong> {tekst.slice(i + 2)}</> : tekst}</li>;
}

export function HoeWerktHet({ t, isDemo = false }: { t: Teksten["hoe_werkt_het"]; isDemo?: boolean }) {
  return (
    <article className="uitleg">
      <div className="uitleg__kop">
        <div>
          <h1>{t.titel}</h1>
          {t.intro.map((p) => <p key={p} className="uitleg__intro">{p}</p>)}
        </div>
        <BuddyGroot alt="" className="uitleg__buddy" />
      </div>
      {isDemo && <p className="info">{t.demo_melding}</p>}

      <section aria-labelledby="wie-titel">
        <h2 id="wie-titel">{t.wie_titel}</h2>
        <ol className="uitleg__stappen">
          {t.rijen.map((r, i) => (
            <li key={r.onderdeel} className="uitleg__stap">
              <h3><span aria-hidden="true">{i + 1}. </span>{r.onderdeel}</h3>
              <p className="uitleg__wie">{r.wie}</p>
              <p>{r.hoe}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="waarom-titel">
        <h2 id="waarom-titel">{t.waarom_titel}</h2>
        <p>{t.waarom_intro}</p>
        <ul>{t.waarom.map((w) => <Punt key={w} tekst={w} />)}</ul>
      </section>

      <section aria-labelledby="privacy-titel">
        <h2 id="privacy-titel">{t.privacy_titel}</h2>
        <p>{t.privacy_intro}</p>
        <ul>{t.privacy.map((w) => <Punt key={w} tekst={w} />)}</ul>
      </section>

      <section aria-labelledby="zonder-titel">
        <h2 id="zonder-titel">{t.zonder_ai_titel}</h2>
        {t.zonder_ai.map((p) => <p key={p}>{p}</p>)}
      </section>
    </article>
  );
}

/** Link naar de uitleg; opent in een nieuw tabblad, zodat je de wizard niet verlaat. */
export function HoeWerktHetLink({ tekst, href }: { tekst: string; href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener">
      {tekst}
      <span className="sr-only"> (opent in een nieuw tabblad)</span>
    </a>
  );
}
