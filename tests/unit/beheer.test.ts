/**
 * Regelset 0.10: vragen over beheer en onderhoud onder Gebruik en beheer, alleen bij tools waarmee je iets bouwt
 * (Copilot workflows, HubBI, AI Flows, Claude Code) of een tool buiten de toolbox, en niet bij Experiment.
 */
import { describe, expect, it } from "vitest";
import { evalueer, OngeldigeInvoerFout, type BeslisInvoer } from "@/domain/beslisregels";
import { letOpPunten } from "@/domain/fase1";
import { analyseer } from "@/domain/verdieping";
import { invoer, regelset } from "../helpers";

const BEHEER = ["beheer_beheerder", "beheer_afgestemd", "beheer_onderhoud", "beheer_vertrek"];
const beheervragen = (i: BeslisInvoer) =>
  analyseer(i, regelset).vragen.map((v) => v.gegeven.id).filter((id) => id.startsWith("beheer_"));
const met = (gebruik: string, extra: Partial<BeslisInvoer> = {}, verdieping: Record<string, string> = {}): BeslisInvoer => ({
  ...invoer({ checks: { afhankelijkheid: gebruik }, verdieping: { ai_gebruik: "nee", ...verdieping } }),
  ...extra,
});
const ALLES_GOED = { beheer_beheerder: "collega_team", beheer_afgestemd: "ja", beheer_onderhoud: "zelfstandig", beheer_vertrek: "collega_neemt_over" };

describe("beheer en onderhoud", () => {
  it("alleen bij de ingestelde tools, als hoofdtool of als aanvullende tool, en bij een tool buiten de toolbox", () => {
    expect(regelset.beheer.tools).toEqual(["copilot_workflows", "hubbi", "ai_flows", "claude_code"]);
    expect(beheervragen(met("team", { tools: ["m365_copilot"] }))).toEqual([]);
    expect(beheervragen(met("team", { tools: ["azure_openai"] }))).toEqual([]);
    expect(beheervragen(met("team", { tools: ["hubbi"] }))).toEqual(BEHEER);
    expect(beheervragen(met("team", { tools: ["m365_copilot", "copilot_workflows"] }))).toEqual(BEHEER);
    expect(beheervragen(met("team", { tools: ["andere_tool"], toolBuitenToolbox: true }))).toEqual(BEHEER);
    // Zonder tools (bijvoorbeeld een advies van vóór regelset 0.10): geen vragen.
    expect(beheervragen(met("team"))).toEqual([]);
  });

  it("niet bij Experiment; bij persoonlijk gebruik alleen beheerder en onderhoud (REUSE: vraag 01 is Gebruik en beheer zelf)", () => {
    const tools = { tools: ["claude_code"] };
    expect(beheervragen(met("experiment", tools))).toEqual([]);
    expect(beheervragen(met("persoonlijk", tools))).toEqual(["beheer_beheerder", "beheer_onderhoud"]);
    expect(beheervragen(met("bedrijf", tools))).toEqual(BEHEER);
  });

  it("onbeantwoorde beheervragen blokkeren het advies; goed geregeld beheer verandert de kleur niet", () => {
    const tools = { tools: ["hubbi"] };
    expect(() => evalueer(met("persoonlijk", tools), regelset)).toThrow(OngeldigeInvoerFout);
    const u = evalueer(met("persoonlijk", tools, { beheer_beheerder: "ikzelf", beheer_onderhoud: "zelfstandig" }), regelset);
    expect(u.kleur).toBe("groen");
    expect(u.beheer).toEqual({ actief: true, redenen: [] });
    expect(evalueer(met("team", tools, ALLES_GOED), regelset).kleur).toBe("oranje");
  });

  it("persoonlijk gebruik met onbekend beheer of onderhoud: minstens geel, met de maatregel als voorwaarde", () => {
    const u = evalueer(met("persoonlijk", { tools: ["ai_flows"] }, { beheer_beheerder: "onbekend", beheer_onderhoud: "zelfstandig" }), regelset);
    expect(u.kleur).toBe("geel");
    expect(u.redenen).toContainEqual({ soort: "signaal", signaal: "beheer", tekst: regelset.beheer.motivatie });
    expect(u.voorwaarden).toContain("Spreek af wie de oplossing gaat beheren voordat je hem vast gaat gebruiken.");
  });

  it("teamgebruik: maatregelen bij 'Ikzelf' en 'Afhankelijk van één persoon', de architect beoordeelt", () => {
    const v = { ...ALLES_GOED, beheer_beheerder: "ikzelf", beheer_vertrek: "een_persoon" };
    const u = evalueer(met("team", { tools: ["claude_code"] }, v), regelset);
    expect(u.kleur).toBe("oranje");
    expect(u.toetsers).toContain("toetser_architect");
    expect(u.beheer.redenen.map((r) => `${r.gegeven}.${r.antwoord}`)).toEqual(["beheer_beheerder.ikzelf", "beheer_vertrek.een_persoon"]);
    // "Ikzelf" is bij persoonlijk gebruik geen aandachtspunt.
    const p = evalueer(met("persoonlijk", { tools: ["claude_code"] }, { beheer_beheerder: "ikzelf", beheer_onderhoud: "zelfstandig" }), regelset);
    expect(p.beheer.redenen).toEqual([]);
  });

  it("de maatregelen staan bij 'Waar moet je rekening mee houden?'", () => {
    const l = letOpPunten(regelset, { afhankelijkheid: "team" }, { ...ALLES_GOED, beheer_onderhoud: "ondersteuning" });
    expect(l.map((x) => x.id)).toContain("beheer_onderhoud.ondersteuning");
    expect(l.find((x) => x.id === "beheer_onderhoud.ondersteuning")?.risico).toBe("Onderhoud: met ondersteuning");
  });
});

describe("aanvullende vraag over beheer (regelset 0.10.1)", () => {
  it("vervalt als de beheervragen worden gesteld, en telt dan ook niet mee", async () => {
    const { rodeVlagVanToepassing } = await import("@/domain/beslisregels");
    expect(regelset.beheer.vervangt_rode_vlag).toBe("proces_zonder_eigenaar");
    expect(rodeVlagVanToepassing("proces_zonder_eigenaar", met("team", { tools: ["hubbi"] }), regelset)).toBe(false);
    expect(rodeVlagVanToepassing("proces_zonder_eigenaar", met("team", { tools: ["m365_copilot"] }), regelset)).toBe(true);
    expect(rodeVlagVanToepassing("proces_zonder_eigenaar", met("experiment", { tools: ["hubbi"] }), regelset)).toBe(true);
    // Een oud "ja" op de vervallen vraag maakt de uitkomst niet rood.
    const i = met("team", { tools: ["hubbi"] }, ALLES_GOED);
    const u = evalueer({ ...i, rodeVlaggen: { ...i.rodeVlaggen, proces_zonder_eigenaar: true } }, regelset);
    expect(u.kleur).toBe("oranje");
  });
});
