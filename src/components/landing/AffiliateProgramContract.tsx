import { Link } from "react-router-dom";
import { AFFILIATE_TITLE, AFFILIATE_SECTIONS, AFFILIATE_VERSION } from "@/lib/affiliate-program-v2";

export function AffiliateProgramContract() {
  return <article className="space-y-5 break-words">
    <div><h2 className="text-xl font-semibold">{AFFILIATE_TITLE}</h2>
      <p className="text-sm text-muted-foreground">Versão {AFFILIATE_VERSION}</p></div>
    {AFFILIATE_SECTIONS.map(([title, text], i) => <section key={title} className="space-y-1">
      <h3 className="font-semibold">{i + 1}. {title}</h3><p>{text}</p>
    </section>)}
    <Link to="/privacidade" className="text-primary underline">Política de Privacidade</Link>
  </article>;
}
