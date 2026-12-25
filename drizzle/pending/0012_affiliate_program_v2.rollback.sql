BEGIN;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.affiliate_acceptance_v2) OR EXISTS(SELECT 1 FROM public.affiliate_rates_v2) OR EXISTS(SELECT 1 FROM public.affiliate_review_v2_log) OR EXISTS(SELECT 1 FROM public.affiliate_commissions WHERE v2_reference IS NOT NULL)
 THEN RAISE EXCEPTION 'Não remova a auditoria; feche novas adesões e preserve a operação.'; END IF;
END $$;
DROP FUNCTION public.affiliate_review_reference_v2(uuid);
DROP FUNCTION public.affiliate_review_v2(uuid,boolean,text,text,text);
DROP FUNCTION public.affiliate_record_v2(uuid,text,text,integer,text);
DROP FUNCTION public.affiliate_join_v2(text,text,text,boolean);
DROP TRIGGER affiliate_offer_document_immutable ON public.affiliate_offer_docs_v2;
DROP FUNCTION public.affiliate_protect_offer_document_v2();
DROP FUNCTION public.affiliate_my_contract_v2();
DROP FUNCTION public.affiliate_offer_v2();
DROP POLICY "Affiliate reads own" ON public.affiliates;
DROP POLICY "Affiliate reads own commissions" ON public.affiliate_commissions;
CREATE POLICY "Affiliate reads own" ON public.affiliates FOR SELECT TO authenticated
 USING (email IS NOT NULL AND lower(email)=lower(auth.jwt()->>'email'));
CREATE POLICY "Affiliate reads own commissions" ON public.affiliate_commissions FOR SELECT TO authenticated
 USING (affiliate_id IN (SELECT id FROM public.affiliates WHERE email IS NOT NULL AND lower(email)=lower(auth.jwt()->>'email')));
CREATE OR REPLACE FUNCTION public.affiliate_guard_commission() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF (NEW.affiliate_id,NEW.order_id,NEW.event_id,NEW.kind,NEW.base_cents,NEW.rate,NEW.commission_cents,NEW.created_at)
   IS DISTINCT FROM (OLD.affiliate_id,OLD.order_id,OLD.event_id,OLD.kind,OLD.base_cents,OLD.rate,OLD.commission_cents,OLD.created_at)
 THEN RAISE EXCEPTION 'Valores da comissão não podem ser alterados'; END IF;
 NEW.paid_at:=CASE WHEN NEW.status='paid' THEN coalesce(NEW.paid_at,now()) ELSE NULL END;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.affiliate_attach(p_order uuid,p_code text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a uuid;
BEGIN
 SELECT id INTO a FROM affiliates WHERE code=upper(trim(p_code)) AND active;
 IF a IS NULL THEN RETURN false; END IF;
 UPDATE business_orders SET affiliate_id=a WHERE id=p_order AND user_id=auth.uid() AND affiliate_id IS NULL AND paid_at IS NULL;
 RETURN FOUND;
END $$;
CREATE OR REPLACE FUNCTION public.affiliate_record_commission(p_order uuid,p_event text,p_kind text,p_amount integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE af affiliates; r numeric;
BEGIN
 IF p_kind NOT IN ('setup','monthly') OR coalesce(p_amount,0)<=0 THEN RETURN; END IF;
 SELECT f.* INTO af FROM business_orders o JOIN affiliates f ON f.id=o.affiliate_id WHERE o.id=p_order;
 IF af.id IS NULL THEN RETURN; END IF;
 r:=CASE WHEN p_kind='setup' THEN af.setup_rate ELSE af.monthly_rate END;
 INSERT INTO affiliate_commissions(affiliate_id,order_id,event_id,kind,base_cents,rate,commission_cents)
 VALUES(af.id,p_order,p_event,p_kind,p_amount,r,round(p_amount*r)::integer) ON CONFLICT (event_id) DO NOTHING;
END $$;
DROP FUNCTION public.affiliate_email_key_v2(text);
DROP INDEX public.affiliate_v2_settled_idx;
ALTER TABLE public.affiliate_commissions DROP COLUMN v2_reference, DROP COLUMN v2_release_after, DROP COLUMN v2_reviewed_at;
GRANT SELECT, UPDATE ON public.affiliate_commissions TO authenticated;
ALTER TABLE public.affiliates DROP COLUMN v2_user_id, DROP COLUMN v2_email_key;
DROP TABLE public.affiliate_identity_v2, public.affiliate_buyer_v2, public.affiliate_review_v2_log, public.affiliate_rates_v2, public.affiliate_acceptance_v2, public.affiliate_offer_docs_v2;
COMMIT;
