import { DemoKop, DemoMelding } from "./DemoOnderdelen";
import { hoeWerktHetHref } from "@/lib/paden";
import content from "@/demo/content.generated.json";

/** Kop, melding en voet van de Toolbox Coach. Het portaal (/portaal) heeft een eigen indeling. */
export default function CoachLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skiplink" href="#inhoud">Naar de inhoud</a>
      <DemoKop />
      <DemoMelding />
      <main id="inhoud" tabIndex={-1}>{children}</main>
      <footer className="voet">
        <a href={hoeWerktHetHref()}>{content.teksten.hoe_werkt_het.link}</a>
        <span aria-hidden="true"> · </span>
        <span>{content.teksten.app.uitgangspunt}</span>
      </footer>
    </>
  );
}
