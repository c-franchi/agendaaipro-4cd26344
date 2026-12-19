import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/landing/Header";
import Footer from "@/components/landing/Footer";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AffiliateProgramContract } from "@/components/landing/AffiliateProgramContract";
import { AFFILIATE_VERSION, AFFILIATE_HASH } from "@/lib/affiliate-program-v2";

const LegacyTerms = () => (
  <div className="min-h-screen bg-background text-foreground">
    <Header />
    <main className="container py-20">
      <div className="max-w-4xl mx-auto">
        <Link to="/">
          <Button variant="ghost" className="mb-8"><ArrowLeft className="w-4 h-4 mr-2" />Voltar</Button>
        </Link>
        <div className="flex items-center gap-3 mb-4">
          <Handshake className="w-8 h-8 text-primary" />
          <h1 className="text-3xl md:text-4xl font-bold">TERMOS DO PROGRAMA DE AFILIADOS – AGENDAAÍ PRO</h1>
        </div>
        <p className="text-muted-foreground mb-8">Condições do programa anterior, de 25 de novembro de 2026. Esta página não comprova um aceite digital.</p>

        <div className="prose prose-invert max-w-none space-y-8">
          <p className="text-lg">Estes Termos regem a participação no Programa de Afiliados do AgendaAÍ Pro. Ao aceitar o cadastro ou divulgar seu link de indicação, o afiliado concorda com estas condições, que complementam os <Link to="/termos" className="text-primary">Termos de Uso</Link>.</p>

          <section>
            <h2 className="text-2xl font-semibold mb-4">1. CADASTRO E PARTICIPAÇÃO</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>A participação depende de aprovação e cadastro feitos pelo AgendaAÍ Pro.</li>
              <li>O afiliado deve informar dados verdadeiros: nome, e-mail de acesso, WhatsApp e chave Pix de sua titularidade.</li>
              <li>O afiliado é um parceiro independente. Não existe vínculo empregatício, societário ou de representação comercial exclusiva.</li>
              <li>O afiliado não pode assumir obrigações nem fazer promessas em nome do AgendaAÍ Pro.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">2. COMISSÕES</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>15%</strong> do valor efetivamente pago pela implementação.</li>
              <li><strong>5%</strong> de cada mensalidade efetivamente paga, enquanto o cliente indicado mantiver a assinatura ativa e em dia.</li>
              <li>A comissão é calculada sobre o valor pago após descontos e vouchers, sem incluir taxas, tributos ou estornos.</li>
              <li>A venda é atribuída ao afiliado quando o cliente compra pelo link de indicação. Cada pedido pertence a um só afiliado, e essa atribuição não muda depois.</li>
              <li>Não há comissão sobre pagamentos não concluídos, recusados, cancelados ou estornados.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">3. PAGAMENTO</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>As comissões aprovadas são pagas por Pix, de forma manual, na chave cadastrada.</li>
              <li>O afiliado acompanha valores a receber e recebidos na <Link to="/afiliado" className="text-primary">Área do Afiliado</Link>.</li>
              <li>O AgendaAÍ Pro pode reter o pagamento de uma comissão durante o prazo de reembolso ou contestação da venda.</li>
              <li>O afiliado é responsável por tributos e obrigações fiscais sobre os valores recebidos.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">4. REEMBOLSOS E CANCELAMENTOS</h2>
            <p>Se uma venda for reembolsada, contestada ou cancelada, a comissão dela será cancelada. Se já tiver sido paga, o valor poderá ser descontado de comissões futuras.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">5. PRÁTICAS PROIBIDAS</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Enviar spam ou mensagens em massa sem autorização.</li>
              <li>Fazer publicidade enganosa ou prometer preços, prazos e funções que não existem.</li>
              <li>Comprar pelo próprio link ou criar indicações falsas.</li>
              <li>Usar a marca AgendaAÍ Pro em anúncios pagos com o nome da marca, ou se passar pela empresa, sem autorização.</li>
              <li>Divulgar o programa em conteúdo ilegal, ofensivo ou que viole direitos de terceiros.</li>
            </ul>
            <p className="mt-4">Se alguma dessas práticas for comprovada, o AgendaAÍ Pro poderá cancelar comissões relacionadas e encerrar a participação.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">6. DADOS PESSOAIS</h2>
            <p>Guardamos nome, e-mail, WhatsApp, chave Pix, código de indicação e histórico de comissões. Esses dados servem para identificar indicações, calcular e pagar comissões e cumprir obrigações legais. O afiliado vê somente os próprios dados. Ele não recebe dados pessoais dos clientes indicados, apenas as informações necessárias para conferir suas comissões. Mais detalhes estão na <Link to="/privacidade" className="text-primary">Política de Privacidade</Link>.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">7. ENCERRAMENTO E ALTERAÇÕES</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Qualquer das partes pode encerrar a participação a qualquer momento.</li>
              <li>Comissões de vendas válidas feitas antes do encerramento sem violação destes Termos continuam devidas. Mensalidades pagas depois do encerramento não geram comissão, salvo acordo por escrito.</li>
              <li>Mudanças nos percentuais valem só para vendas futuras e serão comunicadas com antecedência.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">8. CONTATO</h2>
            <p className="text-primary">📧 contato@agendaaipro.com.br</p>
          </section>
        </div>
      </div>
    </main>
    <Footer />
  </div>
);

type Result =
  | { kind: "loading" | "error" | "sign-in" | "missing" | "legacy" | "closed" | "open" }
  | { kind: "accepted"; document: {title: string; sections: [string, string][]}; version: string; acceptedAt: string };

function acceptedContract(raw: unknown): Result {
  const row = raw as Record<string, unknown> | null;
  if (row?.kind === "legacy") return {kind:"legacy"};
  if (row?.kind === "missing") return {kind:"missing"};
  const doc = row?.document as {title?: unknown; sections?: unknown} | null;
  if (row?.kind !== "accepted" || typeof row.version !== "string" || typeof row.acceptedAt !== "string" ||
      !Number.isFinite(Date.parse(row.acceptedAt)) || typeof doc?.title !== "string" ||
      !Array.isArray(doc.sections) || doc.sections.length === 0 ||
      !doc.sections.every((part: unknown) => Array.isArray(part) && part.length === 2 && part.every(s => typeof s === "string"))) return {kind:"error"};
  return {kind:"accepted", document:{title:doc.title,sections:doc.sections},version:row.version,acceptedAt:row.acceptedAt};
}

function TermsView({mine}:{mine:boolean}) {
  const [result,setResult] = useState<Result>({kind:"loading"});
  const [retry,setRetry] = useState(0);
  useEffect(() => {
    let alive=true, run=0;
    async function refresh() {
      const current=++run;
      const save=(r:Result)=>{if(alive && run===current)setResult(r);};
      save({kind:"loading"});
      try {
        if (mine) {
          const {data: session,error: authError}=await supabase.auth.getSession();
          if (authError) return save({kind:"error"});
          if (!session.session) return save({kind:"sign-in"});
          if (!alive || run!==current) return;
          const {data,error}=await supabase.rpc("affiliate_my_contract_v2");
          return save(error ? {kind:"error"} : acceptedContract(data));
        }
        const {data,error}=await supabase.rpc("affiliate_offer_v2");
        const offer=data as {enabled?:boolean;version?:string;hash?:string}|null;
        if (error || !offer || typeof offer.enabled!=="boolean" || typeof offer.version!=="string" || typeof offer.hash!=="string" ||
          offer.version!==AFFILIATE_VERSION || offer.hash!==AFFILIATE_HASH) return save({kind:"error"});
        return save({kind:offer.enabled?"open":"closed"});
      } catch {
        save({kind:"error"});
      }
    }
    void refresh();
    let timer: ReturnType<typeof setTimeout>|undefined;
    const subscription=mine ? supabase.auth.onAuthStateChange(event=>{
      if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
      ++run;
      setResult({kind:"loading"});
      clearTimeout(timer);
      timer=setTimeout(()=>{if(alive)void refresh();},0);
    }).data.subscription : null;
    return ()=>{alive=false;clearTimeout(timer);subscription?.unsubscribe();};
  },[mine,retry]);
  if (result.kind === "legacy") return <LegacyTerms />;
  return <div className="min-h-screen bg-background text-foreground"><Header />
    <main className="container mx-auto max-w-3xl space-y-7 py-20">
      <h1 className="text-2xl font-bold">{mine ? "Meu contrato" : "Programa de Afiliados"}</h1>
      {result.kind === "loading" && <p role="status">Carregando termos…</p>}
      {result.kind === "error" && <div role="alert"><p>Não foi possível confirmar os termos agora.</p><Button className="mt-3" onClick={()=>setRetry(n=>n+1)}>Tentar novamente</Button></div>}
      {result.kind === "closed" && <p>Novas inscrições estão pausadas. Se já é afiliado, consulte seu contrato na área de afiliados.</p>}
      {result.kind === "sign-in" && <p>Entre com sua conta de afiliado para consultar seu contrato.</p>}
      {result.kind === "missing" && <p>Não encontramos um contrato registrado para esta conta. Se já participa, fale com contato@agendaaipro.com.br.</p>}
      {result.kind === "open" && <AffiliateProgramContract />}
      {result.kind === "accepted" && <article className="space-y-5 break-words">
        <h2 className="text-xl font-semibold">{result.document.title}</h2>
        <p>Versão {result.version}. Aceite em <time dateTime={result.acceptedAt}>{new Intl.DateTimeFormat("pt-BR",{dateStyle:"short",timeStyle:"medium",timeZone:"UTC"}).format(new Date(result.acceptedAt))} (UTC)</time>.</p>
        {result.document.sections.map(([heading,body],i)=><section key={i}><h3 className="font-semibold">{i+1}. {heading}</h3><p>{body}</p></section>)}
        <Link to="/privacidade" className="text-primary underline">Política de Privacidade</Link>
      </article>}
      <Button asChild><Link to="/afiliado">Ir para a área de afiliados</Link></Button>
    </main><Footer /></div>;
}

export default function AffiliateTerms() {
  const [params]=useSearchParams();
  const mine=params.get("meu")==="1";
  return <TermsView key={mine?"member":"public"} mine={mine} />;
}
