"use client";
/**
 * "Achtergrond bij jouw advies" op de adviescard van de medewerker: hoe het advies tot stand kwam. 1. Privacy en AI
 * (uitkomst, uitleg en wat is meegenomen, in zinnen), 2. Techniek en beheer, 3. Jouw antwoorden (checks, aanvullende
 * vragen, laatste controle) en 4. Belangrijk om te weten. Alle teksten uit content/teksten.yaml (achtergrond); alle
 * gegevens uit het vastgelegde advies. Kleur is nooit de enige drager: de naam van de kleur staat in het label.
 */
import type { Feit } from "@/domain/verdieping";
import { alsLijst } from "./Keuze";
import { kleurVan, type AdviesDto, type ContentDto } from "./client";

const JA_NEE: Record<string, string> = { ja: "Ja", nee: "Nee", weet_niet: "Weet ik niet zeker", onzeker: "Weet ik niet zeker" };
const ZELFDE: Record<string, string> = { weet_niet: "onzeker", onzeker: "weet_niet" };
const kleinBegin = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function Achtergrond({ advies, content }: { advies: AdviesDto; content: ContentDto }) {
  const t = content.teksten.achtergrond;
  const r = content.regelset;
  const { dpia, aiRisico } = advies;
  const feiten = new Map((advies.feiten ?? []).map((f: Feit) => [f.id, f]));

  const naam = (id: string) =>
    t.namen[id] ?? r.gegevens.find((g) => g.id === id)?.naam ?? r.dpia.indicatoren.find((i) => i.id === id)?.naam ?? id;
  /** Kort antwoord, zonder de uitleg na de dubbele punt ("Goed: ik kan…" → "Goed"). */
  const kortAntwoord = (id: string, waarde: string) => {
    const label = r.gegevens.find((g) => g.id === id)?.antwoorden.find((a) => a.id === waarde)?.label ?? JA_NEE[waarde] ?? waarde;
    return label.split(":")[0]!.trim();
  };
  const zin = (id: string): string | null => {
    const f = feiten.get(id);
    if (!f) return null;
    const z = t.zinnen[id];
    return z?.[f.waarde] ?? (ZELFDE[f.waarde] ? z?.[ZELFDE[f.waarde]!] : undefined) ?? `${naam(id)}: ${kortAntwoord(id, f.waarde)}.`;
  };
  const zinnen = (ids: string[]) => ids.map(zin).filter((x): x is string => !!x);

  // Techniek en beheer: bij de gekozen antwoorden van Systemen, Gebruikers en Gebruik en beheer.
  const techniek = Object.keys(content.teksten.techniek.punten).filter((sleutel) => {
    const [check, antwoord] = sleutel.split(".");
    return alsLijst(advies.antwoorden.checks[check!]).includes(antwoord!);
  });

  const badge = (kleurId: string) => {
    const k = kleurVan(content, kleurId);
    return k ? <span className="badge-kleur" style={{ background: k.hex, color: k.tekstkleur }}>{k.id}</span> : null;
  };
  const vlaggen = r.rode_vlaggen
    .filter((v) => advies.rodeVlaggen[v.id] === true || advies.rodeVlaggen[v.id] === "onzeker")
    .map((v) => ({ v, onzeker: advies.rodeVlaggen[v.id] === "onzeker" }));
  const vragenLijst = (ids: string[]) =>
    ids.flatMap((id) => {
      const f = feiten.get(id);
      return f ? [<li key={id}>{naam(id)}: {kortAntwoord(id, f.waarde)}</li>] : [];
    });
  const privacyVragen = vragenLijst(t.privacy_vragen);
  const aiVragen = vragenLijst(t.ai_vragen);
  const beheerVragen = vragenLijst(t.beheer_vragen);

  return (
    <div className="achtergrond">
      <p>{t.intro}</p>

      {dpia && aiRisico && (
        <section aria-labelledby="achtergrond-privacy-ai">
          <h3 id="achtergrond-privacy-ai">{t.privacy_ai_titel}</h3>
          <h4>{t.privacy_kop.replace("{klasse}", dpia.actief ? t.privacy_klasse[dpia.klasse ?? ""] ?? kleinBegin(dpia.klasseNaam ?? "") : t.privacy_niet_actief)}</h4>
          {dpia.actief ? (
            <>
              <p>{t.privacy_uitleg[dpia.klasse ?? ""]}</p>
              {zinnen(t.privacy_feiten).length > 0 && (
                <>
                  <p className="achtergrond__sub">{t.meegenomen}</p>
                  <ul>{zinnen(t.privacy_feiten).map((z) => <li key={z}>{z}</li>)}</ul>
                </>
              )}
            </>
          ) : (
            <p>{t.privacy_niet_nodig}</p>
          )}

          <h4>{t.ai_kop.replace("{klasse}", aiRisico.actief ? t.ai_klasse[aiRisico.klasse ?? ""] ?? kleinBegin(aiRisico.klasseNaam ?? "") : t.ai_niet_actief)}</h4>
          {aiRisico.actief ? (
            <>
              <p>{t.ai_uitleg[aiRisico.klasse ?? ""]}</p>
              {zinnen(t.ai_feiten).length > 0 && (
                <>
                  <p className="achtergrond__sub">{t.meegenomen}</p>
                  <ul>{zinnen(t.ai_feiten).map((z) => <li key={z}>{z}</li>)}</ul>
                </>
              )}
              {aiRisico.redenen.some((x) => x.voorwaarde) && (
                <>
                  <p className="achtergrond__sub">{t.regelen_ai}</p>
                  <ul>{[...new Set(aiRisico.redenen.flatMap((x) => (x.voorwaarde ? [x.voorwaarde] : [])))].map((v) => <li key={v}>{v}</li>)}</ul>
                </>
              )}
            </>
          ) : (
            <p>{t.ai_niet_nodig}</p>
          )}
        </section>
      )}

      <section aria-labelledby="achtergrond-techniek">
        <h3 id="achtergrond-techniek">{t.techniek_titel}</h3>
        <h4>{t.techniek_sub}</h4>
        {techniek.length === 0 ? (
          <p>{t.techniek_geen}</p>
        ) : (
          techniek.map((sleutel) => {
            const item = t.techniek[sleutel];
            return (
              <div key={sleutel} className="achtergrond__punt">
                <p className="achtergrond__sub">{item?.titel ?? content.teksten.techniek.punten[sleutel]}</p>
                {item && <p>{item.tekst}</p>}
              </div>
            );
          })
        )}
      </section>

      <section aria-labelledby="achtergrond-antwoorden">
        <h3 id="achtergrond-antwoorden">{t.antwoorden_titel}</h3>
        <p>{t.antwoorden_intro}</p>
        <h4>{t.checks_titel}</h4>
        <ol className="achtergrond__checks">
          {r.checks.map((c) => {
            const ruw = advies.antwoorden.checks[c.id];
            const perDeel = ruw && typeof ruw === "object" && !Array.isArray(ruw) ? (ruw as Record<string, string>) : {};
            const regels =
              c.deelvragen.length > 0
                ? c.deelvragen.flatMap((d) => {
                    const a = c.antwoorden.find((x) => x.id === perDeel[d.id]);
                    return a ? [{ k: d.id, tekst: `${d.naam}: ${kleinBegin(a.label)}`, kleur: a.kleur }] : [];
                  })
                : c.antwoorden.filter((a) => alsLijst(ruw).includes(a.id)).map((a) => ({ k: a.id, tekst: a.label, kleur: a.kleur }));
            return (
              <li key={c.id}>
                <span className="achtergrond__check">{c.naam}</span>
                <ul>{regels.length ? regels.map((x) => <li key={x.k}>{x.tekst} {badge(x.kleur)}</li>) : <li>—</li>}</ul>
              </li>
            );
          })}
        </ol>

        {(privacyVragen.length > 0 || aiVragen.length > 0 || beheerVragen.length > 0) && (
          <>
            <h4>{t.aanvullend_titel}</h4>
            {privacyVragen.length > 0 && (
              <>
                <p className="achtergrond__sub">{t.privacy_groep}</p>
                <ul>{privacyVragen}</ul>
              </>
            )}
            {aiVragen.length > 0 && (
              <>
                <p className="achtergrond__sub">{t.ai_groep}</p>
                <ul>{aiVragen}</ul>
              </>
            )}
            {beheerVragen.length > 0 && (
              <>
                <p className="achtergrond__sub">{t.beheer_groep}</p>
                <ul>{beheerVragen}</ul>
              </>
            )}
          </>
        )}

        <h4>{t.laatste_titel}</h4>
        {vlaggen.length === 0 ? (
          <>
            <p><span aria-hidden="true">✓ </span>{t.laatste_geen}</p>
            <p>{t.laatste_geen_uitleg}</p>
          </>
        ) : (
          <ul>
            {vlaggen.map(({ v, onzeker }) => (
              <li key={v.id}>
                {v.titel ?? v.kort}: {onzeker ? JA_NEE.onzeker : JA_NEE.ja} {badge(onzeker ? r.rode_vlag_onzeker.minimale_uitkomst : r.rode_vlag_kleur)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="achtergrond-weten">
        <h3 id="achtergrond-weten">{t.weten_titel}</h3>
        {t.weten.map((w) => <p key={w}>{w}</p>)}
      </section>
    </div>
  );
}
