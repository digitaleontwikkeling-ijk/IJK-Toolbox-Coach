/**
 * Versie 0.2 (na de eerste test): eerst genoeg weten, dan pas tooladvies; ervaring en ondersteuning (nooit de kleur);
 * de adviescard als wat, waarom, hoe; en korte coachberichten. Tests 13 tot en met 17 uit de opdracht.
 */
import { describe, expect, it } from "vitest";
import { MockCoachClient } from "@/coach/MockCoachClient";
import { oefenToolkeuze } from "@/coach/oefenToolkeuze";
import { controleerBericht, zonderOpvulling } from "@/coach/schrijfregels";
import { samenvoegen } from "@/domain/adviesregels";
import { afwijkingen, kleurToelichting } from "@/domain/toelichting";
import {
  aanpakStappen,
  alleenMetBegeleiding,
  teVaag,
  begeleidingNodig,
  checksUitFase1,
  ervaringUit,
  genoegVoorTooladvies,
  letOpPunten,
  MAX_STAPPEN,
  MIN_STAPPEN,
  ondersteuningVoor,
  punten,
  vragenVoorPunten,
  type VerduidelijkingItem,
} from "@/domain/fase1";
import { beslisInvoerUit } from "@/domain/invoer";
import { legeWizard } from "@/domain/wizard";
import { content } from "../helpers";

const tools = content.tools;
const niveau = (id: string) => tools.ervaring.niveaus.find((n) => n.id === id)!.label;
/** Beantwoordt alle vragen voor de punten met de eerste optie (ervaring: het gegeven niveau). */
function beantwoord(beschrijving: string, ervaring = "basis"): VerduidelijkingItem[] {
  return vragenVoorPunten(tools, beschrijving).map((v) => {
    const antwoord = v.punt === "ervaring" ? niveau(ervaring) : v.opties[0]!;
    return { vraag: v.vraag, antwoord, gekozen: [antwoord], punt: v.punt };
  });
}
const regels = samenvoegen(content.adviesregels.regels, {}, tools.tools).regels;

describe("13. geen tooladvies na twee korte antwoorden", () => {
  it("'Ik wil een dashboard' en 'voor mijn team' is niet genoeg", () => {
    const beschrijving = "Ik wil een dashboard";
    const eerste = { vraag: "Wie gebruikt het?", antwoord: "voor mijn team" };
    expect(genoegVoorTooladvies(tools, beschrijving, [])).toBe(false);
    expect(genoegVoorTooladvies(tools, beschrijving, [eerste])).toBe(false);
    const open = punten(tools, beschrijving, [eerste]).filter((p) => !p.bekend).map((p) => p.id);
    expect(open).toEqual(expect.arrayContaining(["omgeving", "gebruik", "ervaring"]));
  });

  it("pas als alle punten bekend zijn, mag het tooladvies", () => {
    const beschrijving = "Ik wil een dashboard";
    expect(genoegVoorTooladvies(tools, beschrijving, beantwoord(beschrijving))).toBe(true);
  });

  it("wat de beschrijving al zegt, wordt niet gevraagd (REUSE → ASK); ervaring altijd", () => {
    const beschrijving = "Ik wil elke week voor mijn team een overzicht uit AFAS van openstaande facturen, zodat we weten wat er openstaat.";
    const gevraagd = vragenVoorPunten(tools, beschrijving).map((v) => v.punt);
    expect(gevraagd).toEqual(["ervaring"]);
    expect(punten(tools, beschrijving, []).filter((p) => p.bekend).map((p) => p.bron)).toEqual(["beschrijving", "beschrijving", "beschrijving", "beschrijving"]);
  });

  it("de ervaringsvraag heeft de vier niveaus als antwoorden", () => {
    const v = vragenVoorPunten(tools, "x").find((x) => x.punt === "ervaring")!;
    expect(v.opties).toEqual(tools.ervaring.niveaus.map((n) => n.label));
    expect(tools.ervaring.niveaus.map((n) => n.id)).toEqual(["starter", "basis", "gevorderd", "expert"]);
  });

  it("de oefencoach vraagt niet nog een keer wie het gebruikt", async () => {
    const r = await new MockCoachClient(content).verduidelijk({ beschrijving: "Een overzicht maken" });
    expect(r.vragen.map((v) => v.vraag)).not.toContain("Wie gaat de oplossing gebruiken?");
  });
});

describe("14. dashboard met Starter: Claude Code alleen met begeleiding", () => {
  const beschrijving = "Ik wil een dashboard bouwen voor mijn afdeling, met testdata.";
  const verduidelijking = beantwoord(beschrijving, "starter");

  it("het tooladvies geeft redenen die naar de antwoorden verwijzen, en waar de tool niet voor is", () => {
    const tekst = [beschrijving, ...verduidelijking.filter((v) => v.punt !== "ervaring").map((v) => v.antwoord)].join(" ");
    const a = oefenToolkeuze(tekst, regels, tools, [], verduidelijking)!;
    expect(a.tool).toBe("claude_code");
    expect(a.redenen.length).toBeGreaterThanOrEqual(2);
    expect(a.redenen.length).toBeLessThanOrEqual(3);
    expect(a.redenen[0]).toContain("dashboard");
  });

  it("starter + Claude Code → meebouwen, met uitleg; de begeleidingsknop verschijnt", () => {
    expect(ervaringUit(tools, verduidelijking)).toBe("starter");
    const o = ondersteuningVoor(tools, "starter", "claude_code")!;
    expect(o.id).toBe("meebouwen");
    expect(o.opmerking).toContain("begeleiding");
    expect(begeleidingNodig(o)).toBe(true);
  });

  it("de stap 'begeleiding aanvragen' staat in Zo pak je het aan", () => {
    const stappen = aanpakStappen(tools, {
      vervolgactie: "accountaanvraag",
      tool: "claude_code",
      voorwaarden: [],
      alternatieven: [],
      ondersteuning: ondersteuningVoor(tools, "starter", "claude_code"),
    });
    expect(stappen.map((s) => s.id)).toContain("ondersteuning_meebouwen");
  });

  it("gevorderd + Claude Code: geen extra begeleiding, wel een check-in; expert: niets", () => {
    expect(ondersteuningVoor(tools, "gevorderd", "claude_code")).toMatchObject({ id: "check_in" });
    expect(ondersteuningVoor(tools, "gevorderd", "claude_code")!.opmerking).toBeUndefined();
    expect(ondersteuningVoor(tools, "expert", "claude_code")).toMatchObject({ id: "geen" });
    expect(begeleidingNodig(ondersteuningVoor(tools, "expert", "claude_code"))).toBe(false);
    expect(ondersteuningVoor(tools, null, "claude_code")).toBeNull();
  });
});

describe("15. ervaring verandert de kleur nooit", () => {
  it("Starter en Expert geven dezelfde invoer voor de beslisregels", () => {
    const basis = { ...legeWizard(), beschrijving: "Ik wil een dashboard bouwen", checks: { data: "openbaar" } };
    const starter = { ...basis, verduidelijking: beantwoord(basis.beschrijving, "starter").map((v) => ({ ...v, opties: [], gekozen: v.gekozen ?? [], eigen: "" })) };
    const expert = { ...basis, verduidelijking: beantwoord(basis.beschrijving, "expert").map((v) => ({ ...v, opties: [], gekozen: v.gekozen ?? [], eigen: "" })) };
    expect(beslisInvoerUit(starter, content)).toEqual(beslisInvoerUit(expert, content));
  });
});

describe("16. Zo pak je het aan: 3 tot 5 concrete stappen, uit de content", () => {
  const vervolgacties = [...new Set(content.regelset.kleuren.map((k) => k.vervolgactie))];
  const toolIds = [...tools.tools.map((t) => t.id), "andere_tool"];
  for (const vervolgactie of vervolgacties) {
    it(vervolgactie, () => {
      for (const tool of toolIds) {
        for (const ervaring of [null, "starter", "basis", "gevorderd", "expert"]) {
          for (const voorwaarden of [[], ["Voorwaarde een."], ["A.", "B.", "C.", "D."]]) {
            for (const alternatieven of [[], ["Zo kan het wel."]]) {
              const stappen = aanpakStappen(tools, { vervolgactie, tool, voorwaarden, alternatieven, ondersteuning: ondersteuningVoor(tools, ervaring, tool) });
              expect(stappen.length, `${vervolgactie} ${tool}`).toBeGreaterThanOrEqual(MIN_STAPPEN);
              expect(stappen.length).toBeLessThanOrEqual(MAX_STAPPEN);
              expect(new Set(stappen.map((s) => s.id)).size).toBe(stappen.length);
            }
          }
        }
      }
    });
  }

  it("met voorwaarden worden de voorwaarden zelf stappen", () => {
    const stappen = aanpakStappen(tools, { vervolgactie: "accountaanvraag_met_voorwaarden", tool: "hubbi", voorwaarden: ["Wijs een eigenaar aan."], alternatieven: [], ondersteuning: null });
    expect(stappen.map((s) => s.tekst)).toContain("Wijs een eigenaar aan.");
  });

  it("rood door een aanvullende vraag: de stappen bij die vraag, en als laatste opnieuw de wizard doorlopen", () => {
    const vlag = content.regelset.rode_vlaggen.find((v) => v.id === "proces_zonder_eigenaar")!;
    const stappen = aanpakStappen(tools, {
      vervolgactie: "alleen_vastleggen",
      tool: "claude_code",
      voorwaarden: [],
      alternatieven: [vlag.alternatief!],
      ondersteuning: null,
      vlagStappen: vlag.aanpak,
    });
    expect(stappen.map((s) => s.id)).toEqual([...vlag.aanpak.map((a) => a.id), "rood_opnieuw"]);
    // Niet alleen "wijs een eigenaar aan": wie, wat en hoe.
    expect(stappen[0]!.tekst).toContain("leidinggevende");
  });

  it("elke aanvullende vraag met een alternatief heeft concrete stappen", () => {
    for (const v of content.regelset.rode_vlaggen) if (v.alternatief) expect(v.aanpak.length, v.id).toBeGreaterThanOrEqual(2);
  });

  it("rood zonder alternatief: Team DO neemt contact op", () => {
    const stappen = aanpakStappen(tools, { vervolgactie: "alleen_vastleggen", tool: "hubbi", voorwaarden: [], alternatieven: [], ondersteuning: null });
    expect(stappen[0]!.id).toBe("rood_contact");
  });

  it("elke tool in de toolbox heeft eigen stappen", () => {
    for (const t of tools.tools) expect(tools.aanpak.per_tool[t.id], t.id).toBeDefined();
  });

  it("Let op: maximaal drie risico's, elk met een maatregel", () => {
    const checks = Object.fromEntries(content.regelset.checks.map((c) => [c.id, c.antwoorden.map((a) => a.id)]));
    const l = letOpPunten(content.regelset, checks);
    expect(l.length).toBeLessThanOrEqual(3);
    for (const p of l) expect(p.maatregel.length).toBeGreaterThan(0);
    expect(letOpPunten(content.regelset, {})).toEqual([]);
  });
});

describe("17. korte coachberichten, zonder opvulling", () => {
  const r = content.teksten.schrijfregels;
  const g = content.teksten.gesprek;

  it("de vaste berichten van de coach in het gesprek", () => {
    const berichten = [...g.fase1_intro, g.intro, g.intro_zonder_coach, g.klaar, g.advies_intro, ...Object.values(g.vervolgactie_uitleg)];
    for (const b of berichten) expect(controleerBericht(b, r), b).toEqual([]);
  });

  it("de vragen vóór het tooladvies en die van de oefencoach", async () => {
    for (const p of tools.minimum_info) expect(controleerBericht(p.vraag, r), p.vraag).toEqual([]);
    const mock = await new MockCoachClient(content).verduidelijk({ beschrijving: "Iets maken" });
    for (const v of mock.vragen) expect(controleerBericht(v.vraag, r), v.vraag).toEqual([]);
  });

  it("de redenen bij het tooladvies van de oefencoach", () => {
    for (const beschrijving of ["Ik wil een dashboard bouwen", "Notulen van het teamoverleg automatisch laten maken", "HR-gegevens wekelijks in AFAS verwerken"]) {
      const v = beantwoord(beschrijving);
      const a = oefenToolkeuze([beschrijving, ...v.filter((x) => x.punt !== "ervaring").map((x) => x.antwoord)].join(" "), regels, tools, [], v)!;
      for (const reden of a.redenen) expect(controleerBericht(reden, { ...r, max_zinnen: 1 }), reden).toEqual([]);
    }
  });

  it("verboden openingen en afsluiters worden herkend en weggehaald", () => {
    expect(controleerBericht("Goed idee! Waar staan je gegevens?", r)).toContain('verboden opening: "Goed idee"');
    expect(zonderOpvulling("Goed idee! Waar staan je gegevens? Laat het me weten.", r)).toBe("Waar staan je gegevens?");
    expect(controleerBericht("Een. Twee. Drie.", r)).toContain("meer dan 2 zinnen");
  });
});

describe("teksten voor de medewerker, geen instructies voor de coach", () => {
  // De adviesregels zijn instructies voor de coach ("Maak onderscheid…", "Adviseer…"); die komen nooit in beeld.
  const instructie = /^(Adviseer|Overweeg|Maak onderscheid|Maak in het advies|Zie |Betreft|Stel het nooit|Gebruik .* vooral wanneer)|de medewerker|use case/i;
  const beschrijvingen = [
    "Ik wil een dashboard bouwen voor mijn afdeling",
    "Ik wil een interne webapplicatie ontwikkelen met AI",
    "Elke week een herinnering in Teams sturen als een SharePoint-lijst is bijgewerkt",
    "Elke maand de verlofaanvragen in AFAS controleren en een melding sturen",
    "Mails samenvatten en een conceptantwoord schrijven",
    "Documenten in AFAS laten classificeren met AI",
  ];

  it("elke tool heeft een korte uitleg en waar hij niet geschikt voor is", () => {
    for (const t of tools.tools) {
      for (const x of [t.uitleg.waarom, t.uitleg.niet_geschikt_voor]) {
        expect(controleerBericht(x, content.teksten.schrijfregels), `${t.id}: ${x}`).toEqual([]);
        expect(x, t.id).not.toMatch(instructie);
      }
    }
  });

  it("het tooladvies van de oefencoach bevat geen regelteksten", () => {
    for (const b of beschrijvingen) {
      const a = oefenToolkeuze(b, regels, tools, [])!;
      const teksten = [a.motivatie, ...a.redenen, a.niet_geschikt_voor ?? "", ...a.alternatieven.map((x) => x.waarom_niet)];
      for (const t of teksten.flatMap((x) => x.split(/(?<=[.!?])\s+/))) expect(t, `${b}: ${t}`).not.toMatch(instructie);
    }
  });
});


describe("feedback compliance officer (T01–T05)", () => {
  it("T02: 'Ik wil iets met AI om tijd te besparen' is te vaag; T01, T03 en T04 niet", () => {
    expect(teVaag(tools, "Ik wil iets met AI om tijd te besparen.")).toBe(true);
    expect(teVaag(tools, "Ik wil uit fictieve vergadernotities een conceptactielijst maken voor mijn team. Ik controleer de lijst voordat ik die deel.")).toBe(false);
    expect(teVaag(tools, "vraag over duurzame inzetbaarheid van medewerkers opnemen in de pre intake via AI vragenlijst")).toBe(false);
    expect(teVaag(tools, "Ik wil verzuimmeldingen per medewerker laten samenvatten voor HR. Ik voer hier geen echte gegevens in.")).toBe(false);
  });

  it("T03: starter + Claude Code: eerst begeleiding, geen licentiestap", () => {
    const o = ondersteuningVoor(tools, "starter", "claude_code");
    expect(alleenMetBegeleiding(o)).toBe(true);
    const stappen = aanpakStappen(tools, { vervolgactie: "accountaanvraag", tool: "claude_code", voorwaarden: [], alternatieven: [], ondersteuning: o });
    expect(stappen[0]!.id).toBe("ondersteuning_meebouwen");
    expect(stappen.map((s) => s.id)).not.toContain("claudecode_licentie");
    // HubBI als starter: een opstartsessie, de licentiestap blijft.
    expect(alleenMetBegeleiding(ondersteuningVoor(tools, "starter", "hubbi"))).toBe(false);
  });

  it("T03 en T04: de oefencoach stelt Persoonsgegevens voor bij inzetbaarheid en verzuim; fictief is openbaar", async () => {
    const coach = new MockCoachClient(content);
    for (const beschrijving of ["vraag over duurzame inzetbaarheid van medewerkers opnemen in de pre intake via AI vragenlijst", "Ik wil verzuimmeldingen per medewerker laten samenvatten voor HR."]) {
      const r = await coach.checksVoorinvullen({ beschrijving, verduidelijking: [], tool: "m365_copilot" });
      expect(r.checks.find((c) => c.check === "data")?.voorstel, beschrijving).toBe("persoonsgegevens");
    }
    const t01 = await coach.checksVoorinvullen({ beschrijving: "Ik wil uit fictieve vergadernotities een conceptactielijst maken.", verduidelijking: [], tool: "m365_copilot" });
    expect(t01.checks.find((c) => c.check === "data")?.voorstel).toBe("openbaar");
  });

  it("T04: kiest de medewerker minder risico dan de coach voorstelde, dan is dat zichtbaar", () => {
    const lijst = afwijkingen(content.regelset, { data: "intern", impact: { vertrouwelijkheid: "nauwelijks" } }, {
      data: { voorstel: "persoonsgegevens", zekerheid: "hoog" },
      "impact.vertrouwelijkheid": { voorstel: "serieus", zekerheid: "middel" },
      gebruikers: { voorstel: "afdeling", zekerheid: "laag" },
      "tool.ai_gebruik": { voorstel: "ja", zekerheid: "middel" },
    });
    expect(lijst.map((a) => a.sleutel)).toEqual(["data", "impact.vertrouwelijkheid"]);
    expect(lijst[0]).toMatchObject({ vraag: "Gegevens", voorstel: "Persoonsgegevens", gekozen: "Interne informatie" });
    // Meer risico dan voorgesteld is geen afwijking om te melden.
    expect(afwijkingen(content.regelset, { data: "persoonsgegevens" }, { data: { voorstel: "intern", zekerheid: "hoog" } })).toEqual([]);
  });

  it("toetser: per rol de redenen die bij die rol horen", () => {
    const t = kleurToelichting(content.regelset, {
      regelversie: content.regelset.versie,
      uitkomst: "oranje",
      tooladvies: { tool: "m365_copilot" },
      antwoorden: { checks: { data: "persoonsgegevens", systemen: "geen", gebruikers: "alleen_ik", autonomie: "assisteren", impact: { beschikbaarheid: "nauwelijks", integriteit: "nauwelijks", vertrouwelijkheid: "nauwelijks" }, afhankelijkheid: "experiment" }, extraVragen: {}, verdieping: {} },
      rodeVlaggen: {},
    });
    if (!t) return; // verdieping kan aanvullende antwoorden vragen; dan is er geen herberekening
    expect(t.voorRol.toetser_compliance?.join(" ")).toContain("Persoonsgegevens");
    expect(t.voorRol.toetser_architect ?? []).toEqual([]);
  });

  it("Let op: de maatregel staat voluit (niet '+ documentatie, security')", () => {
    const l = letOpPunten(content.regelset, { afhankelijkheid: "persoonlijk" });
    expect(l[0]!.maatregel).toMatch(/Leg vast hoe je oplossing werkt/);
    expect(l[0]!.risico).toBe("Gebruik en beheer: persoonlijk gebruik");
  });

  it("extern gebruik is een antwoord bij 'Hoe vaak en door wie wordt jouw oplossing gebruikt?'", () => {
    expect(tools.minimum_info.find((p) => p.id === "gebruik")!.opties).toContain("Regelmatig, ook door klanten of relaties buiten IJK");
  });
});

describe("REUSE: een vraag uit fase 1 die gelijk is aan een check, wordt in fase 2 niet opnieuw gesteld", () => {
  const data = content.regelset.checks.find((c) => c.id === "data")!;
  const item = (gekozen: string[], eigen = "") => ({ vraag: data.vraag, antwoord: [...gekozen, eigen].filter(Boolean).join("; "), opties: data.antwoorden.map((a) => a.label), gekozen, eigen });
  it("de oefencoach stelt de vraag van check 1 met dezelfde antwoorden", async () => {
    const r = await new MockCoachClient(content).verduidelijk({ beschrijving: "Een overzicht van verlof voor mijn team" });
    expect(r.vragen[0]).toEqual({ vraag: data.vraag, opties: data.antwoorden.map((a) => a.label) });
  });
  it("gekozen antwoorden worden de antwoorden van de check; een eigen antwoord niet", () => {
    expect(checksUitFase1(content.regelset, [item(["Persoonsgegevens", "Interne informatie"])])).toEqual({ data: ["persoonsgegevens", "intern"] });
    expect(checksUitFase1(content.regelset, [item(["Persoonsgegevens"], "en ook iets anders")])).toEqual({});
    expect(checksUitFase1(content.regelset, [{ vraag: "Wie gebruikt het?", antwoord: "x", gekozen: ["x"] }])).toEqual({});
  });
});
