import { TESTGEBRUIKERS } from "@/auth/testgebruikers";
import { NepLogin } from "@/components/NepLogin";
import { Welkom } from "@/components/Welkom";
import type { Teksten } from "@/domain/content-schema";
import { hoeWerktHetHref } from "@/lib/paden";
import content from "@/demo/content.generated.json";

export const metadata = { title: "Inloggen · IJK Toolbox Coach (demo)" };

export default function LoginPagina() {
  return (
    <>
      <Welkom teksten={content.teksten as unknown as Teksten} hoeWerktHet={hoeWerktHetHref()} />
      <h2>{content.teksten.welkom.inloggen}</h2>
      <div className="info">
        <p>
          In deze demo kies je een fictieve testgebruiker. Probeer ook de rollen van toetser en beheerder: dien eerst als
          medewerker een aanvraag in met de uitkomst &quot;Eerst laten toetsen&quot; en log daarna in als toetser.
        </p>
      </div>
      <NepLogin gebruikers={TESTGEBRUIKERS.map((g) => ({ oid: g.oid, naam: g.naam, rollen: g.rollen }))} />
    </>
  );
}
