BEGIN;
CREATE TABLE public.affiliate_offer_docs_v2 (
 version text PRIMARY KEY, digest text NOT NULL, document text NOT NULL, accepting boolean NOT NULL DEFAULT false);
ALTER TABLE public.affiliate_offer_docs_v2 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.affiliate_offer_docs_v2 FROM PUBLIC, anon, authenticated;
INSERT INTO public.affiliate_offer_docs_v2(version,digest,document) VALUES ('agendaai-afiliados-v2','b041980e0af07d735d646467f6f20c49d86248de27ca42de1b69f1cf192f9f59',$doc${"title":"Contrato de participação no Programa de Afiliados do AgendaAÍ Pro","sections":[["Adesão e autonomia","O programa é operado pelo AgendaAÍ Pro, responsável Claudinei Luiz Franchi. A adesão é gratuita, voluntária e aberta a maiores de 18 anos ou representantes autorizados de empresas. Não há exclusividade, jornada, escala, metas obrigatórias, salário, supervisão de como, quando ou onde divulgar, nem poderes para contratar pelo AgendaAÍ Pro. O afiliado pode deixar de divulgar quando quiser. A única remuneração prevista é a comissão por indicação válida. O aceite é registrado com a conta, data, hora e versão do contrato."],["Quanto você recebe","Faixa inicial: 7% da taxa de inscrição e 3% da mensalidade. Com 5 a 9 clientes distintos cuja comissão de inscrição já foi paga, 8,5% e 4%. A partir de 10, 10% e 5%. A faixa é fixada antes do checkout, no vínculo do pedido. Mudar de faixa só vale para novas indicações. Exemplo inicial: inscrição paga de R$ 500 rende R$ 35; cada mensalidade elegível de R$ 100 rende R$ 3."],["Indicação válida","Indique um cliente novo, que contrate e pague por conta própria. O pedido deve ser vinculado ao seu link antes do checkout e só pode ter um afiliado. A base é o valor efetivamente pago em reais, após descontos e vouchers. Pagamentos gratuitos, recusados, duplicados, inadimplentes, estornados ou simulados não geram comissão. A comissão mensal existe para cada mensalidade elegível paga enquanto a mesma assinatura está vigente. O fim da assinatura encerra as futuras parcelas, sem cancelar as comissões que já forem devidas."],["Liberação e repasse","O link é liberado assim que o aceite é registrado. O repasse não é imediato: cada comissão fica em conferência por no mínimo 30 dias corridos a partir do registro do pagamento. Para liberar, o AgendaAÍ Pro verifica o contrato, a titularidade do cliente e do afiliado, o pagamento conciliado e a ausência de disputa ou estorno pendente. O repasse é manual por Pix de mesma titularidade, com os dados fiscais aplicáveis, até o dia 15 do mês seguinte ao da liberação ou no dia útil seguinte. Em caso de divergência, solicite revisão pelo contato abaixo."],["Autoindicação e contas duplicadas","É proibido comprar pelo próprio link, usar contas alternativas, empresas sob controle comum ou pedir a parentes, sócios ou terceiros que emprestem cadastro, documento ou forma de pagamento para receber sobre compra própria. Um e-mail diferente não comprova titularidade diferente. Sinais de duplicidade suspendem a comissão até a conferência. Uma indicação legítima não é negada apenas por sobrenome, endereço ou rede compartilhados. É possível apresentar esclarecimentos por um canal privado."],["Estornos, contestação e divulgação","Valores estornados não geram comissão. Estorno parcial ou contestação suspende o repasse até conciliação. Se já houver repasse indevido, o ajuste é registrado e pode ser compensado em valores futuros após notificação. Fraude confirmada cancela as comissões relacionadas e pode impedir novas indicações. Identifique que seu link é comissionado; não envie spam nem faça promessas ou anúncios se passando pelo AgendaAÍ Pro."],["Encerramento, dados e contato","Qualquer parte pode encerrar novas indicações. Indicações legítimas já vinculadas preservam as condições acordadas enquanto a assinatura estiver vigente, respeitadas as regras de repasse. Mudanças não reduzem taxas já fixadas. Os dados necessários servem para registrar o aceite, administrar indicações, prevenir fraude e pagar comissões. O painel não mostra dados pessoais dos clientes indicados. Para pedir cópia, esclarecimentos ou saída: contato@agendaaipro.com.br. Consulte também a Política de Privacidade."]]}$doc$);
ALTER TABLE public.affiliates ADD COLUMN v2_user_id uuid UNIQUE REFERENCES auth.users(id),
 ADD COLUMN v2_email_key text UNIQUE;
CREATE TABLE public.affiliate_acceptance_v2 (
 affiliate_id uuid PRIMARY KEY REFERENCES public.affiliates(id),
 user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id), version text NOT NULL REFERENCES public.affiliate_offer_docs_v2(version),
 digest text NOT NULL, accepted_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.affiliate_rates_v2 (
 order_id uuid PRIMARY KEY REFERENCES public.business_orders(id),
 setup_rate numeric(5,4) NOT NULL CHECK(setup_rate IN (.07,.085,.10)),
 monthly_rate numeric(5,4) NOT NULL CHECK(monthly_rate IN (.03,.04,.05)));
CREATE TABLE public.affiliate_review_v2_log (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), commission_id uuid NOT NULL REFERENCES public.affiliate_commissions(id),
 reviewer uuid NOT NULL REFERENCES auth.users(id), eligible boolean NOT NULL, protocol text NOT NULL,
 reviewed_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.affiliate_acceptance_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_rates_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_review_v2_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.affiliate_acceptance_v2, public.affiliate_rates_v2, public.affiliate_review_v2_log FROM PUBLIC, anon, authenticated;
ALTER TABLE public.affiliate_commissions ADD COLUMN v2_reference text UNIQUE, ADD COLUMN v2_release_after timestamptz, ADD COLUMN v2_reviewed_at timestamptz;
CREATE INDEX affiliate_v2_settled_idx ON public.affiliate_commissions(affiliate_id,order_id) WHERE kind='setup' AND status='paid' AND v2_reference IS NOT NULL;

CREATE FUNCTION public.affiliate_email_key_v2(p_email text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT CASE WHEN split_part(lower(trim(p_email)),'@',2) IN ('gmail.com','googlemail.com')
 THEN replace(split_part(split_part(lower(trim(p_email)),'@',1),'+',1),'.','')||'@gmail.com' ELSE lower(trim(p_email)) END
$$;
REVOKE ALL ON FUNCTION public.affiliate_email_key_v2(text) FROM PUBLIC, anon, authenticated;
DROP POLICY "Affiliate reads own" ON public.affiliates;
CREATE POLICY "Affiliate reads own" ON public.affiliates FOR SELECT TO authenticated
 USING (v2_user_id=(SELECT auth.uid()) OR (v2_user_id IS NULL AND lower(email)=lower((SELECT auth.jwt())->>'email')));
DROP POLICY "Affiliate reads own commissions" ON public.affiliate_commissions;
CREATE POLICY "Affiliate reads own commissions" ON public.affiliate_commissions FOR SELECT TO authenticated
 USING (affiliate_id IN (SELECT a.id FROM public.affiliates a WHERE a.v2_user_id=(SELECT auth.uid()) OR
 (a.v2_user_id IS NULL AND lower(a.email)=lower((SELECT auth.jwt())->>'email'))));

CREATE FUNCTION public.affiliate_offer_v2() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce((SELECT jsonb_build_object('version',version,'hash',digest,'enabled',accepting)
 FROM public.affiliate_offer_docs_v2 WHERE version='agendaai-afiliados-v2'),'{}'::jsonb)
$$;
REVOKE ALL ON FUNCTION public.affiliate_offer_v2() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.affiliate_offer_v2() TO anon, authenticated;

CREATE FUNCTION public.affiliate_protect_offer_document_v2() RETURNS trigger
 LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF (NEW.version,NEW.digest,NEW.document) IS DISTINCT FROM (OLD.version,OLD.digest,OLD.document)
 THEN RAISE EXCEPTION 'Cadastre outra versão para alterar o documento.'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.affiliate_protect_offer_document_v2() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER affiliate_offer_document_immutable BEFORE UPDATE ON public.affiliate_offer_docs_v2
 FOR EACH ROW EXECUTE FUNCTION public.affiliate_protect_offer_document_v2();

CREATE FUNCTION public.affiliate_my_contract_v2() RETURNS jsonb
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce((
  SELECT jsonb_build_object('kind','accepted','version',a.version,'acceptedAt',a.accepted_at,'document',d.document::jsonb)
  FROM public.affiliate_acceptance_v2 a
  JOIN public.affiliate_offer_docs_v2 d ON d.version=a.version AND d.digest=a.digest
  WHERE a.user_id=(SELECT auth.uid())
 ),CASE WHEN EXISTS(
  SELECT 1 FROM auth.users u JOIN public.affiliates f ON lower(f.email)=lower(u.email) AND f.v2_user_id IS NULL
  WHERE u.id=(SELECT auth.uid()) AND u.email_confirmed_at IS NOT NULL
 ) THEN '{"kind":"legacy"}'::jsonb ELSE '{"kind":"missing"}'::jsonb END)
$$;
REVOKE ALL ON FUNCTION public.affiliate_my_contract_v2() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.affiliate_my_contract_v2() TO authenticated;

CREATE FUNCTION public.affiliate_join_v2(p_name text,p_version text,p_hash text,p_accept boolean) RETURNS uuid
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); mail text; norm text; candidate uuid;
BEGIN
 IF u IS NULL OR p_accept IS DISTINCT FROM true OR length(trim(coalesce(p_name,''))) NOT BETWEEN 2 AND 120
 THEN RAISE EXCEPTION 'Entre e confirme os termos.'; END IF;
 SELECT lower(trim(email)) INTO mail FROM auth.users WHERE id=u AND email_confirmed_at IS NOT NULL;
 IF mail IS NULL OR length(mail)>255 THEN RAISE EXCEPTION 'Confirme seu e-mail.'; END IF;
 norm:=public.affiliate_email_key_v2(mail);
 PERFORM pg_advisory_xact_lock(hashtextextended(norm,1812));
 SELECT id INTO candidate FROM public.affiliates WHERE v2_user_id=u OR (v2_user_id IS NULL AND lower(email)=mail);
 IF candidate IS NOT NULL THEN RETURN candidate; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.affiliate_offer_docs_v2 WHERE version=p_version AND digest=p_hash AND accepting)
 THEN RAISE EXCEPTION 'Adesão indisponível ou contrato desatualizado.'; END IF;
 IF EXISTS(SELECT 1 FROM public.affiliates WHERE v2_email_key=norm OR (v2_user_id IS NULL AND public.affiliate_email_key_v2(email)=norm))
 THEN RAISE EXCEPTION 'Use a conta original ou solicite revisão.'; END IF;
 INSERT INTO public.affiliates(code,name,email,setup_rate,monthly_rate,v2_user_id,v2_email_key)
 VALUES('AG-'||upper(replace(gen_random_uuid()::text,'-','')),trim(p_name),mail,.07,.03,u,norm) RETURNING id INTO candidate;
 INSERT INTO public.affiliate_acceptance_v2(affiliate_id,user_id,version,digest) VALUES(candidate,u,p_version,p_hash);
 RETURN candidate;
END $$;
REVOKE ALL ON FUNCTION public.affiliate_join_v2(text,text,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.affiliate_join_v2(text,text,text,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.affiliate_attach(p_order uuid,p_code text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE f public.affiliates; o public.business_orders; mail text; settled integer;
BEGIN
 SELECT * INTO f FROM public.affiliates WHERE code=upper(trim(p_code)) AND active;
 IF f.id IS NULL THEN RETURN false; END IF;
 SELECT * INTO o FROM public.business_orders WHERE id=p_order AND user_id=auth.uid() AND affiliate_id IS NULL AND paid_at IS NULL FOR UPDATE;
 IF o.id IS NULL THEN RETURN false; END IF;
 SELECT email INTO mail FROM auth.users WHERE id=o.user_id;
 IF o.user_id=f.v2_user_id OR public.affiliate_email_key_v2(f.email) IN (public.affiliate_email_key_v2(o.email),public.affiliate_email_key_v2(mail))
    OR f.v2_email_key=public.affiliate_email_key_v2(mail) THEN RETURN false; END IF;
 IF f.v2_user_id IS NOT NULL THEN
  IF mail IS NULL OR o.setup_session_id IS NOT NULL OR EXISTS(SELECT 1 FROM public.business_orders p
    WHERE p.id<>o.id AND p.paid_at IS NOT NULL AND (p.user_id=o.user_id OR public.affiliate_email_key_v2(p.email) IN (public.affiliate_email_key_v2(o.email),public.affiliate_email_key_v2(mail)))) THEN RETURN false; END IF;
  SELECT count(DISTINCT p.user_id) INTO settled FROM public.affiliate_commissions c JOIN public.business_orders p ON p.id=c.order_id
   WHERE c.affiliate_id=f.id AND c.kind='setup' AND c.status='paid' AND c.v2_reference IS NOT NULL;
  INSERT INTO public.affiliate_rates_v2 VALUES(o.id,CASE WHEN settled>=10 THEN .10 WHEN settled>=5 THEN .085 ELSE .07 END,
    CASE WHEN settled>=10 THEN .05 WHEN settled>=5 THEN .04 ELSE .03 END);
 END IF;
 UPDATE public.business_orders SET affiliate_id=f.id WHERE id=o.id;
 RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.affiliate_record_commission(p_order uuid,p_event text,p_kind text,p_amount integer)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE f public.affiliates; r numeric;
BEGIN
 IF p_kind IS NULL OR p_kind NOT IN ('setup','monthly') OR coalesce(p_amount,0)<=0 THEN RETURN; END IF;
 SELECT a.* INTO f FROM public.business_orders o JOIN public.affiliates a ON a.id=o.affiliate_id WHERE o.id=p_order;
 IF f.id IS NULL OR f.v2_user_id IS NOT NULL THEN RETURN; END IF;
 r:=CASE WHEN p_kind='setup' THEN f.setup_rate ELSE f.monthly_rate END;
 INSERT INTO public.affiliate_commissions(affiliate_id,order_id,event_id,kind,base_cents,rate,commission_cents)
 VALUES(f.id,p_order,p_event,p_kind,p_amount,r,round(p_amount*r)::integer) ON CONFLICT(event_id) DO NOTHING;
END $$;
CREATE FUNCTION public.affiliate_record_v2(p_order uuid,p_event text,p_kind text,p_amount integer,p_reference text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.business_orders; f public.affiliates; r numeric;
BEGIN
 IF p_kind IS NULL OR p_kind NOT IN ('setup','monthly') OR coalesce(p_amount,0)<=0 THEN RETURN; END IF;
 SELECT * INTO o FROM public.business_orders WHERE id=p_order;
 SELECT * INTO f FROM public.affiliates WHERE id=o.affiliate_id;
 IF f.id IS NULL THEN RETURN; END IF;
 IF f.v2_user_id IS NULL THEN PERFORM public.affiliate_record_commission(p_order,p_event,p_kind,p_amount); RETURN; END IF;
 IF o.user_id=f.v2_user_id OR public.affiliate_email_key_v2(o.email) IN (f.v2_email_key,public.affiliate_email_key_v2(f.email))
    OR o.payment_status<>'paid' THEN RETURN; END IF;
 IF p_kind='setup' THEN
  IF p_reference IS NULL OR p_reference !~ '^pi_[a-zA-Z0-9_]+$' OR o.stripe_payment_intent_id IS DISTINCT FROM p_reference THEN RETURN; END IF;
  SELECT setup_rate INTO r FROM public.affiliate_rates_v2 WHERE order_id=o.id;
 ELSE
  IF p_reference IS NULL OR p_reference !~ '^in_[a-zA-Z0-9_]+$' OR o.stripe_subscription_id IS NULL THEN RETURN; END IF;
  SELECT monthly_rate INTO r FROM public.affiliate_rates_v2 WHERE order_id=o.id;
 END IF;
 IF r IS NULL THEN RETURN; END IF;
 INSERT INTO public.affiliate_commissions(affiliate_id,order_id,event_id,kind,base_cents,rate,commission_cents,v2_reference,v2_release_after)
 VALUES(f.id,o.id,p_event,p_kind,p_amount,r,round(p_amount*r)::integer,p_kind||':'||p_reference,now()+interval '30 days')
 ON CONFLICT DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.affiliate_record_v2(uuid,text,text,integer,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.affiliate_record_v2(uuid,text,text,integer,text) TO service_role;

-- Opaque stable references from a verified identity registry; never CPF, CNPJ, Pix or card details.
CREATE TABLE public.affiliate_identity_v2 (
 affiliate_id uuid PRIMARY KEY REFERENCES public.affiliates(id), identity_ref text UNIQUE NOT NULL);
CREATE TABLE public.affiliate_buyer_v2 (
 order_id uuid PRIMARY KEY REFERENCES public.business_orders(id), identity_ref text UNIQUE NOT NULL);
ALTER TABLE public.affiliate_identity_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_buyer_v2 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.affiliate_identity_v2, public.affiliate_buyer_v2 FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.affiliate_review_v2(p_commission uuid,p_allowed boolean,p_protocol text,p_affiliate_ref text,p_buyer_ref text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE c public.affiliate_commissions; actor uuid:=auth.uid();
BEGIN
 IF actor IS NULL OR public.has_role(actor,'admin') IS DISTINCT FROM true THEN RAISE EXCEPTION 'Acesso restrito.'; END IF;
 IF p_allowed IS NULL OR coalesce(p_protocol,'') !~ '^[A-Za-z0-9_-]{6,80}$' THEN RAISE EXCEPTION 'Informe um protocolo interno válido.'; END IF;
 SELECT * INTO c FROM public.affiliate_commissions WHERE id=p_commission FOR UPDATE;
 IF c.id IS NULL OR c.v2_reference IS NULL OR c.status<>'pending' THEN RAISE EXCEPTION 'Comissão não está pendente.'; END IF;
 IF p_allowed AND (c.v2_release_after>now() OR NOT EXISTS(SELECT 1 FROM public.business_orders WHERE id=c.order_id AND payment_status='paid'))
 THEN RAISE EXCEPTION 'Prazo ou confirmação de pagamento pendente.'; END IF;
 IF p_allowed THEN
  IF coalesce(p_affiliate_ref,'') !~ '^AGID-[A-Z0-9]{12,64}$' OR coalesce(p_buyer_ref,'') !~ '^AGID-[A-Z0-9]{12,64}$'
   OR p_affiliate_ref=p_buyer_ref THEN RAISE EXCEPTION 'Titular não verificado ou autoindicação.'; END IF;
  INSERT INTO public.affiliate_identity_v2 VALUES(c.affiliate_id,p_affiliate_ref) ON CONFLICT DO NOTHING;
  IF NOT EXISTS(SELECT 1 FROM public.affiliate_identity_v2 WHERE affiliate_id=c.affiliate_id AND identity_ref=p_affiliate_ref)
   THEN RAISE EXCEPTION 'Titular com cadastro duplicado ou referência divergente.'; END IF;
  INSERT INTO public.affiliate_buyer_v2 VALUES(c.order_id,p_buyer_ref) ON CONFLICT DO NOTHING;
  IF NOT EXISTS(SELECT 1 FROM public.affiliate_buyer_v2 WHERE order_id=c.order_id AND identity_ref=p_buyer_ref)
   THEN RAISE EXCEPTION 'Cliente já atribuído em outro pedido ou titular divergente.'; END IF;
 END IF;
 INSERT INTO public.affiliate_review_v2_log(commission_id,reviewer,eligible,protocol) VALUES(c.id,actor,p_allowed,p_protocol);
 UPDATE public.affiliate_commissions SET v2_reviewed_at=CASE WHEN p_allowed THEN now() ELSE NULL END,
 status=CASE WHEN p_allowed THEN 'pending' ELSE 'canceled' END WHERE id=c.id;
END $$;
REVOKE ALL ON FUNCTION public.affiliate_review_v2(uuid,boolean,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.affiliate_review_v2(uuid,boolean,text,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.affiliate_guard_commission() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF (NEW.affiliate_id,NEW.order_id,NEW.event_id,NEW.kind,NEW.base_cents,NEW.rate,NEW.commission_cents,NEW.created_at,NEW.v2_reference,NEW.v2_release_after)
 IS DISTINCT FROM (OLD.affiliate_id,OLD.order_id,OLD.event_id,OLD.kind,OLD.base_cents,OLD.rate,OLD.commission_cents,OLD.created_at,OLD.v2_reference,OLD.v2_release_after)
 THEN RAISE EXCEPTION 'Valores da comissão não podem ser alterados'; END IF;
 IF OLD.v2_reference IS NOT NULL AND OLD.status='paid' THEN RAISE EXCEPTION 'Repasse já registrado; use conciliação'; END IF;
 IF OLD.v2_reference IS NOT NULL AND NEW.status='paid' AND (OLD.status<>'pending' OR OLD.v2_reviewed_at IS NULL
 OR OLD.v2_release_after>now() OR NOT EXISTS(SELECT 1 FROM public.business_orders WHERE id=OLD.order_id AND payment_status='paid'))
 THEN RAISE EXCEPTION 'Comissão não liberada para repasse'; END IF;
 NEW.paid_at:=CASE WHEN NEW.status='paid' THEN coalesce(NEW.paid_at,now()) ELSE NULL END;
 RETURN NEW;
END $$;
REVOKE UPDATE ON public.affiliate_commissions FROM authenticated;
GRANT UPDATE(status,note) ON public.affiliate_commissions TO authenticated;
CREATE FUNCTION public.affiliate_review_reference_v2(p_commission uuid) RETURNS jsonb
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('reference',v2_reference,'order',order_id)
 FROM public.affiliate_commissions WHERE id=p_commission AND public.has_role(auth.uid(),'admin')
$$;
REVOKE ALL ON FUNCTION public.affiliate_review_reference_v2(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.affiliate_review_reference_v2(uuid) TO authenticated;
REVOKE SELECT ON public.affiliate_commissions FROM authenticated;
GRANT SELECT(id, affiliate_id, order_id, event_id, kind, base_cents, rate, commission_cents, status, paid_at, note, created_at, v2_release_after, v2_reviewed_at)
 ON public.affiliate_commissions TO authenticated;
COMMIT;
