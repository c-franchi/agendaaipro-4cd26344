import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Copy, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { AffiliateProgramContract } from "@/components/landing/AffiliateProgramContract";
import { AFFILIATE_VERSION, AFFILIATE_HASH } from "@/lib/affiliate-program-v2";
import { Input } from "@/components/ui/input";

type Aff = { id: string; code: string; name: string; email?: string | null; active: boolean; v2_user_id?: string | null };
type Com = { id: string; kind: string; base_cents: number; commission_cents: number; status: string; created_at: string; v2_release_after?: string | null; v2_reviewed_at?: string | null };
const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Affiliate() {
  const [aff, setAff] = useState<Aff | null>(null);
  const [coms, setComs] = useState<Com[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const [offer, setOffer] = useState<"unavailable" | "closed" | "open">("unavailable");
  const [signed, setSigned] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [name, setName] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [joining, setJoining] = useState(false);
  const [reload, setReload] = useState(0);
  const activeUid = useRef<string | null>(null);
  const acceptLocked = useRef(false);

  async function join() {
    if (acceptLocked.current || offer !== "open" || !emailVerified || !accepted || name.trim().length < 2 || !activeUid.current) return;
    const identity = activeUid.current;
    acceptLocked.current = true; setJoining(true);
    try {
      const { error } = await supabase.rpc("affiliate_join_v2", { p_name: name.trim(), p_version: AFFILIATE_VERSION, p_hash: AFFILIATE_HASH, p_accept: true });
      if (activeUid.current !== identity) return;
      if (error) throw error;
      setAccepted(false); setLoading(true); setReload(v => v + 1);
    } catch (err) {
      if (activeUid.current === identity) {
        const message = (err as { message?: string })?.message || "";
        toast.error(/^(Use a conta|Confirme seu e-mail|Adesão indisponível)/.test(message) ? message : "Não foi possível registrar o aceite. Tente novamente.");
      }
    } finally { acceptLocked.current = false; setJoining(false); }
  }

  useEffect(() => {
    let canceled = false;
    let request = 0;
    const clear = () => { setAff(null); setComs([]); };
    const resetAccount = () => { activeUid.current = null; setAccepted(false); setName(""); setSigned(false); setEmailVerified(false); setOffer("unavailable"); clear(); };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Never retain another session's financial data after sign-out or account change.
      if (event === "TOKEN_REFRESHED" || (event === "SIGNED_IN" && activeUid.current === session?.user.id)) return;
      request++; resetAccount();
      setLoading(true);
      setTimeout(() => { if (!canceled) void load(); }, 0);
    });
    async function load() {
      const seq=++request;
      setFailed(false);
      try {
      const [authResult, program] = await Promise.all([supabase.auth.getUser(), supabase.rpc("affiliate_offer_v2")]);
      if (authResult.error && authResult.error.name !== "AuthSessionMissingError") throw authResult.error;
      const user = authResult.data.user;
      if (canceled || seq!==request) return;
      const config = program.data as { version?: string; hash?: string; enabled?: boolean } | null;
      const usingV2 = !program.error && config?.version === AFFILIATE_VERSION;
      const validOffer = usingV2 && config?.hash === AFFILIATE_HASH && typeof config.enabled === "boolean";
      setOffer(validOffer ? (config.enabled ? "open" : "closed") : "unavailable");
      activeUid.current = user?.id ?? null;
      setSigned(Boolean(user?.email));
      setEmailVerified(Boolean(user?.email_confirmed_at));
      if (!user?.email) { clear(); return; }
      // Exact email equality is case-insensitive; RLS remains the authority.
      const escapedEmail = user.email.replace(/[\\%_]/g, "\\$&");
      const columns = usingV2 ? "id,code,name,email,active,v2_user_id" : "id,code,name,email,active";
      const existing = usingV2 ? await supabase.from("affiliates").select(columns).eq("v2_user_id", user.id).maybeSingle() : null;
      if (existing?.error) throw existing.error;
      const { data: mine, error } = existing?.data ? existing : await supabase.from("affiliates").select(columns).ilike("email", escapedEmail).maybeSingle();
      if (error) throw error;
      if (canceled || seq!==request) return;
      let commissions: Com[] = [];
      if (mine) {
        const c = await supabase.from("affiliate_commissions").select(usingV2 ? "id,kind,base_cents,commission_cents,status,created_at,v2_release_after,v2_reviewed_at" : "id,kind,base_cents,commission_cents,status,created_at").eq("affiliate_id", mine.id).order("created_at", { ascending: false });
        if (c.error) throw c.error;
        commissions = (c.data || []) as Com[];
      }
      // Discard responses that completed after the authenticated account changed.
      const { data: current } = await supabase.auth.getUser();
      if (canceled || seq!==request) return;
      if (current.user?.id !== user.id || current.user?.email !== user.email) { clear(); return; }
      setAff(mine as Aff | null);
      setComs(commissions);
      } catch {
        if (!canceled && seq===request) { clear(); setFailed(true); }
      } finally {
        if (!canceled && seq===request) setLoading(false);
      }
    }
    void load();
    return () => { canceled = true; subscription.unsubscribe(); };
  }, [reload]);

  const held = (c: Com) => c.status === "pending" && !!c.v2_release_after && (!c.v2_reviewed_at || new Date(c.v2_release_after).getTime() > Date.now());
  const waiting = coms.filter(held).reduce((t, c) => t + c.commission_cents, 0);
  const sum = (s: string) => coms.filter(c => c.status === s && !held(c)).reduce((t, c) => t + c.commission_cents, 0);
  const link = aff ? `https://agendaaipro.com.br/?ref=${aff.code}#planos` : "";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container max-w-3xl py-8 space-y-4">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Início</Link>
        <Link to={aff ? "/termos-afiliados?meu=1" : "/termos-afiliados"} className="ml-4 text-sm text-primary">{aff ? "Meu contrato" : "Termos do programa"}</Link>
        <h1 className="text-2xl font-bold">Área do afiliado</h1>
        {loading ? <p className="text-muted-foreground">Carregando…</p> : failed ? <p role="alert">Não foi possível consultar seus dados. Tente novamente mais tarde.</p> : !aff ? (
          offer === "open" ? <Card><CardContent className="pt-6 space-y-5">
            <AffiliateProgramContract />
            {!signed ? <Button asChild><Link to="/auth?redirect=/afiliado">Entrar para aceitar e gerar meu link</Link></Button> : !emailVerified ?
              <p role="status">Confirme seu e-mail antes de aceitar o contrato. Volte à área de afiliado depois da confirmação e entre novamente se necessário.</p> :
              <form className="space-y-4" onSubmit={e => { e.preventDefault(); void join(); }}>
                <label className="block space-y-1"><span>Nome completo ou razão social</span>
                  <Input value={name} maxLength={120} autoComplete="name" onChange={e => setName(e.target.value)} required /></label>
                <label className="flex items-start gap-3"><input className="mt-1 h-5 w-5 shrink-0" type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} required />
                  Li e aceito o contrato acima e declaro que posso participar ou representar a empresa informada.</label>
                <Button type="submit" disabled={!accepted || name.trim().length < 2 || joining}>{joining ? "Registrando aceite…" : "Aceitar contrato e liberar meu link"}</Button>
              </form>}
          </CardContent></Card> : <Card><CardContent className="pt-6 space-y-3">
            {offer === "closed" ? <p role="status">Inscrições pausadas. Quem já é afiliado pode entrar normalmente e consultar o link, as comissões e o contrato.</p> : <><p role="status">Não foi possível confirmar a disponibilidade das novas inscrições agora. Tente novamente; não é possível aceitar o contrato até a oferta ser confirmada.</p><Button variant="outline" onClick={() => { setLoading(true); setReload(v => v + 1); }}>Tentar novamente</Button></> }
            {!signed && <Button asChild><Link to="/auth?redirect=/afiliado">Entrar na área do afiliado</Link></Button>}
          </CardContent></Card>
        ) : (<>
          <Card><CardContent className="pt-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2"><span>Olá, <b>{aff.name}</b></span><Badge variant="secondary">{aff.code}</Badge></div>
            <p className="text-sm text-muted-foreground">{aff.v2_user_id ? "Adesão registrada. As comissões por indicação válida seguem as faixas do contrato. O repasse depende da conferência." : "Valem as condições já combinadas no seu cadastro; a nova adesão não altera suas taxas."}</p>
            {!aff.active && <p role="status">Seu link não está recebendo novas indicações.</p>}
            {aff.active && <div className="flex flex-wrap gap-2 items-center">
              <code className="text-xs break-all rounded bg-muted p-2">{link}</code>
              <Button size="sm" variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(link); toast.success("Link copiado"); } catch { toast.error("Não foi possível copiar. Selecione o endereço do link."); } }}><Copy className="h-4 w-4" /> Copiar</Button>
            </div>}
          </CardContent></Card>
          <div className="grid grid-cols-2 gap-3">
            <Card><CardHeader><CardTitle className="text-sm">A receber</CardTitle></CardHeader><CardContent className="text-xl font-bold">{brl(sum("pending"))}</CardContent></Card>
            <Card><CardHeader><CardTitle className="text-sm">Já recebido</CardTitle></CardHeader><CardContent className="text-xl font-bold">{brl(sum("paid"))}</CardContent></Card>
          </div>
          {aff.v2_user_id && <Card><CardContent className="pt-6">Em conferência: <b>{brl(waiting)}</b></CardContent></Card>}
          <Card><CardHeader><CardTitle className="text-base">Comissões</CardTitle></CardHeader><CardContent className="space-y-2">
            {coms.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma venda ainda.</p> : coms.map(c => (
              <div key={c.id} className="flex flex-wrap justify-between gap-2 rounded-md border p-2 text-sm">
                <span>{new Date(c.created_at).toLocaleDateString("pt-BR")} · {c.kind === "setup" ? "Implementação" : "Mensalidade"} de {brl(c.base_cents)} → <b>{brl(c.commission_cents)}</b></span>
                <Badge variant={c.status === "paid" ? "default" : "outline"}>{c.status === "paid" ? "Pago" : c.status === "pending" ? (held(c) ? "Em conferência" : "Liberada para repasse") : "Cancelado"}</Badge>
              </div>))}
          </CardContent></Card>
        </>)}
      </div>
    </div>
  );
}
