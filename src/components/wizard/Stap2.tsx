"use client";
import { useState } from "react";
import { ANDERE_TOOL } from "@/domain/content-schema";
import { geldigeLink } from "@/domain/wizard";
import { Keuze } from "../Keuze";
import { Spelregels } from "../Spelregels";
import { ToolIcoon } from "../ToolIcoon";
import { toolNaam } from "../client";
import type { StapProps } from "./types";
import { ervaringUit, ondersteuningVoor } from "@/domain/fase1";
import type { ContentDto } from "../client";
import type { WizardData } from "@/domain/wizard";

interface Props extends StapProps {
  coachNietBeschikbaar: boolean;
  onAnderAdvies: () => void;
  /** In het gesprek: de coach praat zelf (ik-vorm). */
  ikVorm?: boolean;
}

export function Stap2({ content, data, wijzig, coachBezig, coachNietBeschikbaar, onAnderAdvies, ikVorm = false }: Props) {
  const g = content.teksten.gesprek;
  const [zelfKiezen, setZelfKiezen] = useState(false);
  const advies = data.tooladvies;
  const buiten = advies?.tool === ANDERE_TOOL;
  const kiesHandmatig = zelfKiezen || coachNietBeschikbaar || !advies || buiten;
  const t = content.teksten.andere_tool;
  const andere = advies?.andereTool ?? { naam: "", link: "" };
  const linkFout = buiten && !geldigeLink(andere.link);
  const ta = content.teksten.tooladvies;
  // Keuzehulp: de algemene adviesregels die nu gelden (beheerbaar).
  const keuzehulp = (content.adviesregelsActief ?? []).filter((r) => r.actief && r.tool === "algemeen" && (r.soort === "algemeen" || r.soort === "voorwaarde"));

  if (coachBezig === "tooladvies") {
    return <p role="status">{ikVorm ? g.zoekt_tool : "De coach zoekt een passende tool…"}</p>;
  }

  const zetAndere = (veld: "naam" | "link", waarde: string) =>
    wijzig((d) => ({
      ...d,
      tooladvies: {
        tool: ANDERE_TOOL,
        behoefte: undefined,
        motivatie: "",
        bron: "medewerker",
        geaccepteerd: false,
        andereTool: { ...(d.tooladvies?.andereTool ?? { naam: "", link: "" }), [veld]: waarde },
      },
    }));

  return (
    <>
      {coachNietBeschikbaar && !advies && (
        <p className="info" role="status">{ikVorm ? g.niet_beschikbaar : content.teksten.coach_niet_beschikbaar}</p>
      )}

      {advies && !buiten && (
        <ToolKaart content={content} advies={advies} ervaring={ervaringUit(content.tools, data.verduidelijking)} />
      )}

      {advies && !kiesHandmatig && (
        <div className="knoppen">
          {/* In het gesprek geen knop: wie een andere tool wil, kiest zelf of vraagt het in de chat. */}
          {!ikVorm && (
            <button type="button" className="knop knop--secundair" onClick={onAnderAdvies}>
              Vraag de coach om een andere tool
            </button>
          )}
          <button type="button" className="knop knop--tekst" onClick={() => setZelfKiezen(true)}>
            Zelf een tool kiezen
          </button>
        </div>
      )}

      {kiesHandmatig && (
        <div style={{ marginTop: "1rem" }}>
          <Keuze
            naam="tool"
            legend="Kies een tool"
            opties={[
              ...content.tools.tools.map((x) => ({ id: x.id, label: x.naam, icoon: <ToolIcoon content={content} tool={x.id} /> })),
              { id: ANDERE_TOOL, label: t.optie },
            ]}
            waarde={advies?.tool}
            onKies={(tool) =>
              wijzig((d) => ({
                ...d,
                tooladvies:
                  tool === ANDERE_TOOL
                    ? {
                        tool,
                        behoefte: undefined,
                        motivatie: "",
                        bron: "medewerker",
                        geaccepteerd: false,
                        andereTool: d.tooladvies?.andereTool ?? { naam: "", link: "" },
                      }
                    : { tool, behoefte: undefined, motivatie: "", bron: "medewerker", geaccepteerd: false },
              }))
            }
            extra={
              buiten && (
                <div className="andere-tool">
                  <p className="info">{t.uitleg}</p>
                  <div className="veld">
                    <label htmlFor="andere-tool-naam">{t.naam_label}</label>
                    <input
                      id="andere-tool-naam"
                      type="text"
                      maxLength={100}
                      autoComplete="off"
                      aria-required="true"
                      value={andere.naam}
                      onChange={(e) => zetAndere("naam", e.target.value)}
                    />
                  </div>
                  <div className="veld">
                    <label htmlFor="andere-tool-link">{t.link_label}</label>
                    <input
                      id="andere-tool-link"
                      type="url"
                      maxLength={500}
                      autoComplete="off"
                      inputMode="url"
                      aria-describedby={linkFout ? "andere-tool-link-hulp andere-tool-link-fout" : "andere-tool-link-hulp"}
                      aria-invalid={linkFout || undefined}
                      value={andere.link}
                      onChange={(e) => zetAndere("link", e.target.value)}
                    />
                    <p id="andere-tool-link-hulp" className="hulptekst">{t.link_hulp}</p>
                    {linkFout && (
                      <p id="andere-tool-link-fout" className="veldfout">{t.link_fout}</p>
                    )}
                  </div>
                </div>
              )
            }
          />
          <details>
            <summary>Welke tool past bij welke behoefte?</summary>
            <ul>
              {content.tools.behoeften.map((b) => (
                <li key={b.id}>
                  {b.omschrijving}: {b.tools.map((x) => toolNaam(content, x)).join(" of ")}
                </li>
              ))}
            </ul>
            <ul>
              {content.tools.tools.map((x) => (
                <li key={x.id}>{`${x.naam}: ${x.rol}`}</li>
              ))}
            </ul>
            {keuzehulp.length > 0 && (
              <>
                <h4>{ta.keuzehulp_titel}</h4>
                <ul className="keuzehulp">
                  {keuzehulp.map((r) => <li key={r.id}><strong>{r.titel}.</strong> <span className="witruimte">{r.tekst}</span></li>)}
                </ul>
              </>
            )}
          </details>
        </div>
      )}
    </>
  );
}

/**
 * De toolkaart: voor elke tool dezelfde opbouw; de inhoud komt uit de content (tools.yaml, spelregels) en het
 * tooladvies van de coach. 1. naam, logo en korte omschrijving; 2. Waarom deze tool?; 3. Wanneer is deze tool minder
 * geschikt?; 4. toetsing van het gebruik; 5. beheer en licenties; 6. Spelregels voor <tool>.
 */
export function ToolKaart({ content, advies, ervaring }: {
  content: ContentDto;
  advies: NonNullable<WizardData["tooladvies"]>;
  ervaring: string | null;
}) {
  const ta = content.teksten.tooladvies;
  const f1 = content.teksten.fase1;
  const tool = content.tools.tools.find((x) => x.id === advies.tool);
  const naam = toolNaam(content, advies.tool);
  const rolLabel = (id: string) => content.tools.tools.find((x) => x.id === id)?.rol ?? "";
  const redenen = advies.redenen?.length ? advies.redenen : advies.motivatie ? [advies.motivatie] : tool ? [tool.uitleg.waarom] : [];
  const minderGeschikt = advies.niet_geschikt_voor || tool?.uitleg.niet_geschikt_voor;
  const begeleiding = ondersteuningVoor(content.tools, ervaring, advies.tool)?.opmerking;
  const b = tool?.beheer;
  return (
    <div className="tool-kaart">
      {/* 1. Naam, logo en korte omschrijving */}
      <h3 className="tool-naam"><ToolIcoon content={content} tool={advies.tool} groot />{naam}</h3>
      <p className="tool-omschrijving">{tool?.uitleg.kort ?? tool?.rol}</p>
      {(advies.aanvullend?.length ?? 0) > 0 && (
        <div className="tool-aanvullend">
          <h4>{ta.aanvullend_titel}</h4>
          <ul>
            {advies.aanvullend!.map((a) => (
              <li key={a.tool}>
                <ToolIcoon content={content} tool={a.tool} /> <strong>{toolNaam(content, a.tool)}</strong> · {rolLabel(a.tool)}
                <br />
                {a.rol}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 2. Waarom deze tool? */}
      {redenen.length > 0 && (
        <section className="tool-sectie" aria-labelledby="tool-waarom">
          <h4 id="tool-waarom">{f1.waarom_titel}</h4>
          <ul>{redenen.map((r) => <li key={r}>{r}</li>)}</ul>
          {(advies.alternatieven?.length ?? 0) > 0 && (
            <details className="tool-alternatieven">
              <summary>{ta.alternatieven_titel}</summary>
              <ul>
                {advies.alternatieven!.map((a) => (
                  <li key={a.tool}><strong>{toolNaam(content, a.tool)}</strong>: {a.waarom_niet}</li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      {/* 3. Wanneer is deze tool minder geschikt? */}
      {minderGeschikt && (
        <section className="tool-sectie" aria-labelledby="tool-minder">
          <h4 id="tool-minder">{f1.niet_geschikt}</h4>
          <p>{minderGeschikt}</p>
        </section>
      )}

      {/* 4. Toetsing van het gebruik: een tooladvies is nog geen toestemming. */}
      {begeleiding && (
        <p className="tool-begeleiding"><strong>{f1.begeleiding_titel}:</strong> {begeleiding}</p>
      )}
      <p className="info tool-toetsing">{ta.geen_goedkeuring}</p>

      {/* 5. Beheer en licenties (ondergeschikt) */}
      <p className="hulptekst tool-beheer">
        {b
          ? `${content.teksten.beheer_tool.replace("{naam}", b.naam).replace("{email}", b.email)}${b.licentie ? ` ${b.licentie}` : ""}`
          : ta.beheer_onbekend}
      </p>

      {/* 6. Spelregels voor <tool> */}
      <section className="tool-spelregels" aria-labelledby="tool-spelregels">
        <h4 id="tool-spelregels">{ta.spelregels_titel.replace("{tool}", naam)}</h4>
        <p>{ta.spelregels_intro}</p>
        <Spelregels content={content} tool={advies.tool} kopNiveau={5} />
      </section>
    </div>
  );
}
