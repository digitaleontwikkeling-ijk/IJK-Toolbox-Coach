/**
 * Eenvoudige opmaak voor langere teksten uit de content: alinea's (lege regel ertussen), "## " en "### " als kop,
 * "- " als opsomming, **vet** en een tabel met "| a | b |" (de eerste rij is de kop, de tweede de scheidingsrij).
 * `kopNiveau` is het niveau van "## " ("### " is één lager), zodat de koppen passen in de pagina.
 */
import type { ReactNode } from "react";

function inline(tekst: string): ReactNode[] {
  return tekst.split(/(\*\*[^*]+\*\*)/g).map((d, i) => (d.startsWith("**") && d.endsWith("**") ? <strong key={i}>{d.slice(2, -2)}</strong> : d));
}

const cellen = (regel: string) => regel.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

export function Opmaak({ tekst, kopNiveau = 3 }: { tekst: string; kopNiveau?: 3 | 4 }) {
  const K2 = `h${kopNiveau}` as "h3" | "h4";
  const K3 = `h${kopNiveau + 1}` as "h4" | "h5";
  const regels = tekst.split("\n");
  const uit: ReactNode[] = [];
  let i = 0;
  while (i < regels.length) {
    const r = regels[i]!;
    if (!r.trim()) { i++; continue; }
    if (r.startsWith("### ")) { uit.push(<K3 key={i}>{inline(r.slice(4))}</K3>); i++; continue; }
    if (r.startsWith("## ")) { uit.push(<K2 key={i}>{inline(r.slice(3))}</K2>); i++; continue; }
    if (r.trim().startsWith("|")) {
      const rijen: string[] = [];
      while (i < regels.length && regels[i]!.trim().startsWith("|")) rijen.push(regels[i++]!);
      const [kop, , ...rest] = rijen;
      uit.push(
        <table key={`t${i}`} className="opmaak__tabel">
          <thead><tr>{cellen(kop!).map((c, j) => <th key={j} scope="col">{inline(c)}</th>)}</tr></thead>
          <tbody>{rest.map((rij, k) => <tr key={k}>{cellen(rij).map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody>
        </table>,
      );
      continue;
    }
    if (r.startsWith("- ")) {
      const items: string[] = [];
      while (i < regels.length && regels[i]!.startsWith("- ")) items.push(regels[i++]!.slice(2));
      uit.push(<ul key={`u${i}`}>{items.map((x, k) => <li key={k}>{inline(x)}</li>)}</ul>);
      continue;
    }
    // Alinea: tot een lege regel, een kop, een lijst of een tabel.
    const alinea: string[] = [];
    while (i < regels.length && regels[i]!.trim() && !/^(#{2,3} |- |\s*\|)/.test(regels[i]!)) alinea.push(regels[i++]!);
    uit.push(<p key={`p${i}`}>{inline(alinea.join(" "))}</p>);
  }
  return <div className="opmaak">{uit}</div>;
}
