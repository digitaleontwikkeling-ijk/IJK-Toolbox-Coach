"use client";
/** Eén advies bekijken als toetser (met besluitformulier) of als beheerder (alleen inzage). */
import { Aanvrager } from "./Aanvrager";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Adviescard } from "./Adviescard";
import { AlleAntwoorden } from "./AlleAntwoorden";
import { afwijkingen, kleurToelichting, korteTitel } from "@/domain/toelichting";
import { Keuze } from "./Keuze";
import { api, ApiFoutClient, isTerInformatie, toetserNaam, useContent, type AdviesDto, type ContentDto } from "./client";

export function AdviesInzage({ id, modus }: { id: string; modus: "toetsing" | "beheer" }) {
  const content = useContent();
  const [advies, setAdvies] = useState<AdviesDto | null>(null);
  const [fout, setFout] = useState<string | null>(null);

  const laad = useCallback(() => {
    const pad = modus === "toetsing" ? `/api/toetsing/${encodeURIComponent(id)}` : `/api/beheer/adviezen/${encodeURIComponent(id)}`;
    return api<{ advies: AdviesDto }>(pad)
      .then((r) => setAdvies(r.advies))
      .catch(() => setFout("Deze aanvraag is niet gevonden, of hoort niet bij jouw rol."));
  }, [id, modus]);

  useEffect(() => {
    void laad();
  }, [laad]);

  return (
    <>
      <p><Link href={modus === "toetsing" ? "/toetsing" : "/beheer"}>← Terug naar het overzicht</Link></p>
      <h1>{advies ? `Aanvraag ${advies.referentie}` : "Aanvraag"}</h1>
      {fout && <p className="foutmelding" role="alert">{fout}</p>}
      {!fout && (!content || !advies) && <p role="status">Bezig met laden…</p>}
      {content && advies && (
        <div className="wizard wizard--inzage">
          <div style={{ display: "grid", gap: "1rem" }}>
            <div className="paneel paneel--vlak">
              <h2>{content.teksten.adviescard.usecase_titel.replace("{titel}", korteTitel(advies.beschrijving))}</h2>
              <p><Aanvrager advies={advies} /></p>
              <p style={{ whiteSpace: "pre-wrap" }}>{advies.beschrijving}</p>
              {advies.verduidelijking.length > 0 && (
                <dl style={{ margin: 0 }}>
                  {advies.verduidelijking.map((v, i) => (
                    <div key={i}>
                      <dt style={{ fontWeight: 600 }}>{v.vraag}</dt>
                      <dd style={{ margin: "0 0 0.5rem" }}>{v.antwoord}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <p className="hulptekst" style={{ margin: 0 }}>
                Pseudoniem: {advies.pseudoniemId?.slice(0, 12)}… · Regelversie {advies.regelversie} · Toolsversie{" "}
                {advies.toolsversie}
                {advies.tooladvies.regelsversie ? ` · Adviesregels ${advies.tooladvies.regelsversie}` : ""}
              </p>
            </div>
            {modus === "toetsing" && <WaaromJij advies={advies} content={content} />}
            <Adviescard advies={advies} content={content} weergave="inzage" />
            <AlleAntwoorden advies={advies} content={content} />
          </div>
          {modus === "toetsing" && <Besluitpaneel advies={advies} content={content} onKlaar={laad} />}
        </div>
      )}
    </>
  );
}

/**
 * Voor de toetser: waarom deze aanvraag bij jouw rol hoort (de antwoorden en beoordelingen die bij je rol horen),
 * wat we van je vragen, en waar de medewerker koos voor minder risico dan de coach voorstelde.
 */
function WaaromJij({ advies, content }: { advies: AdviesDto; content: ContentDto }) {
  const t = content.teksten.toetsing;
  const rollen = advies.openRollen ?? [];
  const toelichting = kleurToelichting(content.regelset, advies);
  const lijst = afwijkingen(content.regelset, advies.antwoorden.checks, advies.coachVoorstellen);
  if (rollen.length === 0 && lijst.length === 0) return null;
  return (
    <section className="paneel paneel--vlak" aria-labelledby="waarom-jij">
      {rollen.length > 0 && (
        <>
          <h2 id="waarom-jij">{t.waarom_jij_titel}</h2>
          {rollen.map((rol) => {
            const zinnen = toelichting?.voorRol[rol] ?? [];
            return (
              <div key={rol}>
                <p style={{ marginBottom: 0 }}>{t.waarom_jij_intro.replace("{rol}", toetserNaam(content, rol))}</p>
                {zinnen.length ? <ul>{zinnen.map((z) => <li key={z}>{z}</li>)}</ul> : <p>{t.waarom_jij_geen}</p>}
              </div>
            );
          })}
          <p>{t.wat_vragen_we}</p>
        </>
      )}
      {lijst.length > 0 && (
        <>
          <h3 id={rollen.length ? undefined : "waarom-jij"}>{t.afwijking_titel}</h3>
          <ul>
            {lijst.map((a) => (
              <li key={a.sleutel}>{t.afwijking.replace("{vraag}", a.vraag).replace("{voorstel}", a.voorstel).replace("{gekozen}", a.gekozen)}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Besluitpaneel({ advies, content, onKlaar }: { advies: AdviesDto; content: ContentDto; onKlaar: () => void }) {
  const t = content.teksten;
  const open = advies.openRollen ?? [];
  const [rol, setRol] = useState(open[0]);
  const [besluit, setBesluit] = useState<string | undefined>();
  const [toelichting, setToelichting] = useState("");
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const [gelukt, setGelukt] = useState<string | null>(null);

  const toelichtingLabel =
    besluit === "goedgekeurd_met_voorwaarden" ? t.toetsing.toelichting_voorwaarden : besluit === "afgewezen" ? t.toetsing.toelichting_afwijzing : "Toelichting (optioneel)";
  const verplicht = besluit === "goedgekeurd_met_voorwaarden" || besluit === "afgewezen";

  async function verstuur(e: FormEvent) {
    e.preventDefault();
    setFout(null);
    if (!besluit) return setFout(t.toetsing.besluit_kies);
    if (verplicht && toelichting.trim().length < 5) return setFout(`${toelichtingLabel} Vul dit in.`);
    setBezig(true);
    try {
      const r = await api<{ status: AdviesDto["status"] }>(`/api/toetsing/${advies.id}/besluit`, {
        body: { besluit, toelichting, rol },
      });
      setGelukt(t.toetsing.besluit_gelukt.replace("{status}", t.statussen[r.status] ?? r.status));
      onKlaar();
    } catch (err) {
      setFout(err instanceof ApiFoutClient ? (err.details?.join(" ") || err.message) : t.toetsing.besluit_fout);
    } finally {
      setBezig(false);
    }
  }

  return (
    <aside className="paneel" aria-labelledby="besluit-titel">
      <h2 id="besluit-titel">{t.toetsing.besluit_titel}</h2>
      {gelukt && <p className="info" role="status">{gelukt}</p>}
      {isTerInformatie(content, advies.uitkomst) ? (
        <p>{t.toetsing.ter_informatie_uitleg}</p>
      ) : advies.eigenAanvraag ? (
        <p>Dit is je eigen aanvraag. Een andere toetser beoordeelt hem.</p>
      ) : open.length === 0 ? (
        !gelukt && <p>{t.toetsing.besluit_geen}</p>
      ) : (
        <form onSubmit={verstuur} noValidate>
          {open.length > 1 && (
            <Keuze naam="rol" legend={t.toetsing.besluit_rol} opties={open.map((r) => ({ id: r, label: toetserNaam(content, r) }))} waarde={rol} onKies={setRol} />
          )}
          <p className="hulptekst">{t.toetsing.besluit_als.replace("{rol}", toetserNaam(content, rol ?? ""))}</p>
          <Keuze
            naam="besluit"
            legend={t.toetsing.besluit_label}
            opties={(["goedgekeurd", "goedgekeurd_met_voorwaarden", "afgewezen"] as const).map((b) => ({ id: b, label: t.besluiten[b] }))}
            waarde={besluit}
            onKies={setBesluit}
          />
          <div className="veld">
            <label htmlFor="toelichting">{toelichtingLabel}{verplicht && <span aria-hidden="true"> *</span>}</label>
            <textarea id="toelichting" value={toelichting} maxLength={2000} required={verplicht} aria-required={verplicht} onChange={(e) => setToelichting(e.target.value)} />
          </div>
          {fout && <p className="foutmelding" role="alert">{fout}</p>}
          <button type="submit" className="knop" disabled={bezig}>{t.toetsing.besluit_knop}</button>
        </form>
      )}
    </aside>
  );
}
