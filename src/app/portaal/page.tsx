import { Portaal } from "@/components/Portaal";
import { content } from "@/content/laad-content";

/** Bij elk verzoek opbouwen: een gewijzigde link in de content werkt dan zonder nieuwe build. */
export const dynamic = "force-dynamic";

export const metadata = {
  title: "IJK Digitale Ontwikkeling",
  description: "Samen slimmer en beter werken met technologie, data en AI.",
};

/** Openbare startpagina (ook zonder inloggen te lezen). */
export default function Pagina() {
  return <Portaal t={content().portaal} />;
}
