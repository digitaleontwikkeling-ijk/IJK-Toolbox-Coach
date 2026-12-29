/**
 * Welkomsttekst: wat de IJK Toolbox Coach is en waar hij voor dient. Op de inlogpagina als kop (h1); bovenaan een
 * nieuw idee in de wizard zonder eigen kop, want daar heeft de stap de h1.
 */
import type { Teksten } from "@/domain/content-schema";

export function Welkom({ teksten: t, hoeWerktHet, kop = true }: {
  teksten: Pick<Teksten, "welkom" | "app" | "hoe_werkt_het">;
  hoeWerktHet: string;
  kop?: boolean;
}) {
  return (
    <section className={`welkom${kop ? "" : " welkom--compact"}`} aria-labelledby="welkom-titel">
      {kop ? <h1 id="welkom-titel">{t.welkom.titel}</h1> : <p id="welkom-titel" className="welkom__titel">{t.welkom.titel}</p>}
      {t.welkom.tekst.map((alinea) => <p key={alinea}>{alinea}</p>)}
      <p className="welkom__uitgangspunt">{t.app.uitgangspunt}</p>
      {kop && <p><a href={hoeWerktHet}>{t.hoe_werkt_het.link}</a></p>}
    </section>
  );
}
