/**
 * Welkomsttekst: wat de IJK Toolbox Coach is en waar hij voor dient. Op de inlogpagina als kop (h1); bovenaan een
 * nieuw idee in de wizard zonder eigen kop, want daar heeft de stap de h1.
 */
import type { Teksten } from "@/domain/content-schema";
import { BuddyGroot } from "./Buddy";

export function Welkom({ teksten: t, hoeWerktHet, kop = true }: {
  teksten: Pick<Teksten, "welkom" | "hoe_werkt_het">;
  hoeWerktHet: string;
  kop?: boolean;
}) {
  return (
    <section className={`welkom${kop ? "" : " welkom--compact"}`} aria-labelledby="welkom-titel">
      <div className="welkom__tekst">
        {kop ? <h1 id="welkom-titel">{t.welkom.titel}</h1> : <p id="welkom-titel" className="welkom__titel">{t.welkom.titel}</p>}
        {t.welkom.tekst.map((alinea) => <p key={alinea}>{alinea}</p>)}
        {kop && <p><a href={hoeWerktHet}>{t.hoe_werkt_het.link}</a></p>}
      </div>
      <BuddyGroot alt={t.welkom.buddy_alt} className="welkom__buddy" />
    </section>
  );
}

/**
 * Startscherm van een nieuw idee: de welkomsttekst met Buddy, de twee fases en de knop om het gesprek te beginnen.
 * Pas daarna verschijnen de stappenbalk en de eerste vraag. `extra` = bijvoorbeeld de melding over een onafgemaakt idee.
 */
export function Startscherm({ teksten: t, hoeWerktHet, onStart, extra }: {
  teksten: Pick<Teksten, "welkom" | "fases" | "hoe_werkt_het">;
  hoeWerktHet: string;
  onStart: () => void;
  extra?: React.ReactNode;
}) {
  return (
    // De buitenste laag zet het blok verticaal in het midden van de ruimte onder de kop.
    <div className="startscherm-ruimte">
    <section className="startscherm" aria-labelledby="welkom-titel">
      <div className="startscherm__kop">
        <div className="startscherm__tekst">
          <h1 id="welkom-titel">{t.welkom.titel}</h1>
          {t.welkom.tekst.map((alinea) => <p key={alinea}>{alinea}</p>)}
        </div>
        <BuddyGroot alt={t.welkom.buddy_alt} className="startscherm__buddy" />
      </div>
      <h2 className="startscherm__fases-titel">{t.welkom.fases_titel}</h2>
      <ol className="startscherm__fases">
        {t.fases.map((f, i) => (
          <li key={f.naam}>
            <span className="startscherm__fase-nr">Fase {i + 1}</span>
            <strong>{f.naam}</strong>
            <span>{t.welkom.fases_uitleg[i]}</span>
          </li>
        ))}
      </ol>
      <div className="startscherm__actie">
        <button type="button" className="knop knop--groot" onClick={onStart}>{t.welkom.start_knop}</button>
        <p className="hulptekst">{t.welkom.start_hint}</p>
      </div>
      {extra}
    </section>
    {/* De link uit de voet, direct onder het blok (de voet zelf is op het startscherm verborgen). */}
    <p className="startscherm__uitleg"><a href={hoeWerktHet}>{t.hoe_werkt_het.link}</a></p>
    </div>
  );
}
