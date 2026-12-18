import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Copy } from "lucide-react";

type Affiliate = { id: string; code: string; name: string; email: string | null; whatsapp: string | null; pix_key: string | null; active: boolean };
type Commission = { id: string; affiliate_id: string; kind: string; base_cents: number; commission_cents: number; status: string; created_at: string; v2_release_after?: string | null; v2_reviewed_at?: string | null };
const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function AffiliatesManager() {
  const [list, setList] = useState<Affiliate[]>([]);
  const [comms, setComms] = useState<Commission[]>([]);
  const [form, setForm] = useState({ name: "", code: "", whatsapp: "", pix_key: "", email: "" });

  const [review, setReview] = useState<{ commission: Commission; reference: string; order: string } | null>(null);
  const [protocol, setProtocol] = useState("");
  const [affiliateRef, setAffiliateRef] = useState("");
  const [buyerRef, setBuyerRef] = useState("");
  const validRefs = /^AGID-[A-Z0-9]{12,64}$/.test(affiliateRef) && /^AGID-[A-Z0-9]{12,64}$/.test(buyerRef) && affiliateRef !== buyerRef;
  const [verified, setVerified] = useState(false);
  const [savingReview, setSavingReview] = useState(false);
  async function openReview(c: Commission) {
    const response = await supabase.rpc("affiliate_review_reference_v2", { p_commission: c.id });
    const data = response.data as { reference?: string; order?: string } | null;
    if (response.error || !data?.reference || !data.order) return toast.error("Não foi possível abrir a conferência.");
    setProtocol(""); setAffiliateRef(""); setBuyerRef(""); setVerified(false);
    setReview({ commission: c, reference: data.reference, order: data.order });
  }
  async function recordReview(allowed: boolean) {
    if (!review || savingReview || !/^[A-Za-z0-9_-]{6,80}$/.test(protocol) || (allowed && (!verified || !validRefs))) return;
    setSavingReview(true);
    try {
      const { error } = await supabase.rpc("affiliate_review_v2", { p_commission: review.commission.id, p_allowed: allowed, p_protocol: protocol, p_affiliate_ref: allowed ? affiliateRef : "", p_buyer_ref: allowed ? buyerRef : "" });
      if (error) { toast.error(/^(Titular|Cliente|Prazo)/.test(error.message) ? error.message : "Não foi possível registrar. Confira o prazo e o pagamento."); return; }
      toast.success(allowed ? "Conferência registrada. Nenhum Pix foi enviado." : "Comissão cancelada com registro.");
      setReview(null); void load();
    } finally { setSavingReview(false); }
  }

  async function load() {
    const offer = await supabase.rpc("affiliate_offer_v2");
    const cfg = offer.data as { version?: string } | null;
    const flag = !offer.error && cfg?.version === "agendaai-afiliados-v2";
    const [a, c] = await Promise.all([
      supabase.from("affiliates").select("id,code,name,email,whatsapp,pix_key,active").order("created_at", { ascending: false }),
      supabase.from("affiliate_commissions").select(flag ? "id,affiliate_id,kind,base_cents,commission_cents,status,created_at,v2_release_after,v2_reviewed_at" : "id,affiliate_id,kind,base_cents,commission_cents,status,created_at").order("created_at", { ascending: false }),
    ]);
    if (a.error || c.error) { toast.error("Não foi possível carregar os registros."); return; }
    setList((a.data as Affiliate[]) || []);
    setComms((c.data as Commission[]) || []);
  }
  useEffect(() => { load(); }, []);

  async function create() {
    const code = form.code.trim().toUpperCase();
    if (form.name.trim().length < 2 || !/^[A-Z0-9_-]{2,40}$/.test(code)) return toast.error("Informe nome e código (letras, números, - ou _).");
    const email = form.email.trim().toLowerCase();
    if (email && (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return toast.error("Informe um e-mail válido.");
    const { error } = await supabase.from("affiliates").insert({ name: form.name.trim(), code, whatsapp: form.whatsapp || null, pix_key: form.pix_key || null, email: email || null });
    if (error) return toast.error(error.code === "23505" ? "Código ou e-mail já cadastrado." : "Não foi possível cadastrar.");
    setForm({ name: "", code: "", whatsapp: "", pix_key: "", email: "" });
    toast.success("Afiliado cadastrado"); load();
  }
  async function toggle(a: Affiliate) { await supabase.from("affiliates").update({ active: !a.active }).eq("id", a.id); load(); }
  async function settle(c: Commission, status: "paid" | "canceled") {
    if (c.v2_release_after && status === "paid" && !window.confirm("Confirme apenas após enviar o Pix de mesma titularidade e conferir novamente que a cobrança não foi estornada ou contestada. O botão não envia dinheiro.")) return;
    const { error } = await supabase.from("affiliate_commissions").update({ status }).eq("id", c.id);
    if (error) return toast.error("Falha ao atualizar"); load();
  }
  const link = (code: string) => `https://agendaaipro.com.br/?ref=${code}#planos`;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>Novo afiliado</CardTitle></CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-6">
          <Input placeholder="Nome" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <Input placeholder="Código (ex: JOAO)" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          <Input placeholder="WhatsApp" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} />
          <Input placeholder="Chave Pix" value={form.pix_key} onChange={e => setForm({ ...form, pix_key: e.target.value })} />
          <Input type="email" aria-label="E-mail de login" placeholder="E-mail de login" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          <Button onClick={create}>Cadastrar</Button>
        </CardContent>
      </Card>
      {review && <Card><CardHeader><CardTitle>Conferir comissão</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="break-all text-sm">Pedido: {review.order} · cobrança: {review.reference}</p>
          <p className="text-sm">Cruze a titularidade do afiliado, do Pix e do comprador no canal seguro; confira se é cliente novo, sem dono em comum, reembolso ou contestação. Não use e-mail, nome ou IP como única prova. Se não tiver como verificar, deixe pendente.</p>
          <label className="block space-y-1"><span>Protocolo interno da conferência (não digite CPF ou chave Pix)</span><Input value={protocol} maxLength={80} onChange={e => setProtocol(e.target.value)} /></label>
          <div className="grid gap-2 sm:grid-cols-2">
            <label><span>Referência verificada do afiliado</span><Input placeholder="AGID-…" value={affiliateRef} maxLength={69} onChange={e => setAffiliateRef(e.target.value.toUpperCase())} /></label>
            <label><span>Referência verificada do comprador</span><Input placeholder="AGID-…" value={buyerRef} maxLength={69} onChange={e => setBuyerRef(e.target.value.toUpperCase())} /></label>
          </div>
          <label className="flex gap-2"><input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} />Confirmei titularidade distinta, pagamento e dados fiscais do repasse.</label>
          <div className="flex flex-wrap gap-2"><Button disabled={!verified || !validRefs || savingReview || !/^[A-Za-z0-9_-]{6,80}$/.test(protocol)} onClick={() => void recordReview(true)}>Liberar para repasse</Button>
            <Button variant="outline" disabled={savingReview || !/^[A-Za-z0-9_-]{6,80}$/.test(protocol)} onClick={() => void recordReview(false)}>Reprovar com registro</Button>
            <Button variant="ghost" disabled={savingReview} onClick={() => setReview(null)}>Voltar</Button></div>
        </CardContent></Card>}
      {list.map(a => {
        const mine = comms.filter(c => c.affiliate_id === a.id);
        const pending = mine.filter(c => c.status === "pending" && (!c.v2_release_after || !!c.v2_reviewed_at)).reduce((s, c) => s + c.commission_cents, 0);
        const paid = mine.filter(c => c.status === "paid").reduce((s, c) => s + c.commission_cents, 0);
        return (
          <Card key={a.id}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle className="text-base">{a.name} <Badge variant="secondary">{a.code}</Badge></CardTitle>
                <p className="text-sm text-muted-foreground">Pix: {a.pix_key || "—"} · WhatsApp: {a.whatsapp || "—"}</p>
                <p className="text-sm text-muted-foreground break-all">E-mail de login: {a.email || "Não vinculado"}</p>
                <p className="text-sm">A pagar: <b>{brl(pending)}</b> · Pago: {brl(paid)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(link(a.code)); toast.success("Link copiado"); }}><Copy className="h-4 w-4" /> Link</Button>
                <Switch checked={a.active} onCheckedChange={() => toggle(a)} aria-label="Ativo" />
              </div>
            </CardHeader>
            {mine.length > 0 && (
              <CardContent className="space-y-2">
                {mine.map(c => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
                    <span>{new Date(c.created_at).toLocaleDateString("pt-BR")} · {c.kind === "setup" ? "Implementação" : "Mensalidade"} de {brl(c.base_cents)} → <b>{brl(c.commission_cents)}</b></span>
                    {c.status === "pending" ? (
                      <span className="flex flex-wrap gap-2">
                        {c.v2_release_after ? <>
                          <Button size="sm" variant="outline" onClick={() => void openReview(c)}>Conferir</Button>
                          <Button size="sm" disabled={!c.v2_reviewed_at || Date.parse(c.v2_release_after)>Date.now()} onClick={() => settle(c, "paid")}>Registrar Pix já enviado</Button>
                        </> : <>
                          <Button size="sm" onClick={() => settle(c, "paid")}>Marcar pago</Button><Button size="sm" variant="ghost" onClick={() => settle(c, "canceled")}>Cancelar</Button>
                        </>}
                      </span>
                    ) : <Badge variant={c.status === "paid" ? "default" : "outline"}>{c.status === "paid" ? "Pago" : "Cancelado"}</Badge>}
                  </div>
                ))}
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
}
