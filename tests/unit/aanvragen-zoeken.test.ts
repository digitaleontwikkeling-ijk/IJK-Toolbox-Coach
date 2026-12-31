import { describe, expect, it } from "vitest";
import { restVanBeschrijving, useCaseNaam, zoek } from "@/components/AanvragenZoeken";
import type { AdviesDto, ContentDto } from "@/components/client";
import { content } from "../helpers";

const advies = (o: Partial<AdviesDto>): AdviesDto =>
  ({
    id: "1", referentie: "TC-2026-0001", beschrijving: "x", uitkomst: "oranje", status: "in_toetsing", toetsers: ["toetser_architect"],
    tooladvies: { tool: "copilot_workflows" }, aangemaaktOp: "2026-12-31T10:00:00Z", ...o,
  }) as AdviesDto;

describe("aanvragen: naam van de use case en zoeken", () => {
  it("de naam is de eerste zin, met een hoofdletter en zonder punt; lange zinnen worden ingekort", () => {
    expect(useCaseNaam("automatisch transcriberen met Teams")).toBe("Automatisch transcriberen met Teams");
    expect(useCaseNaam("Een verzuimdashboard voor HR. Het haalt gegevens uit AFAS.")).toBe("Een verzuimdashboard voor HR");
    const lang = useCaseNaam("Ik wil " + "heel ".repeat(40) + "veel");
    expect(lang.length).toBeLessThanOrEqual(91);
    expect(lang.endsWith("…")).toBe(true);
  });

  it("de rest van de beschrijving staat er alleen als die meer zegt dan de naam", () => {
    expect(restVanBeschrijving("automatisch transcriberen met Teams")).toBeNull();
    expect(restVanBeschrijving("Een dashboard. Met AFAS.")).toBe("Een dashboard. Met AFAS.");
  });

  it("zoeken op woorden uit naam, referentie, tool, uitkomst, status en aanvrager (alle woorden moeten passen)", () => {
    const c = content as unknown as ContentDto;
    const a = advies({ id: "a", beschrijving: "automatisch transcriberen met Teams" });
    const b = advies({ id: "b", referentie: "TC-2026-0002", beschrijving: "Verzuimdashboard", uitkomst: "groen", status: "account_aangevraagd", tooladvies: { tool: "hubbi" } as AdviesDto["tooladvies"], aanvrager: { naam: "Testmedewerker Bram", email: null } });
    const ids = (v: string) => zoek([a, b], v, c).map((x) => x.id);
    expect(ids("")).toEqual(["a", "b"]);
    expect(ids("TRANSCRIB")).toEqual(["a"]);
    expect(ids("0002")).toEqual(["b"]);
    expect(ids("hubbi")).toEqual(["b"]);
    expect(ids("eerst laten toetsen")).toEqual(["a"]);
    expect(ids("bram")).toEqual(["b"]);
    expect(ids("teams hubbi")).toEqual([]);
  });
});
