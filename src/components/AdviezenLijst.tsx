"use client";
/** Overzicht van aanvragen voor toetsers ("toetsing") of van alle adviezen voor beheerders ("beheer"). */
import Link from "next/link";
import { useEffect, useState } from "react";
import { beheerAdviesPad, toetsingPad } from "@/lib/paden";
import { Aanvrager } from "./Aanvrager";
import { ToolIcoon } from "./ToolIcoon";
import { restVanBeschrijving, useCaseNaam, zoek, Zoekveld } from "./AanvragenZoeken";
import { api, datum, isTerInformatie, kleurVan, toetserNaam, toolWeergave, useContent, type AdviesDto, type ContentDto } from "./client";

export function AdviezenLijst({ modus }: { modus: "toetsing" | "beheer" }) {
  const content = useContent();
  const [adviezen, setAdviezen] = useState<AdviesDto[] | null>(null);
  const [fout, setFout] = useState<string | null>(null);
  const [vraag, setVraag] = useState("");

  useEffect(() => {
    api<{ adviezen: AdviesDto[] }>(modus === "toetsing" ? "/api/toetsing" : "/api/beheer/adviezen")
      .then((r) => setAdviezen(r.adviezen))
      .catch(() => setFout("De aanvragen konden niet worden geladen."));
  }, [modus]);

  if (fout) return <p className="foutmelding" role="alert">{fout}</p>;
  if (!content || !adviezen) return <p role="status">Bezig met laden…</p>;

  const alle = adviezen;
  const gevonden = zoek(alle, vraag, content);
  const open = modus === "toetsing" ? gevonden.filter((a) => a.status === "in_toetsing") : gevonden;
  const info = modus === "toetsing" ? gevonden.filter((a) => a.status !== "in_toetsing" && isTerInformatie(content, a.uitkomst)) : [];
  const klaar = modus === "toetsing" ? gevonden.filter((a) => a.status !== "in_toetsing" && !isTerInformatie(content, a.uitkomst)) : [];

  return (
    <>
      <Zoekveld
        waarde={vraag}
        onWijzig={setVraag}
        label={modus === "toetsing" ? "Zoek in de aanvragen" : "Zoek in alle adviezen"}
        gevonden={gevonden.length}
        totaal={alle.length}
      />
      <section aria-labelledby="open-titel">
        <h2 id="open-titel">{modus === "toetsing" ? `Te beoordelen (${open.length})` : `Alle adviezen (${open.length})`}</h2>
        {open.length === 0 ? <p>{vraag.trim() ? "Geen aanvragen gevonden. Probeer een ander woord." : "Er zijn geen aanvragen."}</p> : <Lijst adviezen={open} content={content} modus={modus} />}
      </section>
      {info.length > 0 && (
        <section aria-labelledby="info-titel" style={{ marginTop: "2rem" }}>
          <h2 id="info-titel">{content.teksten.toetsing.ter_informatie} ({info.length})</h2>
          <p className="instructie">{content.teksten.toetsing.ter_informatie_uitleg}</p>
          <Lijst adviezen={info} content={content} modus={modus} />
        </section>
      )}
      {modus === "toetsing" && klaar.length > 0 && (
        <section aria-labelledby="klaar-titel" style={{ marginTop: "2rem" }}>
          <h2 id="klaar-titel">Afgehandeld ({klaar.length})</h2>
          <Lijst adviezen={klaar} content={content} modus={modus} />
        </section>
      )}
    </>
  );
}

function Lijst({ adviezen, content, modus }: { adviezen: AdviesDto[]; content: ContentDto; modus: "toetsing" | "beheer" }) {
  return (
    <ul className="aanvragen">
      {adviezen.map((a) => {
        const k = kleurVan(content, a.uitkomst)!;
        const href = modus === "toetsing" ? toetsingPad(a.id) : beheerAdviesPad(a.id);
        const rest = restVanBeschrijving(a.beschrijving);
        return (
          <li key={a.id} className="aanvraag">
            <h3 className="aanvraag__naam">
              <Link href={href}>{useCaseNaam(a.beschrijving)}<span className="sr-only"> ({a.referentie})</span></Link>
            </h3>
            <div className="aanvraag__regel">
              <span className="aanvraag__ref">{a.referentie}</span>
              <span>{datum(a.aangemaaktOp)}</span>
              <span className="badge-kleur" style={{ background: k.hex, color: k.tekstkleur }}>{k.uitkomst}</span>
              <span className="status">Status: {content.teksten.statussen[a.status]}</span>
              {a.dpiaSignaal && <span className="status">DPIA-signaal</span>}
            </div>
            <p style={{ margin: 0 }}>
              <ToolIcoon content={content} tool={a.tooladvies.tool} /><strong>{toolWeergave(content, a.tooladvies)}</strong>
              {rest && <span className="aanvraag__beschrijving"> · {rest}</span>}
            </p>
            <p className="aanvraag__aanvrager" style={{ margin: 0 }}><Aanvrager advies={a} /></p>
            {a.toetsers.length > 0 && (
              <p className="hulptekst" style={{ margin: 0 }}>
                Toetsers: {a.toetsers.map((t) => {
                  const b = a.besluiten?.find((x) => x.toetserRol === t);
                  return `${toetserNaam(content, t)} (${b ? content.teksten.besluiten[b.besluit].toLowerCase() : "nog geen besluit"})`;
                }).join(", ")}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
