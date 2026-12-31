"use client";
/**
 * De wizard: vier stappen in twee fases, met de coach in het chatvenster ernaast.
 *
 * - Alle invoer wordt als concept op de server bewaard (terug/vooruit en herladen kost niets).
 * - De coach doet voorstellen; is hij niet beschikbaar, dan vult de medewerker zelf in.
 * - De uitkomst wordt altijd door de server berekend met de vaste beslisregels.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { geldigeLink, MAX_VERDUIDELIJKENDE_VRAGEN, type WizardData } from "@/domain/wizard";
import { checksUitFase1, ervaringUit, teVaag, vragenVoorPunten } from "@/domain/fase1";
import { Adviescard } from "../Adviescard";
import { Chatvenster, CHAT_INVOER_ID } from "../Chatvenster";
import { Stappenbalk } from "../Stappenbalk";
import { Startscherm } from "../Welkom";
import { api, ApiFoutClient, gekozenToolNaam, useContent, type AdviesDto } from "../client";
import { ANDERE_TOOL } from "@/domain/content-schema";
import { afgerondPad, hoeWerktHetHref, volledigPad, wizardPad } from "@/lib/paden";
import { Stap1 } from "./Stap1";
import { Stap2 } from "./Stap2";
import { Stap3 } from "./Stap3";
import { Chat, Gesprek, gesprekKlaar } from "./Gesprek";
import { GesprekFase1 } from "./GesprekFase1";
import { bevestigEigenAntwoorden, ontbrekendeVelden } from "./velden";
import { Fase2Uitleg } from "./Fase2Uitleg";
import type { Wijzig } from "./types";
import { CoachWie } from "../Buddy";

interface ConceptDto {
  id: string;
  adviesId: string | null;
  data: WizardData;
}

type CheckVoorstel = {
  check: string;
  deelvraag?: string;
  voorstel: string;
  zekerheid: "hoog" | "middel" | "laag";
  vervolgvraag?: string;
};

type Weergave = "gesprek" | "lijst";
const WEERGAVE_SLEUTEL = "toolbox-coach.weergave";
/** Plekken in het gesprek die geen vraag uit de regelset zijn (geen veld-id voor de coach). */
const GEEN_VELD = new Set(["beschrijving", "verduidelijking", "tooladvies", "klaar", "advies"]);

/** Focus naar de kop van de huidige vraag in het gesprek; anders naar de kop van de stap. */
function focusKop(terugval?: HTMLElement | null) {
  const kop = document.querySelector<HTMLElement>(".gesprek__bericht--actief .gesprek__kop");
  (kop ?? terugval)?.focus();
}

export function Wizard() {
  const content = useContent();
  const [conceptId, setConceptId] = useState<string | null>(null);
  const [data, setData] = useState<WizardData | null>(null);
  const [advies, setAdvies] = useState<AdviesDto | null>(null);
  const [coachBezig, setCoachBezig] = useState<string | null>(null);
  const [coachWeg, setCoachWeg] = useState<Record<string, boolean>>({});
  const [chatBezig, setChatBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [foutDetails, setFoutDetails] = useState<string[] | null>(null);
  const [ontbrekend, setOntbrekend] = useState<Set<string>>(new Set());
  const [actieBezig, setActieBezig] = useState(false);
  const [actieFout, setActieFout] = useState<string | null>(null);
  const [afgerond, setAfgerond] = useState(false);
  /** Startscherm gezien en op "Start een gesprek" geklikt (alleen bij een nieuw, leeg idee). */
  const [gestart, setGestart] = useState(false);
  const [laadFout, setLaadFout] = useState<string | null>(null);
  // Gesprek of formulier: een voorkeur per browser (standaard het gesprek).
  const [weergave, setWeergave] = useState<Weergave>("gesprek");
  const weergaveRef = useRef<Weergave>("gesprek");

  const dataRef = useRef<WizardData | null>(null);
  const bewaarTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const kopRef = useRef<HTMLHeadingElement>(null);
  const adviesKopRef = useRef<HTMLHeadingElement>(null);
  const foutRef = useRef<HTMLDivElement>(null);
  const eersteRender = useRef(true);

  // Gesprek: krijgt een nieuwe vraag de focus (de kop van het actieve bericht), dan scrolt die vraag naar boven,
  // net onder de stappenbalk. Zo hoef je niet zelf naar beneden te scrollen langs wat al is besproken.
  useEffect(() => {
    function naarVraag(e: FocusEvent) {
      const doel = e.target as HTMLElement | null;
      if (!doel || doel.getAttribute?.("tabindex") !== "-1") return;
      const bericht = doel.closest<HTMLElement>(".gesprek__bericht--actief");
      if (!bericht) return;
      const rustig = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      // Na de render (het bericht kan net zijn vervangen), zodat de positie klopt.
      // Bij de allereerste vraag (nog niets besproken) blijft de hele pagina in beeld, met de kop bovenaan.
      const eerste = document.querySelector(".gesprek__bericht") === bericht;
      requestAnimationFrame(() =>
        eerste
          ? window.scrollTo({ top: 0, behavior: "auto" })
          : bericht.scrollIntoView({ block: "start", behavior: rustig ? "auto" : "smooth" }),
      );
    }
    document.addEventListener("focusin", naarVraag);
    return () => document.removeEventListener("focusin", naarVraag);
  }, []);

  useEffect(() => {
    try {
      const w = window.localStorage.getItem(WEERGAVE_SLEUTEL);
      if (w === "lijst" || w === "gesprek") {
        weergaveRef.current = w;
        setWeergave(w);
      }
    } catch {
      // Geen opslag (bijvoorbeeld in een afgeschermd iframe): standaard het gesprek.
    }
  }, []);

  function kiesWeergave(w: Weergave) {
    weergaveRef.current = w;
    setWeergave(w);
    try {
      window.localStorage.setItem(WEERGAVE_SLEUTEL, w);
    } catch {
      // Niet bewaard; geldt dan alleen voor nu.
    }
    setTimeout(() => {
      const stapKop = kopRef.current ?? adviesKopRef.current;
      if (w === "gesprek") focusKop(stapKop);
      else stapKop?.focus();
    }, 30);
  }

  // ---------- Laden ----------
  // Met ?concept=<id> ga je verder met dat idee (ook na herladen). Zonder: altijd een nieuw idee,
  // met de vraag of je verder wilt met een onafgemaakt idee als dat er is.
  const [vorige, setVorige] = useState<ConceptDto | null>(null);
  const [vorigeVerwijderd, setVorigeVerwijderd] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const gevraagd = new URLSearchParams(window.location.search).get("concept");
        let concept: ConceptDto | null = null;
        if (gevraagd) {
          concept = (await api<{ concept: ConceptDto }>(`/api/concept/${encodeURIComponent(gevraagd)}`).catch(() => null))?.concept ?? null;
        }
        if (!concept) {
          const onafgemaakt = (await api<{ concept: ConceptDto | null }>("/api/concept")).concept;
          concept = (await api<{ concept: ConceptDto }>("/api/concept", { method: "POST" })).concept;
          if (onafgemaakt && onafgemaakt.id !== concept.id) setVorige(onafgemaakt);
        }
        window.history.replaceState(null, "", volledigPad(wizardPad(concept.id)));
        setConceptId(concept.id);
        dataRef.current = concept.data;
        setData(concept.data);
        if (concept.adviesId) {
          const r = await api<{ advies: AdviesDto }>(`/api/advies/${concept.adviesId}`).catch(() => null);
          if (r) setAdvies(r.advies);
        }
      } catch {
        setLaadFout("De wizard kon niet worden geladen. Probeer de pagina te verversen.");
      }
    })();
  }, []);

  // ---------- Opslaan ----------
  const bewaarNu = useCallback(async () => {
    clearTimeout(bewaarTimer.current);
    if (!conceptId || !dataRef.current || afgerond) return;
    await api(`/api/concept/${conceptId}`, { method: "PUT", body: dataRef.current });
  }, [conceptId, afgerond]);

  const wijzig: Wijzig = useCallback(
    (fn) => {
      const nieuw = fn(dataRef.current!);
      dataRef.current = nieuw;
      setData(nieuw);
      clearTimeout(bewaarTimer.current);
      bewaarTimer.current = setTimeout(() => void bewaarNu().catch(() => undefined), 600);
    },
    [bewaarNu],
  );

  const zegCoach = useCallback(
    (tekst: string, bij?: string) => wijzig((d) => ({ ...d, chat: [...d.chat, { rol: "coach", tekst, ...(bij ? { bij } : {}) }] })),
    [wijzig],
  );

  // Focus naar de kop van de nieuwe stap (voor toetsenbord- en schermlezergebruikers).
  useEffect(() => {
    if (!data) return;
    if (eersteRender.current) {
      eersteRender.current = false;
      return;
    }
    if (data.stap === 4) adviesKopRef.current?.focus();
    else if (weergaveRef.current === "gesprek") focusKop(kopRef.current);
    else kopRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.stap, advies?.id]);

  const gaNaar = useCallback(
    (stap: number) => {
      setFout(null);
      setFoutDetails(null);
      setOntbrekend(new Set());
      wijzig((d) => ({ ...d, stap }));
    },
    [wijzig],
  );

  // ---------- Coach-taken ----------
  async function coach<T>(taak: string, body: unknown): Promise<T | null> {
    setCoachBezig(taak);
    try {
      const r = await api<{ resultaat: T | null }>(`/api/coach/${taak}`, { body });
      setCoachWeg((w) => ({ ...w, [taak]: r.resultaat === null }));
      return r.resultaat;
    } catch {
      setCoachWeg((w) => ({ ...w, [taak]: true }));
      return null;
    } finally {
      setCoachBezig(null);
    }
  }

  async function vraagTooladvies(uitsluiten: string[]) {
    const d = dataRef.current!;
    const r = await coach<Omit<NonNullable<WizardData["tooladvies"]>, "bron" | "geaccepteerd">>("tooladvies", {
      beschrijving: d.beschrijving,
      verduidelijking: d.verduidelijking,
      uitsluiten,
    });
    if (r) {
      const ervaring = ervaringUit(content!.tools, d.verduidelijking) ?? undefined;
      wijzig((x) => ({ ...x, uitgeslotenTools: uitsluiten, tooladvies: { ...r, ervaring, bron: "coach", geaccepteerd: false } }));
    } else if (uitsluiten.length) {
      zegCoach("Ik heb geen ander advies. Kies hieronder zelf een tool.", weergaveRef.current === "gesprek" ? "tooladvies" : undefined);
    }
  }

  async function vulChecksVoor() {
    const d = dataRef.current!;
    const voorstellen = await coach<CheckVoorstel[]>("checks", {
      beschrijving: d.beschrijving,
      verduidelijking: d.verduidelijking,
      tool: d.tooladvies!.tool,
    });
    const r = content!.regelset;
    wijzig((x) => {
      const checks = { ...x.checks };
      const coachVoorstellen = { ...x.coachVoorstellen };
      // REUSE: wat de medewerker in fase 1 al op dezelfde vraag antwoordde, geldt hier en hoeft niet opnieuw.
      const hergebruikt = Object.entries(checksUitFase1(r, x.verduidelijking)).filter(([id]) => checks[id] === undefined);
      for (const [id, ids] of hergebruikt) {
        const check = r.checks.find((c) => c.id === id);
        checks[id] = check?.meerdere ? ids : ids[0]!;
      }
      const bevestigd = [...new Set([...x.bevestigd, ...hergebruikt.map(([id]) => id)])];
      for (const v of voorstellen ?? []) {
        const check = r.checks.find((c) => c.id === v.check);
        const voorstel = { voorstel: v.voorstel, zekerheid: v.zekerheid, vervolgvraag: v.vervolgvraag };
        // Nooit een keuze van de medewerker overschrijven.
        if (v.deelvraag) {
          coachVoorstellen[`${v.check}.${v.deelvraag}`] = voorstel;
          const huidig = checks[v.check];
          const perDeel = huidig && typeof huidig === "object" && !Array.isArray(huidig) ? { ...huidig } : {};
          perDeel[v.deelvraag] ??= v.voorstel;
          checks[v.check] = perDeel;
        } else if (!hergebruikt.some(([id]) => id === v.check)) {
          coachVoorstellen[v.check] = voorstel;
          checks[v.check] ??= check?.meerdere ? [v.voorstel] : v.voorstel;
        }
      }
      const naamVan = (v: CheckVoorstel) => {
        const check = r.checks.find((c) => c.id === v.check);
        const deel = check?.deelvragen.find((d) => d.id === v.deelvraag);
        return deel ? `${check?.naam} – ${deel.naam}` : check?.naam;
      };
      const vragen = (voorstellen ?? [])
        .filter((v) => v.vervolgvraag && v.zekerheid !== "hoog" && !hergebruikt.some(([id]) => id === v.check))
        .map((v) => `Over ${naamVan(v)}: ${v.vervolgvraag}`);
      // In het gesprek stelt de coach zijn twijfel bij de vraag zelf; in de lijst via de chat.
      const chat = vragen.length && weergaveRef.current === "lijst"
        ? [...x.chat, { rol: "coach" as const, tekst: `Ik heb de checks alvast ingevuld. Bij een paar twijfel ik:\n${vragen.join("\n")}` }]
        : x.chat;
      return { ...x, checks, coachVoorstellen, bevestigd, checksVoorgesteld: true, chat };
    });
  }

  // ---------- Stappen ----------
  async function volgendeVanuit1() {
    const d = dataRef.current!;
    if (!d.beschrijving.trim()) {
      setFout("Beschrijf eerst wat je wilt bereiken.");
      return;
    }
    // Te vaag om te adviseren ("Ik wil iets met AI om tijd te besparen")? Eerst een concreet werkdoel.
    if (!d.verduidelijkingGevraagd && teVaag(content!.tools, d.beschrijving)) {
      setFout(`${content!.teksten.fase1.te_vaag} ${content!.teksten.fase1.te_vaag_voorbeeld}`);
      return;
    }
    setFout(null);
    if (!d.verduidelijkingGevraagd) {
      const r = await coach<{ vragen: { vraag: string; opties: string[] }[] }>("verduidelijk", { beschrijving: d.beschrijving });
      // De vragen van de coach, dan die over de minimale informatie (wat de beschrijving nog niet zegt; ervaring
      // altijd). Zonder antwoord op die laatste geen tooladvies. Ze gaan voor als er te veel vragen zijn.
      const punten = vragenVoorPunten(content!.tools, d.beschrijving);
      const vragen: { vraag: string; opties: string[]; punt?: string }[] = [
        ...(r?.vragen ?? []).slice(0, Math.max(0, MAX_VERDUIDELIJKENDE_VRAGEN - punten.length)),
        ...punten,
      ];
      wijzig((x) => ({
        ...x,
        verduidelijkingGevraagd: true,
        verduidelijking: vragen.map((v) => ({ vraag: v.vraag, antwoord: "", opties: v.opties, gekozen: [], eigen: "", ...(v.punt ? { punt: v.punt } : {}) })),
        // In het gesprek staan de vragen in het gesprek zelf; in het formulier ook in de chat.
        chat: vragen.length && weergaveRef.current === "lijst" ? [...x.chat, { rol: "coach", tekst: content!.teksten.fase1.nog_vragen }] : x.chat,
      }));
      if (vragen.length) {
        // Naar de eerste vraag: het tekstveld, of de eerste keuzeknop.
        // Formulier: naar de eerste vraag. Gesprek: de focus gaat naar de kop van de beurt (GesprekFase1).
        if (weergaveRef.current === "lijst") {
          setTimeout(() => (document.querySelector("#verduidelijking-0, #veld-verduidelijking-0 input") as HTMLElement | null)?.focus(), 50);
        }
        return;
      }
    }
    // Pas tooladvies als alle punten bekend zijn (de vragen over de minimale informatie zijn verplicht).
    const open = dataRef.current!.verduidelijking.findIndex((v) => v.punt && !v.antwoord.trim());
    if (open >= 0) {
      setFout(document.getElementById(`verduidelijking-${open}-eigen`) ? content!.teksten.fase1.eigen_leeg : content!.teksten.fase1.verplicht);
      if (weergaveRef.current === "lijst") {
        setTimeout(() => (document.querySelector(`#veld-verduidelijking-${open} input, #verduidelijking-${open}`) as HTMLElement | null)?.focus(), 50);
      }
      return;
    }
    gaNaar(2);
    if (!dataRef.current!.tooladvies) await vraagTooladvies([]);
  }

  async function volgendeVanuit2() {
    const t = dataRef.current!.tooladvies;
    if (!t) {
      setFout("Kies eerst een tool.");
      return;
    }
    if (t.tool === ANDERE_TOOL) {
      if (!t.andereTool?.naam.trim()) {
        setFout(`Vul de ${content!.teksten.andere_tool.naam_label.toLowerCase()} in.`);
        document.getElementById("andere-tool-naam")?.focus();
        return;
      }
      if (!geldigeLink(t.andereTool.link)) {
        setFout(content!.teksten.andere_tool.link_fout);
        document.getElementById("andere-tool-link")?.focus();
        return;
      }
    }
    setFout(null);
    wijzig((d) => {
      // Tool met AI (ook een aanvullende tool, zoals Azure OpenAI als AI-bouwsteen): "Gebruikt je oplossing AI?"
      // vooraf op Ja (de medewerker bevestigt of past aan). Zo hoeft dat niet opnieuw gevraagd te worden.
      const metAi = [d.tooladvies!.tool, ...(d.tooladvies!.aanvullend ?? []).map((a) => a.tool)].some(
        (id) => content!.tools.tools.find((x) => x.id === id)?.ai === true,
      );
      const voorstel = metAi && d.verdieping.ai_gebruik === undefined;
      return {
        ...d,
        tooladvies: { ...d.tooladvies!, ervaring: ervaringUit(content!.tools, d.verduidelijking) ?? undefined, geaccepteerd: true },
        ...(voorstel
          ? {
              verdieping: { ...d.verdieping, ai_gebruik: "ja" },
              coachVoorstellen: { ...d.coachVoorstellen, "tool.ai_gebruik": { voorstel: "ja", zekerheid: "middel" as const } },
            }
          : {}),
      };
    });
    gaNaar(3);
    if (!dataRef.current!.checksVoorgesteld) await vulChecksVoor();
  }

  async function bekijkAdvies() {
    const ontbreekt = ontbrekendeVelden(content!, dataRef.current!);
    if (ontbreekt.length) {
      setOntbrekend(new Set(ontbreekt.map(([id]) => id)));
      setFout("Nog niet alle vragen zijn beantwoord:");
      setFoutDetails(ontbreekt.map(([id, naam]) => `${id}|${naam}`));
      setTimeout(() => foutRef.current?.focus(), 30);
      return;
    }
    setOntbrekend(new Set());
    try {
      await bewaarNu();
      const r = await api<{ advies: AdviesDto }>("/api/advies", { body: { conceptId } });
      setAdvies(r.advies);
      gaNaar(4);
      // In het gesprek geen automatische uitleg: die herhaalt wat op de adviescard staat. Vragen kan in de chat.
      if (weergaveRef.current !== "gesprek") {
        const uitleg = await coach<string>("uitleg", { adviesId: r.advies.id });
        if (uitleg) zegCoach(uitleg);
      }
    } catch (e) {
      setFout(e instanceof ApiFoutClient ? e.message : "Het advies kon niet worden berekend.");
      setFoutDetails(e instanceof ApiFoutClient && e.details ? e.details.map((d) => `|${d}`) : null);
      setTimeout(() => foutRef.current?.focus(), 30);
    }
  }

  async function voerActieUit() {
    if (!advies) return;
    setActieBezig(true);
    setActieFout(null);
    try {
      const r = await api<{ status: AdviesDto["status"] }>(`/api/advies/${advies.id}/actie`, { method: "POST" });
      setAdvies({ ...advies, status: r.status });
      setAfgerond(true); // het concept (met chat) is nu verwijderd
      // Indienen voor toetsing rondt ook af: door naar Mijn aanvragen, waar de aanvraag met zijn status staat.
      // (Bij een accountaanvraag blijft de kaart staan: daar staat dat je de geopende e-mail moet versturen.)
      if (r.status === "in_toetsing") window.location.href = volledigPad(afgerondPad(advies.referentie));
    } catch (e) {
      setActieFout(e instanceof ApiFoutClient ? e.message : "De aanvraag is niet gelukt. Probeer het opnieuw.");
    } finally {
      setActieBezig(false);
    }
  }

  /** Wizard afronden: gesprek opruimen en naar Mijn aanvragen, met een bevestiging. */
  async function afronden() {
    if (!advies) return;
    // Na een vervolgactie is het concept al verwijderd; bij "Niet op deze manier" ruimen we het hier op.
    if (conceptId && !afgerond) await api(`/api/concept/${conceptId}`, { method: "DELETE" }).catch(() => undefined);
    window.location.href = volledigPad(afgerondPad(advies.referentie));
  }

  /** Het onafgemaakte idee weggooien (na bevestiging); de melding komt daarna niet meer terug. */
  async function verwijderVorige() {
    if (!vorige || !window.confirm(content!.teksten.onafgemaakt.bevestig)) return;
    try {
      await api(`/api/concept/${vorige.id}`, { method: "DELETE" });
      setVorige(null);
      setVorigeVerwijderd(true);
      // De knop is weg: zet de focus op de knop om te beginnen (startscherm), of anders op de beschrijving.
      setTimeout(() => (document.querySelector<HTMLElement>(".startscherm .knop--groot") ?? document.getElementById("beschrijving"))?.focus(), 30);
    } catch {
      setFout("De onafgemaakte use case kon niet worden verwijderd. Probeer het opnieuw.");
    }
  }

  async function opnieuwBeginnen() {
    if (!afgerond && !window.confirm("Weet je zeker dat je opnieuw wilt beginnen? Je antwoorden en het gesprek worden gewist. Een gegeven advies blijft in het register.")) return;
    if (conceptId && !afgerond) await api(`/api/concept/${conceptId}`, { method: "DELETE" }).catch(() => undefined);
    const { concept } = await api<{ concept: ConceptDto }>("/api/concept", { method: "POST" });
    window.history.replaceState(null, "", volledigPad(wizardPad(concept.id)));
    setVorige(null);
    setConceptId(concept.id);
    dataRef.current = concept.data;
    setData(concept.data);
    setAdvies(null);
    setAfgerond(false);
    setCoachWeg({});
    setFout(null);
    setTimeout(() => kopRef.current?.focus(), 30);
  }

  /** Vrije vraag aan de coach; `bij` = de vraag in het gesprek waar het bericht bij hoort. */
  async function chat(tekst: string, bij?: string) {
    const d = dataRef.current!;
    const geschiedenis = d.chat.slice(-10).map(({ rol, tekst }) => ({ rol, tekst }));
    const vraag = { rol: "medewerker" as const, tekst, ...(bij ? { bij } : {}) };
    if (!afgerond) wijzig((x) => ({ ...x, chat: [...x.chat, vraag] }));
    else setData((x) => x && { ...x, chat: [...x.chat, vraag] });
    setChatBezig(true);
    let antwoord: string | null = null;
    try {
      const r = await api<{ resultaat: string | null }>("/api/coach/chat", {
        body: { vraag: tekst, stap: d.stap, beschrijving: d.beschrijving, tool: d.tooladvies?.tool, geschiedenis, ...(bij && !GEEN_VELD.has(bij) ? { veld: bij } : {}) },
      });
      antwoord = r.resultaat;
    } catch {
      antwoord = null;
    }
    setChatBezig(false);
    const nietBeschikbaar = weergaveRef.current === "gesprek" ? content!.teksten.gesprek.niet_beschikbaar : content!.teksten.coach_niet_beschikbaar;
    const bericht = { rol: "coach" as const, tekst: antwoord ?? nietBeschikbaar, ...(bij ? { bij } : {}) };
    if (!afgerond) wijzig((x) => ({ ...x, chat: [...x.chat, bericht] }));
    else setData((x) => x && { ...x, chat: [...x.chat, bericht] });
  }

  // ---------- Weergave ----------
  if (laadFout) return <p className="foutmelding" role="alert">{laadFout}</p>;
  if (!content || !data) return <p role="status">Bezig met laden…</p>;

  const t = content.teksten;
  const stap = t.stappen.find((s) => s.nummer === data.stap)!;
  const bereikt = advies ? 4 : data.tooladvies?.geaccepteerd ? 3 : data.verduidelijkingGevraagd && data.beschrijving.trim() ? 2 : 1;
  const props = { content, data, wijzig, coachBezig };
  // Vóór de checks: eerst uitleg over fase 2 (één keer per idee).
  const toonFase2Uitleg = data.stap === 3 && !data.fase2UitlegGezien;
  // Stap 1 t/m 3 als gesprek; de chat zit dan bij de vragen zelf en het chatvenster ernaast is niet nodig.
  const gesprek = weergave === "gesprek";
  const opAdvies = data.stap === 4 && !!advies;
  const toolKlaar =
    !!data.tooladvies && !!gekozenToolNaam(content, data.tooladvies) && (data.tooladvies.tool !== ANDERE_TOOL || !!data.tooladvies.andereTool?.naam.trim());
  const beginChecks = () => {
    wijzig((d) => ({ ...d, fase2UitlegGezien: true }));
    setTimeout(() => (weergaveRef.current === "gesprek" ? focusKop(kopRef.current) : kopRef.current?.focus()), 30);
  };
  // Het gesprek tot nu toe: bij stap 1–3 met de huidige vraag, bij het advies om terug te lezen.
  const gesprekTotNu = (
    <>
      <GesprekFase1
        alleenLezen={data.stap === 4}
        {...props}
        fout={fout}
        tooladviesNietBeschikbaar={!!coachWeg.tooladvies}
        onVolgende1={volgendeVanuit1}
        onVolgende2={volgendeVanuit2}
        onAnderAdvies={() => vraagTooladvies([...data.uitgeslotenTools, data.tooladvies!.tool])}
        onBeginChecks={beginChecks}
        gaNaar={gaNaar}
        onChat={chat}
        chatBezig={chatBezig}
      />
      {((data.stap === 3 && !toonFase2Uitleg) || opAdvies) && (
        <Gesprek {...props} coachNietBeschikbaar={!!coachWeg.checks} onChat={chat} chatBezig={chatBezig} alleenLezen={data.stap === 4} />
      )}
    </>
  );

  const onafgemaaktMelding = vorige && data.stap === 1 && !data.beschrijving.trim() && (
        <div className="info" role="status">
          <p style={{ margin: "0 0 0.5rem" }}>
            {t.onafgemaakt.melding.replace(
              "{beschrijving}",
              vorige.data.beschrijving.length > 80 ? `${vorige.data.beschrijving.slice(0, 80)}…` : vorige.data.beschrijving,
            )}
          </p>
          <p className="knoppen knoppen--klein" style={{ margin: 0 }}>
            <a className="knop knop--secundair" href={volledigPad(wizardPad(vorige.id))}>{t.onafgemaakt.knop}</a>
            <button type="button" className="knop knop--tekst" onClick={verwijderVorige}>{t.onafgemaakt.verwijderen}</button>
          </p>
        </div>
  );

  // Startscherm bij een nieuw, leeg idee: eerst het welkom, dan pas de wizard (na de knop).
  if (!gestart && data.stap === 1 && !data.beschrijving.trim() && !data.verduidelijkingGevraagd && !data.tooladvies && !data.vorigAdviesId) {
    return (
      <Startscherm
        teksten={t}
        hoeWerktHet={hoeWerktHetHref()}
        extra={onafgemaaktMelding || (vorigeVerwijderd && <p className="info" role="status">{t.onafgemaakt.verwijderd}</p>)}
        onStart={() => {
          setGestart(true);
          // De eerste vraag krijgt de focus (in het gesprek de kop, in het formulier het tekstveld).
          // Zonder te scrollen: de pagina begint bovenaan, met de kop en de stappenbalk in beeld.
          setTimeout(() => {
            (document.querySelector<HTMLElement>(".gesprek__kop") ?? document.getElementById("beschrijving"))?.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: "auto" });
          }, 30);
        }}
      />
    );
  }

  return (
    <>
      <Stappenbalk teksten={t} huidig={data.stap} bereikt={afgerond ? 4 : bereikt} onKies={afgerond ? () => undefined : gaNaar} />
      {vorigeVerwijderd && data.stap === 1 && !data.beschrijving.trim() && <p className="info" role="status">{t.onafgemaakt.verwijderd}</p>}
      {data.vorigAdviesId && data.stap < 4 && (
        <p className="info">Je past een eerder advies aan. Je vorige antwoorden zijn alvast ingevuld.</p>
      )}
      <div className={`wizard${gesprek ? " wizard--enkel" : ""}`}>
        <div className="paneel">
          {data.stap < 4 && (
            <>
              <h1 ref={kopRef} tabIndex={-1}>
                <span className="sr-only">Stap {stap.nummer} van 4: </span>
                {toonFase2Uitleg ? t.fase2_uitleg.titel : stap.titel}
              </h1>
              {!toonFase2Uitleg && (!gesprek || data.stap === 3) && (
                <p className="instructie">{gesprek ? t.gesprek.instructie : stap.instructie}</p>
              )}
            </>
          )}
          {/* Alleen in het formulier (voorkeur uit een eerdere versie of de tests): terug naar het gesprek.
              In het gesprek is er geen knop meer naar het formulier. */}
          {!gesprek && (data.stap < 4 || opAdvies) && (
            <>
              <p className="knoppen knoppen--klein">
                {data.stap === 3 && !toonFase2Uitleg && (
                  <button
                    type="button"
                    className="knop knop--tekst"
                    onClick={() => {
                      wijzig((d) => ({ ...d, fase2UitlegGezien: false }));
                      setTimeout(() => kopRef.current?.focus(), 30);
                    }}
                  >
                    {t.fase2_uitleg.opnieuw_lezen}
                  </button>
                )}
                <button
                  type="button"
                  className="knop knop--tekst"
                  onClick={() => {
                    setFout(null);
                    setFoutDetails(null);
                    setOntbrekend(new Set());
                    wijzig((d) => bevestigEigenAntwoorden(content, d));
                    kiesWeergave("gesprek");
                  }}
                >
                  {t.gesprek.naar_gesprek}
                </button>
              </p>
            </>
          )}

          {fout && (
            <div className="foutmelding" role="alert" tabIndex={-1} ref={foutRef}>
              <strong>{fout}</strong>
              {foutDetails && (
                <ul>
                  {foutDetails.map((d) => {
                    const [id, naam] = d.split("|");
                    return <li key={d}>{id ? <a href={`#veld-${id}`}>{naam}</a> : naam}</li>;
                  })}
                </ul>
              )}
            </div>
          )}

          {gesprek && data.stap < 4 && gesprekTotNu}
          {gesprek && opAdvies && (
            <details className="gesprek__eerder gesprek__terug">
              <summary>{t.gesprek.terugkijken}</summary>
              {gesprekTotNu}
            </details>
          )}
          {gesprek && opAdvies && (
            <ol className="gesprek gesprek--advies">
              <li className="gesprek__bericht gesprek__bericht--coach gesprek__bericht--actief">
                <CoachWie />
                <Adviescard
                  ref={adviesKopRef}
                  advies={advies!}
                  content={content}
                  onActie={voerActieUit}
                  actieBezig={actieBezig}
                  actieFout={actieFout}
                  ikVorm
                  onOpnieuw={opnieuwBeginnen}
                  onAfronden={afronden}
                />
                <Chat bij="advies" berichten={data.chat.filter((m) => m.bij === "advies")} bezig={chatBezig} label={t.gesprek.chat_label_advies} plaatshouder={t.gesprek.chat_plaatshouder_advies} t={t.gesprek} onVerstuur={chat} />
              </li>
            </ol>
          )}

          {!gesprek && data.stap === 1 && <Stap1 {...props} fout={fout} />}
          {!gesprek && data.stap === 2 && (
            <Stap2
              {...props}
              coachNietBeschikbaar={!!coachWeg.tooladvies}
              onAnderAdvies={() => vraagTooladvies([...data.uitgeslotenTools, data.tooladvies!.tool])}
            />
          )}
          {!gesprek && toonFase2Uitleg && <Fase2Uitleg content={content} />}
          {!gesprek && data.stap === 3 && !toonFase2Uitleg && (
            <Stap3 {...props} coachNietBeschikbaar={!!coachWeg.checks} ontbrekend={ontbrekend} />
          )}
          {!gesprek && data.stap === 4 && advies && (
            <Adviescard
              ref={adviesKopRef}
              advies={advies}
              content={content}
              onActie={voerActieUit}
              actieBezig={actieBezig}
              actieFout={actieFout}
              onVraag={() => document.getElementById(CHAT_INVOER_ID)?.focus()}
              onOpnieuw={opnieuwBeginnen}
              onAfronden={afronden}
            />
          )}

          <div className="knoppen knoppen--tussen">
            {data.stap > 1 && !afgerond ? (
              <button type="button" className="knop knop--secundair" onClick={() => gaNaar(data.stap - 1)} disabled={!!coachBezig}>
                ← Terug
              </button>
            ) : (
              <span />
            )}
            {!gesprek && data.stap === 1 && (
              <button type="button" className="knop" onClick={volgendeVanuit1} disabled={!!coachBezig}>
                {coachBezig === "verduidelijk" ? "Even geduld…" : "Volgende →"}
              </button>
            )}
            {!gesprek && data.stap === 2 && (
              <button type="button" className="knop" onClick={volgendeVanuit2} disabled={!!coachBezig || !data.tooladvies}>
                {toolKlaar ? `${gekozenToolNaam(content, data.tooladvies!)} past, verder →` : "Volgende →"}
              </button>
            )}
            {!gesprek && toonFase2Uitleg && (
              <button type="button" className="knop" onClick={beginChecks}>
                {t.fase2_uitleg.knop} →
              </button>
            )}
            {data.stap === 3 && !toonFase2Uitleg && (!gesprek || (!coachBezig && gesprekKlaar(content, data))) && (
              <button type="button" className="knop" onClick={bekijkAdvies} disabled={!!coachBezig}>
                Bekijk het advies →
              </button>
            )}
          </div>
        </div>

        {!gesprek && <Chatvenster berichten={data.chat} bezig={chatBezig} onVerstuur={chat} uitlegLink={t.hoe_werkt_het.link} />}
      </div>
    </>
  );
}
