/** Welkomsttekst op de startpagina: wat de IJK Toolbox Coach is en waar hij voor dient. */
import type { Teksten } from "@/domain/content-schema";

export function Welkom({ teksten: t, hoeWerktHet }: { teksten: Pick<Teksten, "welkom" | "app" | "hoe_werkt_het">; hoeWerktHet: string }) {
  return (
    <section className="welkom" aria-labelledby="welkom-titel">
      <h1 id="welkom-titel">{t.welkom.titel}</h1>
      {t.welkom.tekst.map((alinea) => <p key={alinea}>{alinea}</p>)}
      <p className="welkom__uitgangspunt">{t.app.uitgangspunt}</p>
      <p><a href={hoeWerktHet}>{t.hoe_werkt_het.link}</a></p>
    </section>
  );
}
