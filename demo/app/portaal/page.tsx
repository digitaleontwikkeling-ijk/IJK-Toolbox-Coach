import { Portaal } from "@/components/Portaal";
import content from "@/demo/content.generated.json";
import type { Portaal as PortaalTeksten } from "@/domain/content-schema";

export const metadata = {
  title: "IJK Digitale Ontwikkeling (demo)",
  description: "Samen slimmer en beter werken met technologie, data en AI.",
};

export default function Pagina() {
  return <Portaal t={content.portaal as PortaalTeksten} />;
}
