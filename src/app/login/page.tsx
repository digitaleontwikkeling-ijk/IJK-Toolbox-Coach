import { TESTGEBRUIKERS } from "@/auth/testgebruikers";
import { content } from "@/content/laad-content";
import { config } from "@/lib/config";
import { hoeWerktHetHref } from "@/lib/paden";
import { EntraLogin } from "@/components/EntraLogin";
import { NepLogin } from "@/components/NepLogin";
import { Welkom } from "@/components/Welkom";

export const metadata = { title: "Inloggen · IJK Toolbox Coach" };

/** Alleen interne paden als terugadres (geen open redirect). Zonder terugadres: startpagina bij de rol. */
function veiligTerug(t: string | undefined): string | undefined {
  return t && t.startsWith("/") && !t.startsWith("//") && !t.startsWith("/\\") ? t : undefined;
}

export default async function LoginPagina({ searchParams }: { searchParams: Promise<{ inTeams?: string; terug?: string }> }) {
  const t = content().teksten;
  const { inTeams, terug } = await searchParams;

  if (config.authModus === "entra") {
    const e = config.entra;
    return (
      <>
        <Welkom teksten={t} hoeWerktHet={hoeWerktHetHref()} />
        <h2>{t.welkom.inloggen}</h2>
        <EntraLogin
          clientId={e.clientId}
          tenantId={e.tenantId}
          scope={`${e.appIdUri}/access_as_user`}
          inTeams={inTeams === "1"}
          terug={veiligTerug(terug)}
        />
      </>
    );
  }

  return (
    <>
      <Welkom teksten={t} hoeWerktHet={hoeWerktHetHref()} />
      <h2>{t.welkom.inloggen}</h2>
      <div className="info">
        <p>
          Dit is een proof of concept. In plaats van inloggen met je IJK-account (Microsoft Entra ID) kies je hier een
          fictieve testgebruiker.
        </p>
      </div>
      <NepLogin
        gebruikers={TESTGEBRUIKERS.map((g) => ({ oid: g.oid, naam: g.naam, rollen: g.rollen }))}
        terug={veiligTerug(terug)}
      />
    </>
  );
}
