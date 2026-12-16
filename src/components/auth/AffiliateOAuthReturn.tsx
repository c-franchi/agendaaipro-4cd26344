import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AFFILIATE_LOGIN_PATH, AFFILIATE_PATH, clearAffiliateOAuth, hasAffiliateOAuth } from "@/lib/affiliate-oauth-return";

// Mounted only on the normal Google return page, inside PasswordRecoveryGate.
export default function AffiliateOAuthReturn({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [returning] = useState(() => {
    try { return hasAffiliateOAuth(window.sessionStorage); } catch { return false; }
  });

  useEffect(() => {
    if (!returning) return;
    let active = true;

    function finish(signedIn: boolean) {
      if (!active) return;
      try { clearAffiliateOAuth(window.sessionStorage); } catch { /* storage unavailable */ }
      if (!signedIn) toast.error("Não foi possível concluir o login de afiliado. Tente entrar novamente.");
      navigate(signedIn ? AFFILIATE_PATH : AFFILIATE_LOGIN_PATH, { replace: true });
    }

    // getSession waits for Supabase to finish reading the OAuth callback.
    // Never look at or store credentials ourselves.
    void supabase.auth.getSession().then(
      ({ data, error }) => finish(!error && Boolean(data.session?.user)),
      () => finish(false),
    );
    return () => { active = false; };
  }, [navigate, returning]);

  if (returning) return <main className="container py-12" role="status">Abrindo a Área do Afiliado…</main>;
  return <>{children}</>;
}
