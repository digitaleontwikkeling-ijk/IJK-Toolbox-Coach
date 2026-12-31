# Wijzigingen in de content (regelset, tools, spelregels)

Elke inhoudelijke wijziging krijgt een nieuw versienummer in `regelset.yaml` (of `tools.yaml`).
Dit versienummer wordt bij elk advies opgeslagen, zodat altijd terug te zien is met welke regels een advies is gegeven.














































## opmaak: eerste vraag bovenaan de pagina

- Na "Start een gesprek" op het startscherm staat de pagina bovenaan, met de kop en de stappenbalk in beeld. Alleen
  bij latere vragen scrolt de wizard de nieuwe vraag naar boven.
## opmaak: toetsing zonder "Waarom krijg jij deze aanvraag?"

- Bij het openen van een aanvraag zien toetsers het blok "Waarom krijg jij deze aanvraag?" niet meer (voegde niets toe,
  tekst was onduidelijk). Afwijkingen van het voorstel van de coach blijven, als die er zijn, in een eigen blok staan.
## tools 0.24: accountaanvraag voor Azure OpenAI naar het beheer van AI Flows

- Kiest een medewerker Azure OpenAI als hoofdtool, dan gaat de accountaanvraag naar het beheer van AI Flows (HR tech,
  IJK), met het mailsjabloon en de licentienaam van AI Flows. Nieuw veld `beheer_via` in tools.yaml.
## tools 0.23: Azure OpenAI zonder apart beheer

- Azure OpenAI is het voorkeursmodel binnen AI Flows; er is geen apart beheer. Bij "Hoe krijg ik toegang tot deze
  tool?" staat dat nu, in plaats van "nog niet vastgesteld". Nieuw veld `toegang` in tools.yaml voor tools zonder
  eigen beheer.
## teksten: "use case" in plaats van "idee"

- Overal in de interface heet het idee van de medewerker nu "use case": "Nieuwe use case" in het menu, "Jouw use case",
  "Vertel me over jouw use case!", "Welke tool past bij mijn use case?", het advies, de uitleg en de meldingen over een
  onafgemaakte use case (keuze IJK).
## opmaak: aanvragen met de naam van de use case, en zoeken

- Bij Mijn aanvragen, Toetsing en Beheer is de naam van de use case (de eerste zin van de beschrijving) de titel van
  elke aanvraag; het referentienummer staat eronder.
- Op alle drie de schermen een zoekveld: zoeken op een woord uit de naam of beschrijving, het referentienummer, de
  tool, de uitkomst, de status en (voor toetsers en beheerders) de aanvrager.
## teksten: kopje "Hoe krijg ik toegang tot deze tool?"

- Bij het tooladvies staat het beheer onder een eigen kopje "Hoe krijg ik toegang tot deze tool?", met "Het beheer en
  de licenties liggen bij {naam} ({email})." en de bestaande informatie over de licentie.
## teksten: medewerker ziet dat de toetsers op de hoogte zijn

- Bij "Niet op deze manier" staat op de adviescard onder "Wie kijkt mee?": "Zij zijn op de hoogte gebracht van dit
  advies. Je hoeft daarvoor zelf niets te doen."
## regelset 0.10.2: melding aan de toetsers bij "Niet op deze manier"

- Bij een rode uitkomst krijgen de toetsers (bij rood beide: de AI governance & compliance officer en de architect
  Digitale Ontwikkeling) direct een melding ter informatie, met een link naar het advies. Dat geldt met en zonder
  alternatief (keuze IJK). Zonder alternatief krijgt Team Digitale Ontwikkeling daarnaast, zoals eerder, de
  contactmelding. Instelbaar met `melding_toetsers` bij de kleur.
## regelset 0.10.1: aanvullende vraag over beheer vervalt bij de beheervragen

- Worden de vragen over beheer en onderhoud gesteld, dan vervalt de aanvullende vraag "Beheer en verantwoordelijkheid"
  (proces zonder eigenaar): dezelfde informatie wordt niet twee keer gevraagd (keuze IJK). Instelbaar met
  `beheer.vervangt_rode_vlag`. In alle andere gevallen blijft de vraag zoals hij was.
## regelset 0.10.0: vragen over beheer en onderhoud

- Nieuw: vier vragen over beheer en onderhoud onder Gebruik en beheer (bron: sheet "Check 7 · Beheer, onderhoud en
  eigenaarschap"). Geen zevende check, maar een verdieping zoals de privacy- en AI-vragen.
- Alleen als Copilot workflows, HubBI, AI Flows of Claude Code in het advies staat (hoofdtool of aanvullende tool), of
  een tool buiten de toolbox; niet bij Experiment. De vragen over afstemming en vertrek alleen bij Teamgebruik en
  Organisatiebreed gebruik. Vraag 01 van de sheet is Gebruik en beheer zelf en wordt niet opnieuw gesteld.
- Per antwoord een maatregel (bij "Waar moet je rekening mee houden?" en als voorwaarde). "Nog onbekend" (beheerder) en
  "Nee" of "Nog niet te beoordelen" (onderhoud) maken de uitkomst minstens geel. Toetser: architect Digitale Ontwikkeling.
- "Applicatie" heet in de vragen "oplossing", zoals in de rest van de tool.
- TODO: valideren door toetsers (tools, maatregelen en kleuren zijn een voorstel).
## inlogpagina zonder welkom

- De inlogpagina toont alleen het inloggen; de welkomsttekst staat op het startscherm van een nieuw idee.
## gesprek: automatisch naar de nieuwe vraag

- Bij elke nieuwe vraag in het gesprek (fase 1 en 2) scrolt het scherm die vraag naar boven, net onder de stappenbalk.
## opmaak: startscherm

- De link "Hoe werkt de IJK Toolbox Coach?" staat op het startscherm direct onder het blok (in plaats van in de voet).
## teksten: welkomsttekst

- "In een kort gesprek ontdek je welke tool het beste bij jouw idee past."
## teksten: startscherm (tekst van IJK)

- Nieuwe teksten bij Fase 1 en Fase 2 en onder de knop; de link naar de uitleg onder de knop is weg (die staat al in de
  voet). Het blok staat verticaal in het midden van het scherm.
## opmaak: compacter

- Minder witruimte in de hele tool (stappenbalk, panelen, vragen, chat, knoppen, startscherm) en een lager tekstveld, zodat
  een vraag met de knop op een gewoon laptopscherm op 100% in beeld past. Geen wijziging in teksten of regels.
## teksten: startscherm bij een nieuw idee

- Een nieuw idee begint met een startscherm: de welkomsttekst met Buddy, "Zo werkt het" met de twee fases, en de knop
  "Start een gesprek met de IJK Toolbox Coach" (`welkom.fases_uitleg`, `start_knop`, `start_hint`). De melding over
  een onafgemaakt idee staat op het startscherm. Daarna volgen de stappenbalk en de eerste vraag.
- De stappenbalk blijft bovenin staan tijdens de vragen (vanaf tabletbreedte).
## teksten: de eerste vraag van de coach (tekst van IJK)

- "Vertel me over jouw idee!", met een nieuwe intro, het veld "Jouw idee" (was "Jouw use case") met drie regels
  hulptekst, en bij de chat "Heb je een vraag? Stel hem gerust!". De plaatshouder van de chat is "Typ hier je vraag…".
## teksten: "Welke tool past bij welke behoefte?" (tekst van IJK) en de zin over toestemming onder "Mijn advies"

- De inklapbare uitleg bij het tooladvies heeft de nieuwe tekst: tabel, de rol van iedere tool, hoe de coach kiest en
  de uitgangspunten (`tooladvies.behoeften_uitleg`, met eenvoudige opmaak). De algemene adviesregels staan hier niet
  meer; de coach gebruikt ze nog wel.
- "Of je deze tool voor jouw idee mag gebruiken … ontdek je in de volgende stap." staat onder "Mijn advies", na de
  introzin, en niet meer midden in de toolkaart.
## teksten: link "Hoe werkt de IJK Toolbox Coach?"

- De links naar de uitlegpagina (voet, chat, welkom) heten nu zoals de pagina.
## regelset 0.9.7 en teksten: "AI" in plaats van "de AI"

- Overal "AI" in plaats van "de AI" (en "de AI agent"), bijvoorbeeld "We beperken de informatie die AI verwerkt". Samenstellingen
  (de AI-coach), de rol (de AI governance & compliance officer), de AI Act en de AI Flows-add-on blijven. Alleen tekst.
## teksten: "Hoe werkt de IJK Toolbox Coach?" (tekst van IJK)

- Nieuwe titel, intro, stappen bij "Wie doet wat?", redenen, privacy en "Wat als de AI-coach niet beschikbaar is?".
  De demomelding staat onder de intro.
## teksten: indienen rondt af, "Jouw advies" boven de adviescard

- De knop "Aanvraag indienen voor toetsing" rondt het advies meteen af: je gaat door naar
  Mijn aanvragen. Onder de knop staat dat (`afronden.met_actie`). Geen aparte stap "Afronden" meer na indienen.
- "Jouw advies" en de intro staan boven de gekleurde kop, en vervangen in het gesprek "Hier is mijn advies voor jouw
  idee."
## tools 0.22

- Stap bij Eerst laten toetsen: "De verantwoordelijke toetser ontvangt een melding" (zonder "in Teams").
## teksten: "Achtergrond bij jouw advies" (tekst en opbouw van IJK)

- De achtergrond op de adviescard van de medewerker heeft vier delen: 1. Privacy en AI (uitkomst, uitleg en "Wat is
  meegenomen in de beoordeling?" in zinnen), 2. Techniek en beheer ("Wat moet je nog regelen?", met titel en uitleg),
  3. Jouw antwoorden (de zes checks met kleur, de aanvullende vragen per privacy en AI, de laatste controle) en
  4. Belangrijk om te weten. Teksten in `teksten.yaml` (`achtergrond`); de zinnen per antwoord zijn concepttekst
  (TODO: valideren). Toetsers zien hun beoordelingen zoals voorheen. Geen wijziging in de regels.
## regelset 0.9.6, tools 0.21 en teksten: de adviescard voor de medewerker (tekst van IJK)

- Kop: "Jouw advies", de intro, de uitkomst, "Geadviseerde tool: …" en per uitkomst wat die betekent.
- "Waarom dit advies?" met "Waarom <tool>?" (de uitleg van de tool, en dat die aansluit op je idee) en per uitkomst
  een eigen vraag, zoals "Waarom is toetsing nodig?", met de antwoorden die de doorslag gaven.
- "Hoe ga je verder?" (was "Zo pak je het aan"), met nieuwe stappen bij Eerst laten toetsen (tools 0.21).
- "Waar moet je rekening mee houden?" (was "Let op"): de keuze bij Gebruik en beheer, met een zin over wat je hebt
  aangegeven en wat je doet (regelset 0.9.6, alleen tekst).
- "Wie beoordeelt je aanvraag?" met wat de toetser beoordeelt; "Wanneer moet je opnieuw laten toetsen?" (was "Geldt
  dit advies nog?"); "Wat kun je nu doen?" (was "Wat nu?") met de nieuwe tekst en de melding dat de aanvraag nog niet
  is ingediend. Copilot workflows: nieuwe uitleg bij "Waarom". Geen wijziging in de regels.
## teksten: afronding zonder controle op afwijkingen; meer ruimte onder de vragen

- Na de laatste vraag alleen een afrondende boodschap: "Dat waren alle vragen, bedankt. Op basis van je antwoorden geef
  ik je nu mijn advies, volgens de vaste spelregels van IJK." De meldingen "Let op: bij … stelde ik … voor, jij koos …"
  zijn weg (gesprek en formulier); je antwoorden staan ook in het advies. Toetsers zien de afwijkingen nog wel
  (`gesprek.afwijking` vervalt; `toetsing.afwijking` blijft).
- Meer ruimte tussen een vraag en de antwoordknoppen, overal waar keuzes staan.
## teksten: zonder "Niet de tool bepaalt wat mag …"

- De zin "Niet de tool bepaalt wat mag, maar wat je ermee doet." staat nergens meer: niet in de voet van elke pagina,
  niet in de uitleg vóór fase 2 (formulier) en niet in de instructie aan de coach (`app.uitgangspunt` vervalt).
## Hergebruik: "Met welke gegevens ga je werken?" maar één keer

- Stelt de coach in fase 1 precies de vraag van een check (zoals "Met welke gegevens ga je werken?", met dezelfde
  antwoorden), dan geldt dat antwoord in fase 2 en wordt check 1 niet opnieuw gevraagd (REUSE). In het gesprek staat
  het als beantwoord, met Wijzig. Met een eigen antwoord ("Iets anders") wordt het niet hergebruikt. De oefencoach
  stelt de vraag nu met de antwoorden van check 1 (zonder "Alleen testdata"). Geen wijziging in de regels.
## regelset 0.9.5: vragen en antwoorden in fase 2 verbeterd (tekst van IJK)

- Alle vragen, antwoorden en uitleg in fase 2 in de verwoording van IJK. Alleen teksten en namen zijn veranderd; de
  ids, kleuren, beslisregels, toetsers en wanneer een vraag verschijnt (of automatisch wordt ingevuld) niet.
  TODO: valideren door toetsers.
- Nieuwe namen van checks: Gegevens (was Data), Zelfstandigheid (was Autonomie), Gevolgen (was Impact) en Gebruik en
  beheer (was Afhankelijkheid). Systemen en Gebruikers blijven.
- Antwoorden met een korte naam en een uitleg achter het "i"-knopje, bijvoorbeeld "Openbare informatie" (informatie
  die iedereen mag bekijken). Bij Gevolgen heeft elk antwoord per deelvraag een eigen uitleg (`voorbeelden`, nu ook
  zichtbaar in de wizard).
- Privacy- en AI-vragen: kortere vragen met een voorbeeld als uitleg; die uitleg staat nu ook in het gesprek
  (`gesprek.uitleg_bij`).
- Aanvullende vragen heten nu "Laatste controle · Belangrijke aandachtspunten", met per vraag een titel (nieuw veld
  `titel`): Accounts en wachtwoorden, Besluiten door AI, Toegang voor anderen, Beheer en verantwoordelijkheid. Bij
  Accounts en wachtwoorden blijft de zin dat Copilot workflows op je eigen account niet meetellen.
## regelset 0.9.4: uitkomst "Eerst laten toetsen"

- De oranje uitkomst heet nu "Eerst laten toetsen" (was "Eerst toetsen"), overal: adviescard, uitleg, toetsing,
  Mijn aanvragen en de toelichting. Alleen de naam is veranderd; de beslisregels, toetsers en vervolgactie niet.
  TODO: valideren door toetsers (naamswijziging).
## teksten: uitleg over fase 2 in het gesprek

- Kop "Hoe werkt fase 2?" (was "Hoe gaat fase 2 in zijn werk?") en nieuwe teksten van IJK bij de intro, "Hoe werkt
  het?", de vier adviezen en "Wat moet je verder weten?" (nu als opsomming). De namen van de uitkomsten (met kleur)
  komen uit de regelset. Geen wijziging in de regels.
## teksten: nieuwe namen van de fases

- "Fase 1 · Welke tool past bij mijn idee?" (was "Welke tool past?") en "Fase 2 · Kan en mag ik hiermee aan de slag?"
  (was "Mag ik dit doen?"): in de stappenbalk, de uitleg vóór fase 2 en het overzicht voor toetsers. De naam van stap 2
  ("Welke tool past?") blijft. Geen wijziging in de regels.
## tools 0.20: Microsoft 365 Copilot, wanneer minder geschikt

- "Voor taken die volledig automatisch en herhaaldelijk moeten worden uitgevoerd, of waarvoor een directe koppeling
  met AFAS nodig is." (tekst van IJK). Geen wijziging in de regels.
## adviesregels 1.1: automatiseren binnen Microsoft 365 → Copilot workflows

- Aanleiding: "Ik wil het transcriberen van Teams-vergaderingen automatiseren" gaf Microsoft 365 Copilot. De
  oefencoach herkende "automatiseren" niet, en bij een gelijke stand won Microsoft 365 Copilot.
- Trefwoord "automatiser" bij de toepassingen van Copilot workflows (automatiseren, automatisering).
- Nieuwe voorkeursregel: bij een terugkerende taak of automatisering binnen Microsoft 365 gaat Copilot workflows vóór
  Microsoft 365 Copilot (stap 2 van de adviesvolgorde). Microsoft 365 Copilot blijft voor het eigen kenniswerk.
## tools 0.19 en teksten: één vaste opbouw voor de toolkaart

- Elke toolkaart (alle tools) heeft dezelfde opbouw: 1. naam, logo en korte omschrijving; 2. Waarom deze tool?;
  3. Wanneer is deze tool minder geschikt?; 4. de melding dat je in de volgende stap ontdekt of en onder welke
  voorwaarden je de tool mag gebruiken; 5. beheer en licenties (ondergeschikt; zonder beheer: "nog niet
  vastgesteld"); 6. Spelregels voor <tool> met drie kolommen: Wat kun je ermee?, Wanneer moet je extra opletten? en
  Wat zijn de belangrijkste spelregels? (uit `spelregels/*.yaml`; een lege lijst staat er als "nog geen spelregels").
- Weg: "Dit adviseer ik" met "Wat je wilt bereiken", de reden over hoe vaak en door wie, en "Dit is nog geen
  toestemming …".
- tools 0.19: per tool `uitleg.kort` (korte omschrijving); "minder geschikt" begint met "Voor …" of "Om …";
  Microsoft 365 Copilot: nieuwe tekst bij minder geschikt en bij de licentie, en de spelregels in de verwoording van
  IJK. De kopjes van de spelregels zijn ook in het beheerscherm de nieuwe. Geen wijziging in de regels of checks.
## tools 0.18: antwoorden bij gebruik en ervaring anders verwoord

- Gebruik: "door" in plaats van "voor" (bijvoorbeeld "Regelmatig, door mijn team"), passend bij de vraag "Hoe vaak en
  door wie wordt jouw oplossing gebruikt?".
- Ervaring: "Nog geen ervaring: Ik heb nog nooit iets gebouwd of geautomatiseerd.", "Een beetje ervaring: Ik heb
  weleens een prompt, formule of eenvoudige automatisering gemaakt.", "Redelijk wat ervaring: Ik maak zelf workflows,
  automatiseringen of rapportages." en "Veel ervaring: Ik ontwikkel zelf applicaties of schrijf code." Daarnaast blijft
  "Iets anders" met een eigen antwoord. De niveaus (Starter t/m Expert) en de ondersteuning zijn niet veranderd.
## tools 0.17: vraag over gebruik anders verwoord

- "Hoe vaak gebruik je het, en voor wie?" is nu "Hoe vaak en door wie wordt jouw oplossing gebruikt?". In de
  antwoordoptie staat "relaties" in plaats van "mensen": "Regelmatig, ook voor klanten of relaties buiten IJK". De
  regels zijn niet veranderd.
## tools 0.16: vraag over het resultaat anders verwoord

- De vraag bij het punt "Wat het oplevert" luidt nu "Wat wordt met jouw use case gegenereerd of opgeleverd?" (was
  "Wat heb je als het klaar is?"). De antwoordopties en de regels zijn niet veranderd.
## teksten: geen "Wat ik al weet" meer

- Het lijstje "Dit wil ik weten voordat ik een tool adviseer" (wat al bekend is en wat nog komt) is overal weg: het
  leidde te veel af. De vragen zelf en welke vragen komen, zijn niet veranderd. De teksten `fase1.weten_titel`,
  `bekend_beschrijving`, `bekend_antwoord` en `open` vervallen.
- Boven de eerste vraag: "Voordat ik je adviseer welke tool of tools je het beste kunt gebruiken voor jouw use case,
  stel ik je eerst graag wat verkennende vragen." (was "Eerst nog een paar vragen.").
## teksten: Buddy, de mascotte van de coach

- Buddy staat bij de welkomsttekst (startpagina en bovenaan een nieuw idee), bovenaan "Hoe werkt de coach?" en als
  rond hoofdje naast "Coach" bij elk bericht van de coach (gesprek en chat). Nieuw: `welkom.buddy_alt`. Geen
  wijziging in de regels.
## teksten: welkomsttekst op de startpagina

- Nieuw: `welkom` in `teksten.yaml`. De startpagina (inloggen) begint met "Welkom bij de IJK Toolbox Coach" en twee
  korte alinea's over wat de coach is en waar hij voor dient; daarna het uitgangspunt, de link naar "Hoe werkt de
  coach?" en het inloggen. Ook in de demo. Geen wijziging in de regels.
- Dezelfde welkomsttekst (compact) staat bovenaan een nieuw idee in de wizard, tot je je use case verstuurt: wie al
  is ingelogd, komt direct in de wizard en ziet de inlogpagina niet. De eerste zin van de coach ("Ik zoek een passende tool …") is daarom weg
  (dubbel met de welkomsttekst).
- Welkomsttekst uitgebreid (zelf innoveren, en tegelijk veilig en verantwoord omgaan met technologie en gegevens) en
  opvallender (vlak met een groene rand, grotere titel). "Niet de tool bepaalt wat mag …" staat er niet meer onder. Daarna de tekst van IJK zelf overgenomen
  ("Binnen IJK moedigen we je aan …").
## tools 0.15 en teksten: korter ("less is more")

- Alle teksten in `teksten.yaml` nagelopen en ingekort zonder de inhoud te veranderen: dubbelingen, herhalingen en
  uitleg die al uit de knop of de kop blijkt zijn weg (onder meer de uitleg vóór fase 2, "Wat nu?", privacy en AI,
  toetsing, beheer en "Hoe werkt de coach?"). In "Hoe werkt de coach?" zijn "Uitleg bij het advies" en "Vragen
  tussendoor" samengevoegd, en verouderde zinnen ("hooguit twee vragen", "om een andere tool vragen") aangepast.
- Mijn aanvragen: de zin "Je eerdere adviezen blijven hier staan …" en de melding "Klaar. Je advies … is afgerond"
  zijn weg (`mijn_aanvragen_bewaard` en `afronden.bevestiging` vervallen).
- tools 0.15: de opmerkingen bij ervaring, de stap bij de opstartsessie en de eerste stap bij Microsoft 365 Copilot
  korter. Geen wijziging in de regels, vragen of antwoordopties.
## tools 0.14: "Wat ik al weet" in gewone zinnen

- De punten die de coach minimaal wil weten vóór het tooladvies hebben begrijpelijke namen: "Wat de oplossing moet
  doen", "Waar je gegevens staan", "Wat het oplevert", "Hoe vaak je het gebruikt, en voor wie" en "Hoeveel ervaring je
  hebt met bouwen of automatiseren" (was: Taak, Omgeving, Resultaat, Frequentie en gebruikers, Ervaring).
- Titel "Dit wil ik weten voordat ik een tool adviseer" (was "Wat ik al weet"); per punt staat erbij waar het
  vandaan komt: "weet ik uit je use case", "weet ik uit je antwoord" of "vraag ik nog". Onder elkaar in plaats van op
  één regel. Geen wijziging in de vragen of de regels.

## regelset 0.9.3, tools 0.13 en teksten: feedback van de AI governance & compliance officer

Aanleiding: test met vijf scenario's (T01–T05, december 2026). De beslisregels (kleuren, toetsers, signalen) zijn
niet veranderd. TODO: valideren door toetsers en Team DO

- **Vaag doel eerst concreet maken** (T02). Nieuw in `tools.yaml`: `te_vaag` (korter dan 15 woorden en geen taak of
  resultaat te herkennen). Dan vraagt de coach om een concreet werkdoel, met een voorbeeld, nog vóór de vragen.
  De intro en de hulptekst bij de beschrijving vragen om een concrete taak.
- **"Iets anders" zonder eigen antwoord** geeft nu de melding wat je moet doen (was: "Kies een antwoord").
- **Tooladvies is geen toestemming.** Bij het tooladvies: "Deze tool past mogelijk bij je doel. Dat is nog geen
  toestemming; de zes checks bepalen wat je ermee mag doen."
- **Extern gebruik** is een antwoord bij "Hoe vaak gebruik je het, en voor wie?".
- **Data: Intern** zegt nu dat je bij namen van collega's (notulen, actielijst) ook Persoonsgegevens kiest.
- **Systemen: lezen of koppelen?** Nieuwe hulptekst: alleen ophalen (ook via een koppeling) is Lezen; gegevens in een
  ander systeem zetten of wijzigen is Koppelen of Schrijven. Aparte vragen (welke systemen, terugschrijven,
  automatisch of na bevestiging) zijn een wijziging van de check: voorgelegd aan de toetsers.
- **Impact op de adviescard.** Bij "Waarom deze uitkomst" staat wat het gekozen niveau betekent, bijvoorbeeld "Groot
  bij Beschikbaarheid betekent: een kritisch IJK-proces of de dienstverlening aan klanten valt langdurig uit."
- **Let op voluit.** Nieuw bij de antwoorden van Afhankelijkheid: `let_op` (bijvoorbeeld "Schrijf op hoe je oplossing
  werkt en laat de beveiliging controleren…" in plaats van "+ documentatie, security").
- **Begeleiding dringender** (T03). Vraagt de tool meer ervaring dan je hebt en is meebouwen nodig (Claude Code, Azure
  OpenAI), dan is "Begeleiding aanvragen" de hoofdknop, verdwijnt de knop voor de licentie en de licentiestap.
- **Microsoft 365 Copilot**: eerst Copilot Chat in het gewone account; de uitgebreide licentie met akkoord van je
  leidinggevende (T01, T02). TODO: valideren door ICT
- **Opnieuw laten beoordelen en productie.** Op de adviescard: "Geldt dit advies nog?" (doel ruimer, andere gegevens,
  meer gebruikers: "Er is iets veranderd"; uitproberen is geen vrijgave voor productie).
- **Eerst toetsen: nog niet ingediend.** Op de adviescard en bij Mijn aanvragen staat dat de toetsers de aanvraag pas
  zien na "Aanvraag indienen voor toetsing". Bij Mijn aanvragen: eerdere adviezen blijven bewaard (T05).
- **Afwijkingen van het voorstel van de coach** (T04). Kiest de medewerker minder risico dan de coach voorstelde
  (zekerheid hoog of middel), dan vraagt de coach aan het eind of dat klopt, en ziet de toetser het.
- **Toetser: waarom krijg jij deze aanvraag?** Per rol de antwoorden en beoordelingen die bij die rol horen, en wat we
  vragen. Het overzicht zegt welke aanvragen bij de toetsers komen (Eerst toetsen na indienen; Niet op deze manier
  ter informatie).
- **Oefencoach** herkent inzetbaarheid, gezondheid en ziekte als persoonsgegevens, en fictieve gegevens als testdata.
- **Onafgemaakt idee**: de knop heet "Stop met dat idee en begin opnieuw".

## tools 0.12: teksten voor de medewerker bij het tooladvies

Aanleiding: bij "Waarom Claude Code" stond een instructie voor de coach ("Maak onderscheid tussen de ontwikkeltool en
het AI-model…"). De adviesregels zijn instructies voor de coach en komen niet meer letterlijk in beeld.

- **Nieuw per tool: `uitleg`** met `waarom` (waar de tool voor bedoeld is) en `niet_geschikt_voor`. Die teksten
  gebruikt de oefencoach voor de redenen, "Niet geschikt voor" en waarom een alternatief afvalt. Op de adviescard
  staat bij een ouder advies zonder redenen ook deze uitleg. TODO: valideren door Team DO
- **Prompt (Hermes)**: neem de adviesregels nooit letterlijk over; schrijf voor de medewerker, in de jij-vorm.
- De adviesregels zelf (en de toolkeuze) zijn niet veranderd.

## regelset 0.9.2 en tools 0.11: concreet bij Niet op deze manier

Aanleiding: feedback op versie 0.2. De beslisregels zijn niet veranderd (Ja op een aanvullende vraag blijft altijd
Niet op deze manier).

- **Stappen per aanvullende vraag.** Nieuw in `regelset.yaml`: `aanpak` bij de aanvullende vragen met een alternatief.
  Bij Ja staan die stappen onder "Zo pak je het aan" (bijvoorbeeld bij een IJK-proces zonder eigenaar: wie eigenaar
  wordt en wat die doet, wie het beheer overneemt, wat je vastlegt, en draaien op een IJK-omgeving), met als laatste
  stap: is dit geregeld, doorloop de wizard dan opnieuw. Het alternatief zelf staat erboven ("Zo kan het wel:"). De
  stap "Kies voor de aanpak hierboven" (verwees naar niets) is weg uit `tools.yaml`. TODO: valideren door toetsers
- **Waarom deze uitkomst** noemt bij Ja op een aanvullende vraag de vraag en dat de uitkomst dan altijd Niet op deze
  manier is.
- **Je antwoorden**: ook bij de aanvullende vragen staat nu de kleur (Ja = rood, Weet ik niet zeker = oranje), net als
  bij de checks.

## tools 0.10 en teksten: versie 0.2 na de eerste test (eerst genoeg weten, wat-waarom-hoe, korte teksten)

Aanleiding: feedback van collega's op de eerste test. De regelset (checks, beslisregels, privacy en AI) is niet
veranderd: versie 0.9.1 blijft. Ervaring verandert de kleur nooit. TODO: valideren door Team DO en de toetsers.

- **Eerst genoeg weten, dan pas tooladvies.** Nieuw in `tools.yaml`: `minimum_info` met vijf punten (taak, omgeving,
  resultaat, hoe vaak en voor wie, ervaring). Wat de beschrijving al zegt, wordt niet gevraagd; de rest vraagt de
  wizard één voor één (in het gesprek) en die vragen zijn verplicht. Naast de vraag staat "Wat ik al weet". De
  oefencoach vraagt niet meer zelf wie de oplossing gebruikt (dat zit nu in de minimale informatie).
- **Ervaring en ondersteuning.** Nieuw in `tools.yaml`: `ervaring` met vier niveaus (Starter, Basis, Gevorderd,
  Expert), de ondersteuning per niveau (meebouwen, opstartsessie, check-in, geen) en per tool het niveau waarmee je
  zonder extra begeleiding start (Claude Code: gevorderd; Azure OpenAI: expert; HubBI: basis). Lager? Dan zegt het
  tooladvies dat het alleen met begeleiding kan, en de adviescard toont "Begeleiding aanvragen" (e-mail aan Team DO).
- **Tooladvies met redenen.** 2 of 3 redenen die naar de antwoorden verwijzen en waar de tool niet geschikt voor is
  (uit de uitsluitingsregels). De ervaring telt niet mee voor de toolkeuze zelf.
- **Adviescard: wat, waarom, hoe.** Kop met uitkomst en tool; "Waarom dit advies?" (tool en uitkomst); "Zo pak je het
  aan" met 3 tot 5 concrete stappen uit `aanpak` in `tools.yaml` (per tool, voorwaarden als stappen, per uitkomst, en
  de ondersteuning); "Let op" met maximaal drie risico's en wat je doet; de rest ingeklapt onder "Achtergrond". "Bekijk
  hieronder hoe het wel kan" zonder inhoud is weg. Toetsers en beheerders zien de kaart zoals voorheen.
- **Korte teksten zonder opvulling.** Nieuw in `teksten.yaml`: `schrijfregels` (maximaal 2 zinnen en 35 woorden,
  verboden openingen en afsluiters). De webapp haalt verboden openingen en afsluiters uit antwoorden van de coach; de
  prompts zijn aangescherpt; teksten in het gesprek zijn ingekort.
- **Toetsers geven een advies.** "Advies en/of besluit" heet nu "Advies" (titel, knop en meldingen).

## adviesregels 1.0 en tools 0.9: beheerbare adviesregels voor het tooladvies

- Nieuw: `adviesregels.yaml` (versie 1.0) met de positionering van de IJK Digitale Toolbox (nov. 2026): per tool de
  hoofdrol, toepassingen, voorkeurs-, uitsluitings- en combinatieregels, adviesregels en voorwaarden, plus de
  adviesvolgorde (richtinggevend, geen harde beslisboom) en voorbeelden. Een beheerder kan ze in het beheerscherm
  wijzigen, aanvullen, (de)activeren, verwijderen en terugzetten (database, met historie); het advies bewaart de
  versie (`1.0+b<aantal wijzigingen>`). TODO: valideren door toetsers.
- Het tooladvies is nu één hoofdtool met waar relevant aanvullende tools en hun rol, wat de medewerker wil bereiken
  en de afgewogen alternatieven. De toolkeuze is uitdrukkelijk geen toestemming; de checks blijven gelden.
- tools 0.9: per tool `categorie` en `rol` (ontwikkeltool, assistent voor de medewerker, automatiseringsplatform,
  flow editor, AI-model en capability). De omschrijvingen, `keuzehints` en `coach_instructies` zijn verhuisd naar
  de adviesregels (zelfde inhoud, nu beheerbaar): HubBI bij voorkeur voor gegevens van klantmedewerkers, Copilot
  workflows niet buiten Microsoft 365, Azure OpenAI als voorkeursmodellen, licentie Copilot for Microsoft 365, geen n8n.
- AI Flows is de flow editor binnen HubBI en kan ook zonder AI: geen `ai: true` meer en niet meer als losse hoofdtool
  (uitsluiting "nooit als hoofdtool"; wel aanvullend bij HubBI). Behoefte "AI als bouwsteen in een proces" wijst naar
  HubBI of Copilot workflows. Een aanvullende tool met AI (Azure OpenAI) zet de AI-vraag vooraf op Ja.
- Geen wijziging in de regelset (checks, beslisregels, privacy en AI): versie 0.9.1 blijft.

## teksten: stap 3 als gesprek (geen nieuwe regelset)

- Nieuwe teksten onder `gesprek` in `teksten.yaml` voor de checks als gesprek (één vraag tegelijk). De vragen,
  antwoorden en beslisregels zijn niet veranderd; daarom geen nieuw versienummer. TODO: valideren (concepttekst).
- Gesprek: in de chatvelden staat "Typ hier je vraag".
- Toetsers: "Jouw advies en/of besluit" in plaats van "Jouw besluit" bij het besluitformulier, met de titel
  "Advies en/of besluit" (was "Besluit"), de knop "Advies en/of besluit vastleggen" en de meldingen erbij.
- Toetsers en beheerders: bij de privacy- en AI-beoordeling "(antwoord van de medewerker)" in plaats van "(jouw antwoord)".
- Toetsers en beheerders: kleurlabels bij de antwoorden op de checks in "Alle vragen en antwoorden"; de tabel
  "Antwoorden" op de kaart is daar weg (dubbel).
- Toetsers en beheerders, aanvraag: kop "Use case: …", "Waarom deze kleur?" in zinnen, titel "Aandachtspunten voor
  de toetsing", "Wat moet de use case-eigenaar (extra) regelen?", zonder uitleg over de coach en de disclaimer;
  het overzicht met alle vragen en antwoorden onderaan.
- Toetsers en beheerders: overzicht "Alle vragen en antwoorden" met de herkomst per antwoord (teksten `overzicht`).
  Het advies bewaart daarvoor de voorstellen van de coach (migratie 006). Geen wijziging in de regels.
- Overal "je use case" in plaats van "je beschrijving" (coach, uitleg, Hoe werkt de coach?); bij de toetsers
  "Use case van de medewerker".
- Mijn aanvragen, advies bekijken: kop "Jouw use case" (was "Jouw beschrijving").
- Gesprek: geen knoppen "Toon als formulier" en "Toon alle vragen op één pagina" meer.
- Gesprek: geen automatische uitleg van de coach onder de adviescard (herhaalde de kaart); de chat blijft. In het
  formulier komt de uitleg nog in het chatvenster.
- Adviescard voor de medewerker compacter: privacy en AI als korte regel; de toelichting, je antwoorden en de
  disclaimer onder "Meer over dit advies" (ingeklapt). In het gesprek niet nog eens "Deze kleur volgt uit de vaste
  spelregels …". Toetsers en beheerders zien de kaart volledig.
- "Wat moet je extra regelen?" staat niet meer bij de vraag (gesprek en formulier), maar op de adviescard, alleen voor
  het gekozen antwoord. Geen nieuwe regels: dezelfde teksten (`extra_regelen` in de regelset).
- Gesprek: geen zinnen meer over waarom een vraag komt ("Je gaf aan dat je persoonsgegevens gebruikt. Daarom …",
  de inleidingen bij de privacy- en AI-vragen). Uitleg met een definitie of voorbeeld blijft bij de vragen in
  `gesprek.uitleg_bij`. Het formulier en de regelset zijn niet veranderd.
- Gesprek: geen "Wat bedoel je hiermee?" meer bij de vragen; de i bij een antwoord legt het uit, en anders vraag je
  het de coach (die krijgt de uitleg bij de vraag mee).
- Gesprek: geen zinnen meer over het voorstel van de coach ("Op basis van je beschrijving denk ik: …", twijfel); het
  voorgestelde antwoord staat alleen vooraf gekozen bij de antwoorden. De knop heet altijd "Volgende".
- Gesprek, uitleg vóór fase 2: nieuwe tekst van IJK (`gesprek.fase2`): intro, "Hoe werkt het?", "Wat gebeurt er
  daarna?" per uitkomst, "Wat is verder goed om te weten?" en de knop "Vervolg de vragen". De lijst met de zes checks
  staat niet meer in deze uitleg (wel in het formulier). Bij *Direct aan de slag*: "…dan kun je met één klik een
  aanvraag versturen" (de medewerker verstuurt de aanvraag zelf).
- Vragen van de coach: zonder de zin "Beantwoorden is niet verplicht…" (gesprek en formulier); in de oefencoach heet
  de optie nu "Persoonsgegevens".
- Gesprek, tooladvies: "Op basis van wat je vertelt, past deze tool het best bij jouw use case:" en geen knop
  "Stel een andere tool voor" (wel "Zelf een tool kiezen" en de chat).
- Formulier, "Wat wil je bereiken?": ook "Jouw use case" en de instructie "welke uitdaging … zonder al meteen aan een tool te denken".
- Gesprek, "Wat wil je bereiken?": nieuwe introductie van de IJK Toolbox Coach (twee alinea's), veld "Jouw use case".
- Gesprek, adviescard: bij elke uitkomst "Heb jij nog een aanvullende vraag? Stel deze hieronder dan gerust!".
- Melding "Je hebt nog een onafgemaakt idee": ook een knop "Verwijder dat idee" (met bevestiging).
- Gesprek, adviescard: geen knop "Vraag stellen" (het chatveld staat eronder); bij *Eerst toetsen* de tekst "Laat je
  idee eerst toetsen. Je aanvraag gaat naar de juiste toetser(s). Zij krijgen hier een melding van. Heb jij nog een
  aanvullende vraag? Stel deze hieronder dan gerust!" (`gesprek.vervolgactie_uitleg`).
- Gesprek: geen "berekenen" meer in de zinnen van de coach ("Dan zoek ik met de vaste spelregels van IJK uit welk
  advies bij je antwoorden past", "Het volgt uit de vaste spelregels van IJK; de uitkomst bepaal ik niet zelf").
- In het gesprek praat de coach zelf (ik-vorm): "Ik heb nog een vraag", "Ik zoek een passende tool voor je…",
  "Dit adviseer ik", "Vraag het mij", de uitleg over fase 2 en de adviescard ("niet door mij"). Nieuwe teksten onder
  `gesprek`; het formulier en de uitlegpagina "Hoe werkt de coach?" blijven ongewijzigd.
- Teksten voor het advies in het gesprek (`advies_intro`, `terugkijken`, `chat_label_advies`, `chat_plaatshouder_advies`).
- Teksten voor stap 1 en het tooladvies als gesprek (`naar_formulier`, `fase1_intro`, `fase1_vraag`, `kop_*`,
  `beschrijving_hulp`, `leest`, `verduidelijking_intro`, `niet_beantwoord`, `tooladvies_intro`, `tool_vraag`).
- Teksten voor de chat in het gesprek (`chat_label`, `chat_label_klaar`, `chat_plaatshouder`, `chat_stuur`, `denkt`,
  `eerdere_berichten`). Ook geen nieuwe regelset.

## tools 0.8 en mailsjablonen (concept)

- Nieuwe standaardtekst van de aanvraagmail (`aanvraag_mail`): "Hallo collega's, Via deze mail wil ik graag een
  licentie aanvragen voor de {licentie}. Met vriendelijke groet, {naam}". Onderwerp blijft
  "Aanvraag licentie {tool} - {naam}".
- `beheer.licentienaam` per tool in `tools.yaml` ({licentie}): Copilot for MS365 licentie (Microsoft 365 Copilot en
  Copilot workflows), HubBI-licentie, AI Flows-add-on voor HubBI, Claude Code-licentie.
- Mailsjablonen per tool aanpasbaar door een beheerder in het beheerscherm (database, migratie 007, audit-log);
  "Standaard herstellen" zet het terug naar `aanvraag_mail`. Keuze IJK: de mailsjablonen zijn geen beslisinhoud
  en mogen daarom buiten Git worden aangepast. Geen wijziging in de regels. Per tool inklapbaar in het beheerscherm.

## teksten: e-mail bij de licentieaanvraag

- "Account aanvragen voor …" opent een e-mail in het mailprogramma (Outlook) aan de beheerder van de tool, met het
  onderwerp "Aanvraag licentie <tool> - <naam>" en een korte tekst (`aanvraag_mail`). Na de aanvraag: link om de mail
  opnieuw te openen. Geen nieuwe regels.

## tools 0.7 (concept)

- Per tool het beheer en het aanvraagadres (`beheer` in `tools.yaml`):
  - Microsoft 365 Copilot en Copilot workflows: ICT Driessen Groep, ict@driessengroep.nl. Met de uitgebreide licentie
    Copilot for Microsoft 365 heb je ook Copilot workflows.
  - HubBI en AI Flows (add-on binnen HubBI): HR tech (IJK), info@hubbi.nl. TODO: definitief adres bevestigen.
  - Claude Code: Team Digitale Ontwikkeling, digitaleontwikkeling@ijk.nl.
  - Azure OpenAI: beheer nog te bepalen (TODO).
- Microsoft Azure OpenAI (zelf gehoste modellen in de Azure-tenant van IJK) als voorkeurs-AI-modellen: standaard in
  AI Flows; Copilot workflows gebruikt de modellen van Copilot (ook GPT-modellen van OpenAI via de Microsoft 365-tenant).
  In de omschrijvingen en de keuzehulp (ook voor de coach).
- De accountaanvraag (webhook) bevat `tool.beheer` (naam en e-mail); de flow mailt de aanvraag naar dat adres. De
  medewerker ziet bij het tooladvies en op de adviescard waar de aanvraag naartoe gaat. Geen wijziging in de regels.

## regelset 0.9.1 (concept)

- Afhankelijkheid = Experiment: geen tekst meer bij "Wat moet je extra regelen?" (was "Niets extra's."). Op de
  adviescard staat dat onderdeel bij een experiment dus niet. Geen nieuwe of gewijzigde beslisregel; de uitkomst
  verandert niet.

## regelset 0.9 (concept)

- Aanvullende vragen hebben nu ook "Weet ik niet zeker" (keuze IJK). Twijfel geeft minstens *Eerst toetsen* en beide
  toetsers kijken mee (`rode_vlag_onzeker`); "Waarom deze kleur?" noemt de vraag ("Niet zeker bij: …").
  Een "ja" elders blijft rood; twijfel bij een vraag die niet gesteld wordt, telt niet.
  TODO: valideren door toetsers.

## regelset 0.8.1 (concept)

- Extra vraag "Gaat het om bijzondere persoonsgegevens?" heeft nu ook "Weet ik niet zeker" (`onzeker_mogelijk`).
  Telt bij de privacy-telling als indicator, net als bij de andere privacyvragen. Geen nieuwe beslisregel.

## regelset 0.8 en tools 0.6 (concept)

Privacy (pre-DPIA) en AI-risico geïntegreerd in de checks. Keuzes B1–B8 in `docs/analyse-privacy-ai.md` (akkoord
gebruiker). TODO: valideren door de AI governance & compliance officer.

- Data: nieuwe optie "Weet ik niet zeker" (oranje; start de privacyvragen) (B1).
- Nieuwe vraag bij Autonomie: "Gebruikt je oplossing AI?" (B3). Staat vooraf op "Ja" bij tools met `ai: true`
  (Microsoft 365 Copilot, AI Flows, Azure OpenAI).
- Verdiepingsvragen onder de check waar ze bij horen, alleen als ze nodig zijn en niet uit eerdere antwoorden volgen.
- **Privacy**: telling van 8 indicatoren ("ja" en "weet ik niet" tellen). 0–1: geen volledige DPIA; 2: waarschijnlijk;
  ≥3: verplicht. Waarschijnlijk of verplicht → minstens *Eerst toetsen* + compliance officer (B4).
  **Vervangt het DPIA-signaal** (B2). Gevolgen: de regel "Vertrouwelijkheid Serieus/Groot → altijd DPIA" vervalt
  (zonder persoonsgegevens geen DPIA; de uitkomst blijft oranje/rood via Impact); scenario 4 heeft nu 2 indicatoren
  nodig voor het DPIA-signaal.
- **AI-risico**: 8 regels uit de opdracht; Hoog > Beperkt > Laag, alleen omhoog. Hoog → minstens *Eerst toetsen* +
  compliance officer; Beperkt → minstens *Aan de slag met voorwaarden*, met de voorwaarde bij het antwoord (B4).
  **Vervangt het AI Act-signaal**. Gevolgen: Handelen zonder AI geeft geen AI-beoordeling meer (scenario 5, B3);
  "AI adviseert over mensen" alleen is niet meer automatisch *Eerst toetsen* (dat hangt nu af van de AI-antwoorden).
- De extra vraag "Gaat het advies over mensen?" is opgegaan in de AI-vraag "Raakt wat de AI doet de rechten,
  plichten of kansen van mensen?".
- Aanvullende vraag "AI beslist zelfstandig over mensen" alleen bij Autonomie = Beslissen; anders "nee" (B7).
- Vragen over betrokkenen (domein, discriminatie, herziening, toezicht) alleen als de AI mensen raakt (B5);
  domein met "Iets anders" (B6).

## tools 0.5 (concept)

- Logo's bij alle zes tools (`icoon`, uit de toolbox-sheet "Onze huidige digitale toolbox (2026)"); alleen het
  beeldmerk, want de naam staat er al naast. Bij Azure OpenAI de beeldmerken van Azure en OpenAI samen.
  Geen wijziging in de uitkomsten.

## regelset 0.7 (concept)

- Nieuw: in stap 2 kan de medewerker kiezen voor "Een andere tool (nog niet in de IJK Toolbox)", met de naam en
  eventueel een link. De zes checks en de aanvullende vragen gelden gewoon (rood blijft mogelijk), maar de uitkomst
  is minstens "Eerst toetsen" en de aanvraag gaat altijd naar beide toetsers (`tool_buiten_toolbox`, keuze IJK).
  TODO: valideren door toetsers.
- Aanvullende vraag "Gebruik je een tool die IJK niet heeft goedgekeurd?" vervallen: die route loopt nu via stap 2.
  De overige aanvullende vragen zijn hernummerd (1 t/m 4).
- Aanvullende vraag over persoonlijke inlog concreter: "Log je met je eigen account in op een systeem buiten
  Microsoft 365 (bijvoorbeeld een HubBI-flow met jouw AFAS-inlog), of zet je wachtwoorden of API-keys in de code?"

## regelset 0.6 (concept)

- Toelichting per keuzemogelijkheid bij de checks (achter een "i"-knopje). Conceptteksten, deels uit de opdracht
  (definitie persoonsgegevens, voorwaarde bij Lezen), verder geformuleerd door de bouwer.
  TODO: valideren door toetsers. Geen wijziging in de uitkomsten.
- De voorbeelden bij de keuzes van Impact (B, I, V) worden niet meer in de wizard getoond (verwarrend, sluiten vaak
  niet aan op de use case). Ze blijven in de regelset als achtergrond voor de coach.
- Hulptekst bij Afhankelijkheid ("Hoe vaster de oplossing onderdeel wordt van het werk, …") verwijderd.

## tools 0.4 (concept)

- "IJK gebruikt geen n8n" staat niet meer in de keuzehulp in de wizard, alleen nog in de instructies voor de coach
  (`coach_instructies`).

## regelset 0.5 (concept)

- Een AI Act-signaal maakt de uitkomst minstens "Eerst toetsen" (oranje), zodat de compliance officer altijd
  meekijkt, ook als alle checks groen of geel zijn (keuze IJK). Instelbaar met `ai_act.minimale_uitkomst`.
  TODO: valideren door toetsers.

## regelset 0.4 en tools 0.3 (concept)

Bijgewerkt naar de opdracht op basis van de presentatie "Verantwoord innoveren en ontwikkelen met de IJK Toolbox coach" (nov. 2026).

- Tooladvies: nieuwe behoeften (taak in Microsoft 365 automatiseren → Copilot workflows; verbinden → HubBI),
  toelichting voor de coach; IJK gebruikt geen n8n.
- Spelregels van alle zes tools letterlijk uit de presentatie (geen placeholders meer voor Copilot workflows).
- Check 5 Impact in drie deelvragen: Beschikbaarheid, Integriteit, Vertrouwelijkheid (hoogste telt), met voorbeelden.
  TODO: afstemmen op de BIV-definities uit het IJK-risicomanagementproces.
- Check 6 Afhankelijkheid: nieuwe vraag en labels, met "Wat moet je extra regelen?".
- Hulpteksten per check (definitie persoonsgegevens en testdata, reflectievraag bij Autonomie, enz.).
- Rode vlag 5 (IJK-proces op een persoonlijke oplossing zonder eigenaar of beheer); uitzondering bij vlag 2 voor
  Copilot workflows; alternatieven uit de presentatie. Vlag 3 heeft geen alternatief.
- Het zelfbedachte alternatief bij Impact = Groot is verwijderd: zonder alternatief volgt contact met Team DO.
- Bij rood: beide toetsers kijken mee (ter informatie, zonder besluit).
- Nieuw AI Act-signaal (Autonomie Handelen of Beslissen, advies over mensen, of rode vlag 3). Extra vraag bij
  Autonomie = Adviseren: "Gaat het advies over mensen?". TODO: valideren door toetsers.
- DPIA-signaal: Vertrouwelijkheid Serieus of Groot geeft altijd een DPIA-signaal, ook zonder aangevinkte persoonsgegevens.
- Rood zonder alternatief: melding aan Team Digitale Ontwikkeling en status "contact volgt".

## regelset 0.3 (concept)

- "Waarom deze kleur?" noemt een rode vlag zonder het woord "rode vlag" (bijv. "Een tool die IJK niet heeft goedgekeurd.").
  In de interface heten de rode vlaggen nu "Aanvullende vragen" (zie teksten.yaml). Geen wijziging in de uitkomsten.

## regelset 0.2 (concept)

- Checks Data, Systemen, Gebruikers en Autonomie staan meerdere antwoorden toe (`meerdere: true`);
  per check telt het antwoord met de hoogste kleur. Impact en Afhankelijkheid: één antwoord.
- TODO: valideren door toetsers.

## tools.yaml 0.2 (concept)

- n8n verwijderd uit de toolbox; Copilot workflows toegevoegd (waarschijnlijke opvolger, nog te bevestigen).
- Behoeften "automatiseren" en "verbinden": HubBI of Copilot workflows; HubBI heeft voorrang bij AFAS.
- Spelregels Copilot workflows: placeholder, nog aan te leveren door IJK.

## 0.1 (concept)

- Startversie op basis van de opdracht.
- Nog niet gevalideerd door de AI governance & compliance officer en de architect Digitale Ontwikkeling.
- Placeholders (zoeken op `TODO: valideren door toetsers`):
  - voorwaarden bij Autonomie = Lezen en Impact = Beperkt;
  - alternatieven bij rode antwoorden en rode vlaggen.
- Kleuren: groen, oranje en rood uit het huisstijlhandboek (Blad, Zon, Avondrood); geel uit de opdracht.
