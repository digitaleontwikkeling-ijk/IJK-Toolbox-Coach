"use client";
/**
 * De adviescard. Alle inhoud komt uit het vastgelegde advies (berekend met de
 * beslisregels) en de content. Kleur is nooit de enige drager van betekenis:
 * de naam van de uitkomst staat er altijd bij.
 */
import { forwardRef } from "react";
import { alsLijst } from "./Keuze";
import { HoeWerktHetLink } from "./HoeWerktHet";
import { adviesPad, hoeWerktHetHref, volledigPad } from "@/lib/paden";
import { aanvraagMailto, openMail } from "@/lib/aanvraagMail";
import { licentieNaam, standaardSjabloon } from "@/domain/mailsjablonen";
import { ANDERE_TOOL } from "@/domain/content-schema";
import { geldigeLink } from "@/domain/wizard";
import { Beoordelingen, BeoordelingenKort } from "./Beoordelingen";
import { kleurToelichting } from "@/domain/toelichting";
import { ToolIcoon } from "./ToolIcoon";
import { aanpakStappen, alleenMetBegeleiding, begeleidingNodig, ervaringUit, letOpPunten, ondersteuningVoor } from "@/domain/fase1";
import { datum, kleurVan, toetserNaam, toolWeergave, type AdviesDto, type ContentDto } from "./client";

interface Props {
  advies: AdviesDto;
  content: ContentDto;
  onActie?: () => void;
  actieBezig?: boolean;
  onVraag?: () => void;
  onOpnieuw?: () => void;
  /** Wizard afronden; alleen getoond als er geen vervolgactie meer openstaat. */
  onAfronden?: () => void;
  actieFout?: string | null;
  /** In het gesprek: de coach praat zelf (ik-vorm). */
  ikVorm?: boolean;
  /** "medewerker" (standaard) toont de vervolgactie; "inzage" is voor toetsers en beheerders. */
  weergave?: "medewerker" | "inzage";
}

export const Adviescard = forwardRef<HTMLHeadingElement, Props>(function Adviescard(
  { advies, content, onActie, actieBezig, onVraag, onOpnieuw, onAfronden, actieFout, weergave = "medewerker", ikVorm = false },
  kopRef,
) {
  const kleur = kleurVan(content, advies.uitkomst)!;
  const t = content.teksten;
  const r = content.regelset;
  const tool = toolWeergave(content, advies.tooladvies);
  const andere = advies.tooladvies.tool === ANDERE_TOOL ? advies.tooladvies.andereTool : undefined;
  const link = andere?.link?.trim() && geldigeLink(andere.link) ? andere.link.trim() : null;
  const actie = t.vervolgacties[kleur.vervolgactie];
  // Beheer van de gekozen tool: de accountaanvraag gaat per e-mail naar dit adres.
  const beheer = content.tools.tools.find((x) => x.id === advies.tooladvies.tool)?.beheer;
  const beheerTekst = beheer ? `${beheer.naam} (${beheer.email})` : t.beheer_onbekend;
  const isAccountaanvraag = kleur.vervolgactie === "accountaanvraag" || kleur.vervolgactie === "accountaanvraag_met_voorwaarden";
  // Bij een accountaanvraag opent de knop ook een e-mail aan de beheerder (Outlook), met onderwerp en tekst ingevuld.
  const sjabloon = content.mailsjablonen?.[advies.tooladvies.tool] ?? standaardSjabloon(t);
  const mailto =
    isAccountaanvraag && beheer && weergave === "medewerker" && typeof window !== "undefined"
      ? aanvraagMailto({
          licentie: licentieNaam(content.tools, advies.tooladvies.tool),
          aan: beheer.email,
          tool,
          naam: content.gebruiker.naam,
          referentie: advies.referentie,
          uitkomst: kleur.uitkomst,
          voorwaarden: advies.voorwaarden,
          link: `${window.location.origin}${volledigPad(adviesPad(advies.id))}`,
          onderwerp: sjabloon.onderwerp,
          tekst: sjabloon.tekst,
        })
      : null;
  const toetserNamen = advies.toetsers.map((id) => r.toetsers.find((x) => x.id === id)?.naam ?? id);
  // "Wat moet je extra regelen?" bij de gekozen antwoorden (bijvoorbeeld bij Afhankelijkheid). Hoort bij het advies,
  // niet bij de vraag.
  const extraRegelen = r.checks.flatMap((c) => {
    const gekozen = alsLijst(advies.antwoorden.checks[c.id]);
    return c.antwoorden
      .filter((a) => a.extra_regelen && gekozen.includes(a.id))
      .map((a) => ({ id: `${c.id}.${a.id}`, naam: a.kort ?? a.label, tekst: a.extra_regelen! }));
  });
  const vlaggenJa = r.rode_vlaggen.filter((v) => advies.rodeVlaggen[v.id] === true);
  const vlaggenOnzeker = r.rode_vlaggen.filter((v) => advies.rodeVlaggen[v.id] === "onzeker");
  // Rood zonder alternatief: Team DO neemt contact op. Mislukte de melding, dan kan het opnieuw.
  const contactNodig = kleur.contact_als_geen_alternatief && kleur.vervolgactie === "alleen_vastleggen" && advies.alternatieven.length === 0;
  const contactOpnieuw = contactNodig && advies.status === "advies_gegeven";
  // Vraagt de tool meer ervaring dan de medewerker heeft (meebouwen)? Dan eerst begeleiding, geen accountaanvraag.
  const eerstBegeleiding =
    isAccountaanvraag &&
    alleenMetBegeleiding(ondersteuningVoor(content.tools, advies.tooladvies.ervaring ?? ervaringUit(content.tools, advies.verduidelijking), advies.tooladvies.tool));
  const actieKanNog = advies.status === "advies_gegeven" && !eerstBegeleiding && (actie?.knop || contactOpnieuw);
  // Klaar = geen vervolgactie meer open: al uitgevoerd, of bij deze uitkomst hoort er geen.
  const klaar = !actieKanNog;
  // Medewerker: compact (less is more); details onder "Meer over dit advies". Toetsers en beheerders: alles open.
  const compact = weergave === "medewerker";
  const inzage = weergave === "inzage";
  // Toetsers en beheerders: "Waarom deze kleur?" in zinnen (uit de beslisregels; anders de korte motivatie).
  const toelichting = inzage ? kleurToelichting(r, advies) : null;
  // Wat, waarom, hoe (v0.2): ondersteuning uit de ervaring (nooit de kleur), stappen en risico's uit de content.
  const ervaring = advies.tooladvies.ervaring ?? ervaringUit(content.tools, advies.verduidelijking);
  const ondersteuning = kleur.vervolgactie === "alleen_vastleggen" ? null : ondersteuningVoor(content.tools, ervaring, advies.tooladvies.tool);
  const stappen = aanpakStappen(content.tools, {
    vervolgactie: kleur.vervolgactie,
    tool: advies.tooladvies.tool,
    voorwaarden: advies.voorwaarden,
    alternatieven: advies.alternatieven,
    ondersteuning,
    vlagStappen: vlaggenJa.flatMap((v) => v.aanpak),
  });
  const ta = t.aanpak;
  const letOp = letOpPunten(r, advies.antwoorden.checks);
  // Waarom deze uitkomst bij Impact: het voorbeeld bij het gekozen niveau, voor de deelvragen die de kleur bepalen.
  const impactCheck = r.checks.find((c) => c.id === "impact");
  const impactAntwoorden = advies.antwoorden.checks.impact;
  const impactUitleg =
    impactCheck && impactAntwoorden && typeof impactAntwoorden === "object" && !Array.isArray(impactAntwoorden) && kleur.id !== r.kleuren[0]?.id
      ? impactCheck.deelvragen.flatMap((d) => {
          const a = impactCheck.antwoorden.find((x) => x.id === (impactAntwoorden as Record<string, string>)[d.id]);
          const voorbeeld = a ? d.voorbeelden[a.id] : undefined;
          return a && a.kleur === kleur.id && voorbeeld
            ? [ta.impact_uitleg.replace("{niveau}", a.label).replace("{deelvraag}", d.naam).replace("{voorbeeld}", voorbeeld)]
            : [];
        })
      : [];
  const begeleiding =
    begeleidingNodig(ondersteuning) && weergave === "medewerker" && typeof window !== "undefined"
      ? `mailto:${content.tools.ervaring.team_do.email}?subject=${encodeURIComponent(
          ta.begeleiding_onderwerp.replace("{tool}", tool).replace("{referentie}", advies.referentie),
        )}&body=${encodeURIComponent(
          ta.begeleiding_tekst
            .replace("{tool}", tool)
            .replace("{ondersteuning}", ondersteuning!.naam.toLowerCase())
            .replace("{uitkomst}", kleur.uitkomst)
            .replace("{referentie}", advies.referentie)
            .replace("{link}", `${window.location.origin}${volledigPad(adviesPad(advies.id))}`),
        )}`
      : null;
  // Geen redenen opgeslagen (ouder advies)? Dan de vaste uitleg van de tool, niet de oude motivatie: die kon
  // instructies voor de coach bevatten.
  const uitlegTool = content.tools.tools.find((x) => x.id === advies.tooladvies.tool)?.uitleg.waarom;
  const redenen = advies.tooladvies.redenen?.length
    ? advies.tooladvies.redenen.slice(0, 2)
    : uitlegTool
      ? [uitlegTool]
      : advies.tooladvies.motivatie
        ? [advies.tooladvies.motivatie]
        : [];

  const antwoordenTabel = (
        <section>
          <h3>{weergave === "inzage" ? "Antwoorden" : "Je antwoorden"}</h3>
          <table className="antwoorden">
            <caption className="sr-only">Antwoorden per check en op de aanvullende vragen</caption>
            <tbody>
              {r.checks.map((c) => {
                const ruw = advies.antwoorden.checks[c.id];
                const badge = (id: string | undefined, voor?: string) => {
                  const a = c.antwoorden.find((x) => x.id === id);
                  if (!a) return <div key={voor ?? "leeg"}>{voor ? `${voor}: ` : ""}—</div>;
                  const ak = kleurVan(content, a.kleur)!;
                  return (
                    <div key={voor ?? a.id}>
                      {voor && <>{voor}: </>}
                      {a.label}{" "}
                      <span className="badge-kleur" style={{ background: ak.hex, color: ak.tekstkleur }}>{ak.id}</span>
                    </div>
                  );
                };
                const perDeel = ruw && typeof ruw === "object" && !Array.isArray(ruw) ? ruw : {};
                const ids = alsLijst(ruw);
                return (
                  <tr key={c.id}>
                    <th scope="row">{c.nummer}. {c.naam}</th>
                    <td>
                      {c.deelvragen.length > 0
                        ? c.deelvragen.map((d) => badge(perDeel[d.id], d.naam))
                        : ids.length === 0
                          ? "—"
                          : c.antwoorden.filter((x) => ids.includes(x.id)).map((a) => badge(a.id))}
                    </td>
                  </tr>
                );
              })}
              {r.extra_vragen
                .filter((e) => e.id in advies.antwoorden.extraVragen)
                .map((e) => (
                  <tr key={e.id}>
                    <th scope="row">{e.vraag}</th>
                    <td>
                      {advies.antwoorden.extraVragen[e.id] === "onzeker"
                        ? "Weet ik niet zeker"
                        : advies.antwoorden.extraVragen[e.id]
                          ? "Ja"
                          : "Nee"}
                    </td>
                  </tr>
                ))}
              {r.gegevens
                .filter((g) => advies.antwoorden.verdieping?.[g.id] !== undefined)
                .map((g) => (
                  <tr key={g.id}>
                    <th scope="row">{g.vraag}</th>
                    <td>{g.antwoorden.find((x) => x.id === advies.antwoorden.verdieping![g.id])?.label ?? "—"}</td>
                  </tr>
                ))}
              <tr>
                <th scope="row">{t.aanvullende_vragen.titel}</th>
                <td>
                  {/* Net als bij de checks: per antwoord de kleur die het oplevert (Ja = altijd rood). */}
                  {vlaggenJa.length || vlaggenOnzeker.length ? (
                    [
                      ...vlaggenJa.map((v) => ({ v, label: `Ja: ${v.kort}`, k: kleurVan(content, r.rode_vlag_kleur) })),
                      ...vlaggenOnzeker.map((v) => ({ v, label: `Weet ik niet zeker: ${v.kort}`, k: kleurVan(content, r.rode_vlag_onzeker.minimale_uitkomst) })),
                    ].map(({ v, label, k }) => (
                      <div key={v.id}>
                        {label}{" "}
                        {k && <span className="badge-kleur" style={{ background: k.hex, color: k.tekstkleur }}>{k.id}</span>}
                      </div>
                    ))
                  ) : (
                    t.aanvullende_vragen.geen
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
  );

  return (
    <article className="adviescard" aria-labelledby="advies-kop">
      <div className="adviescard__kop" style={{ background: kleur.hex, color: kleur.tekstkleur }}>
        <span className="adviescard__hex" aria-hidden="true" />
        <div>
          <div className="adviescard__kleur">{compact ? ta.kop : `Uitkomst: ${kleur.id}`}</div>
          {compact && <p className="adviescard__intro">{ta.intro}</p>}
          <h2 id="advies-kop" ref={kopRef} tabIndex={-1}>{kleur.uitkomst}</h2>
          {compact && (
            <>
              <p className="adviescard__tool">{ta.tool_label.replace("{tool}", tool)}</p>
              <p className="adviescard__betekenis">{ta.betekenis[kleur.vervolgactie]}</p>
            </>
          )}
        </div>
      </div>

      <div className="adviescard__inhoud">
        {compact && (
          <>
            <section>
              <h3>{ta.waarom_titel}</h3>
              {redenen.length > 0 && (
                <>
                  <h4><ToolIcoon content={content} tool={advies.tooladvies.tool} />{ta.waarom_tool.replace("{tool}", tool)}</h4>
                  <p>{uitlegTool ? `${uitlegTool} ${ta.waarom_aansluiting}` : redenen.join(" ")}</p>
                </>
              )}
              <h4>{ta.waarom_uitkomst_titel[kleur.vervolgactie]}</h4>
              <p>
                {vlaggenJa.length
                  ? ta.waarom_vlag.replace("{kort}", vlaggenJa.map((v) => v.kort).join("; ")).replace("{uitkomst}", kleur.uitkomst)
                  : kleur.id === r.kleuren[0]?.id
                    ? ta.daarom[kleur.vervolgactie]
                    : `${ta.aangegeven.replace("{redenen}", advies.motivatie)} ${(ta.daarom[kleur.vervolgactie] ?? "").replace("{tool}", tool)}`}
              </p>
              {/* Impact: wat het gekozen niveau betekent, bijvoorbeeld Groot bij Beschikbaarheid. */}
              {!vlaggenJa.length && impactUitleg.map((u) => <p key={u}>{u}</p>)}
              {(advies.tooladvies.aanvullend?.length ?? 0) > 0 && (
                <ul className="tool-aanvullend" aria-label={content.teksten.tooladvies.aanvullend_titel}>
                  {advies.tooladvies.aanvullend!.map((a) => (
                    <li key={a.tool}>
                      <ToolIcoon content={content} tool={a.tool} /> <strong>{content.tools.tools.find((x) => x.id === a.tool)?.naam ?? a.tool}</strong>
                      {` · ${content.tools.tools.find((x) => x.id === a.tool)?.rol ?? ""}`}
                    </li>
                  ))}
                </ul>
              )}
              {link && (
                <p className="hulptekst" style={{ margin: 0, overflowWrap: "anywhere" }}>
                  Link: <a href={link} rel="noopener noreferrer nofollow" target="_blank">{link}</a>
                </p>
              )}
            </section>

            <section>
              <h3>{ta.stappen_titel}</h3>
              {kleur.vervolgactie === "alleen_vastleggen" && advies.alternatieven.length > 0 && (
                <p><strong>{ta.zo_kan_het}</strong> {advies.alternatieven.join(" ")}</p>
              )}
              <ol className="aanpak">{stappen.map((st) => <li key={st.id} data-stap={st.id}>{st.tekst}</li>)}</ol>
              {ondersteuning && ondersteuning.id !== "geen" && (
                <p className="hulptekst" style={{ margin: 0 }}>
                  {ta.ondersteuning.replace("{naam}", ondersteuning.naam).replace("{tekst}", ondersteuning.tekst)}
                </p>
              )}
            </section>

            {letOp.length > 0 && (
              <section>
                <h3>{ta.let_op_titel}</h3>
                <ul className="let-op">
                  {letOp.map((l) => (
                    <li key={l.id}><strong>{l.risico}</strong><br />{l.maatregel}</li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {!compact && (
        <section>
          <h3>Tooladvies</h3>
          <p><ToolIcoon content={content} tool={advies.tooladvies.tool} /><strong>{tool}</strong>{!compact && advies.tooladvies.motivatie ? ` — ${advies.tooladvies.motivatie}` : ""}</p>
          {(advies.tooladvies.aanvullend?.length ?? 0) > 0 && (
            <ul className="tool-aanvullend" aria-label={content.teksten.tooladvies.aanvullend_titel}>
              {advies.tooladvies.aanvullend!.map((a) => (
                <li key={a.tool}>
                  <ToolIcoon content={content} tool={a.tool} /> <strong>{content.tools.tools.find((x) => x.id === a.tool)?.naam ?? a.tool}</strong>
                  {compact ? ` · ${content.tools.tools.find((x) => x.id === a.tool)?.rol ?? ""}` : `: ${a.rol}`}
                </li>
              ))}
            </ul>
          )}
          {link && (
            <p className="hulptekst" style={{ margin: 0, overflowWrap: "anywhere" }}>
              Link: <a href={link} rel="noopener noreferrer nofollow" target="_blank">{link}</a>
            </p>
          )}
        </section>
        )}

        {!compact && (
        <section>
          <h3>Waarom deze kleur?</h3>
          {toelichting ? (
            <>
              <p>{toelichting.intro}</p>
              {toelichting.zinnen.length > 0 && <ul>{toelichting.zinnen.map((z) => <li key={z}>{z}</li>)}</ul>}
            </>
          ) : (
            <p>{advies.motivatie}</p>
          )}
        </section>
        )}

        {!compact && advies.voorwaarden.length > 0 && (
          <section>
            <h3>Voorwaarden</h3>
            <ul>{advies.voorwaarden.map((v) => <li key={v}>{v}</li>)}</ul>
          </section>
        )}

        {!compact && extraRegelen.length > 0 && (
          <section>
            <h3>{inzage ? t.adviescard.extra_regelen_toetser : t.extra_regelen_titel}</h3>
            <ul>{extraRegelen.map((e) => <li key={e.id}>{e.naam}: {e.tekst}</li>)}</ul>
          </section>
        )}

        {!compact && advies.alternatieven.length > 0 && (
          <section>
            <h3>Zo kan het wel</h3>
            <ul>{advies.alternatieven.map((a) => <li key={a}>{a}</li>)}</ul>
          </section>
        )}

        {!compact && (
          <section className="beoordelingen">
            <h3>{t.adviescard.beoordelingen_toetser}</h3>
            <p className="hulptekst" style={{ marginTop: 0 }}>{t.adviescard.beoordelingen_toetser_intro}</p>
            <div className="beoordelingen__lijst">
              <Beoordelingen advies={advies} content={content} kopNiveau={4} voorToetser={inzage} />
            </div>
          </section>
        )}

        {toetserNamen.length > 0 && (
          <section>
            {compact ? (
              <>
                <h3>{kleur.vervolgactie === "toetsing" ? ta.toetsers_titel : ta.meekijkers_titel}</h3>
                <ul className="adviescard__toetsers">
                  {toetserNamen.map((n) => (
                    <li key={n}><strong>{n}</strong>{kleur.vervolgactie === "toetsing" && <><br />{ta.toetser_uitleg}</>}</li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <h3>{kleur.vervolgactie === "toetsing" ? "Wie toetst?" : "Wie kijkt mee?"}</h3>
                <ul>{toetserNamen.map((n) => <li key={n}>{n}</li>)}</ul>
              </>
            )}
          </section>
        )}

        {/* Toetsers en beheerders zien de antwoorden (met kleur en herkomst) in "Alle vragen en antwoorden". */}

        {advies.besluiten && advies.besluiten.length > 0 && (
          <section>
            <h3>Besluiten van de toetsers</h3>
            <ul>
              {advies.besluiten.map((b) => (
                <li key={b.toetserRol}>
                  <strong>{toetserNaam(content, b.toetserRol)}</strong>: {t.besluiten[b.besluit]} ({datum(b.datum)})
                  {b.toelichting && <><br />{b.toelichting}</>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {weergave === "inzage" ? (
          <section>
            <h3>Status</h3>
            <p>{t.statussen[advies.status]}</p>
          </section>
        ) : (
        <>
        {compact && (
          <section>
            <h3>{ta.geldig_titel}</h3>
            <p>{ta.geldig_intro}</p>
            <ul>{ta.geldig.map((g) => <li key={g}>{g}</li>)}</ul>
          </section>
        )}
        <section>
          <h3>{compact ? ta.wat_nu_titel : "Wat nu?"}</h3>
          {/* aria-live: na het indienen hoort een schermlezer meteen wat er is gebeurd. */}
          <div aria-live="polite">
            {advies.status === "advies_gegeven" ? (
              <>
                <p>{eerstBegeleiding ? ta.alleen_begeleiding : (ikVorm && t.gesprek.vervolgactie_uitleg[kleur.vervolgactie]) || actie?.uitleg}</p>
                {/* In het gesprek staat het chatveld onder de kaart. */}
                {ikVorm && <p>{ta.vragen_hint}</p>}
                {kleur.vervolgactie === "toetsing" && weergave === "medewerker" && actie?.knop && (
                  <p className="info" style={{ margin: "0 0 0.75rem" }}>
                    <strong>{ta.nog_niet_ingediend.replace("{knop}", actie.knop.replace("{tool}", tool))}</strong>
                  </p>
                )}
                {isAccountaanvraag && beheer && weergave === "medewerker" && (
                  <p className="hulptekst">{t.aanvraag_naar.replace("{beheer}", beheerTekst)}</p>
                )}
                {contactOpnieuw && <p className="foutmelding">{t.contact_opnieuw.melding}</p>}
              </>
            ) : (
              <>
                <p className="info" style={{ margin: "0 0 0.75rem" }}>
                  <strong>Status: {t.statussen[advies.status]}.</strong>{" "}
                  {t.na_actie[advies.status as keyof typeof t.na_actie]
                    .replace("{tool}", tool)
                    .replace("{toetsers}", toetserNamen.join(" en ") || "de toetsers")
                    .replace("{beheer}", beheerTekst)}
                </p>
                {mailto && advies.status === "account_aangevraagd" && (
                  <p style={{ margin: "0 0 0.75rem" }}>
                    <a href={mailto}>{t.aanvraag_mail.opnieuw.replace("{beheer}", beheer!.naam)}</a>
                  </p>
                )}
              </>
            )}
          </div>
          {actieFout && <p className="foutmelding" role="alert">{actieFout}</p>}
          <div className="knoppen">
            {actieKanNog && onActie && (
              <button
                type="button"
                className="knop"
                onClick={() => {
                  // Eerst de e-mail openen (direct bij de klik, anders blokkeert de browser het), dan registreren.
                  if (mailto && !contactOpnieuw) openMail(mailto);
                  onActie();
                }}
                disabled={actieBezig}
              >
                {contactOpnieuw ? t.contact_opnieuw.knop : actie!.knop.replace("{tool}", tool)}
              </button>
            )}
            {begeleiding && (
              <a className={eerstBegeleiding ? "knop" : "knop knop--secundair"} href={begeleiding}>{ta.begeleiding_knop}</a>
            )}
            {klaar && onAfronden && (
              <button type="button" className="knop" onClick={onAfronden}>{t.afronden.knop}</button>
            )}
            {onVraag && <button type="button" className="knop knop--secundair" onClick={onVraag}>Vraag stellen</button>}
            {onOpnieuw && (
              <button type="button" className="knop knop--secundair" onClick={onOpnieuw}>
                {advies.status === "advies_gegeven" ? "Opnieuw beginnen" : "Nieuw idee"}
              </button>
            )}
          </div>
        </section>
        </>
        )}

        {compact && (
          <details className="adviescard__meer">
            <summary>{ta.achtergrond}</summary>
            <div className="adviescard__meer-inhoud">
              <h3>{t.adviescard.beoordelingen_titel}</h3>
              <BeoordelingenKort advies={advies} content={content} />
              {!ikVorm && (
                <p className="hulptekst">
                  {t.hoe_werkt_het.kleur_hint} <HoeWerktHetLink tekst={t.hoe_werkt_het.link} href={hoeWerktHetHref()} />
                </p>
              )}
              {extraRegelen.length > letOp.length && (
                <>
                  <h3>{t.extra_regelen_titel}</h3>
                  <ul>{extraRegelen.map((e) => <li key={e.id}>{e.naam}: {e.tekst}</li>)}</ul>
                </>
              )}
              <Beoordelingen advies={advies} content={content} />
              {antwoordenTabel}
              <p className="disclaimer">{t.disclaimer}</p>
            </div>
          </details>
        )}
      </div>

      <footer className="adviescard__voet">
        Referentienummer <strong>{advies.referentie}</strong>. Dit advies staat in het adviesregister (regelversie{" "}
        {advies.regelversie}).
      </footer>
    </article>
  );
});
