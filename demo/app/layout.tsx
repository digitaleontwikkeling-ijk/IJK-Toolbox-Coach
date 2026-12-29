import type { Metadata, Viewport } from "next";
import "../../src/app/globals.css";

export const metadata: Metadata = {
  title: "IJK Toolbox Coach (demo)",
  description: "Demo van de IJK Toolbox Coach: advies over verantwoord gebruik van digitale tools.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/** Gedeelde basis van het portaal en de coach; de kop en voet van de coach staan in (coach)/layout.tsx. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
