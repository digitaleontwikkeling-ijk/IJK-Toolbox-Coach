/** Startpagina "IJK Digitale Ontwikkeling" met de ingangen. Teksten en links uit content/portaal.yaml. */
import logo from "@/assets/ijk-logo.png";
import type { Portaal as PortaalTeksten } from "@/domain/content-schema";
import { volledigPad } from "@/lib/paden";

type Icoon = PortaalTeksten["ingangen"][number]["icoon"];

/** Lijniconen van Lucide (lucide.dev, ISC-licentie). */
const LIJNEN: Record<Icoon, string[]> = {
  idee: [
    "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",
    "M9 18h6",
    "M10 22h4",
  ],
  projecten: [
    "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z",
    "m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z",
    "M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0",
    "M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5",
  ],
  experimenten: [
    "M6 18h8",
    "M3 22h18",
    "M14 22a7 7 0 1 0 0-14h-1",
    "M9 14h2",
    "M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z",
    "M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3",
  ],
};

/** Icoon volgens het handboek: hexagon in Wolk, lijn in Lucht en één element in het verloop Avondrood → Zon. */
function HexIcoon({ icoon }: { icoon: Icoon }) {
  const verloop = `verloop-${icoon}`;
  return (
    <svg className="ingang__icoon" viewBox="0 0 86.6 100" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={verloop} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--avondrood)" />
          <stop offset="1" stopColor="var(--zon)" />
        </linearGradient>
      </defs>
      <path d="M43.3 0 86.6 25v50L43.3 100 0 75V25Z" fill="var(--wolk)" />
      <circle cx="56" cy="40" r="13" fill={`url(#${verloop})`} />
      <g transform="translate(21.7 28.4) scale(1.8)" fill="none" stroke="var(--lucht)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {LIJNEN[icoon].map((d) => <path key={d} d={d} />)}
      </g>
    </svg>
  );
}

export function Portaal({ t }: { t: PortaalTeksten }) {
  const [eerste, ...rest] = t.titel.split(" ");
  return (
    <>
      <a className="skiplink" href="#inhoud">Naar de inhoud</a>
      <main id="inhoud" className="portaal" tabIndex={-1}>
        <div className="portaal__kop">
          <div className="portaal__binnen">
            {/* eslint-disable-next-line @next/next/no-img-element -- statisch logo; werkt ook in de statische demo */}
            <img src={logo.src} width={logo.width} height={logo.height} alt="IJK" className="portaal__logo" />
            <h1><strong>{eerste}</strong> {rest.join(" ")}</h1>
            <p className="portaal__ondertitel">{t.ondertitel}</p>
            {t.intro.map((p) => <p key={p} className="portaal__intro">{p}</p>)}
          </div>
        </div>
        <div className="portaal__ingangen">
          {t.ingangen.map((i) => (
            <section key={i.id} className="ingang" aria-labelledby={`ingang-${i.id}`}>
              <HexIcoon icoon={i.icoon} />
              <div>
                <h2 id={`ingang-${i.id}`}>{i.titel}</h2>
                <p className="ingang__naam">{i.naam}</p>
              </div>
              <div>{i.tekst.map((p) => <p key={p}>{p}</p>)}</div>
              <div>
                <h3>{i.lijst_titel}</h3>
                <ul>{i.lijst.map((p) => <li key={p}>{p}</li>)}</ul>
              </div>
              {i.link ? (
                <a className="knop" href={i.link.startsWith("/") ? volledigPad(i.link) : i.link}>
                  {i.knop} <span aria-hidden="true">→</span>
                </a>
              ) : (
                <p className="ingang__binnenkort">{t.binnenkort}</p>
              )}
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
