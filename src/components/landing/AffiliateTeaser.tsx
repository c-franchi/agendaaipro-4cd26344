import { Link } from "react-router-dom";
import { Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";

const AffiliateTeaser = ({ placement = "home" }: { placement?: "home" | "account" }) => {
  const inAccount = placement === "account";

  return (
    <section
      aria-label="Programa de afiliados"
      className={inAccount ? "" : "container px-4 py-8"}
    >
      <div className="mx-auto flex flex-col gap-4 rounded-xl border border-border/60 bg-card p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex flex-1 items-start gap-3">
          <Handshake aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <h2 className="font-semibold text-foreground">Programa de afiliados</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Indique o AgendaAÍ Pro e ganhe comissão sobre os pagamentos dos clientes indicados.
            </p>
          </div>
        </div>
        <Button asChild variant="outline" className="w-full shrink-0 sm:w-auto">
          <Link to="/afiliado">Saiba como participar</Link>
        </Button>
      </div>
    </section>
  );
};

export default AffiliateTeaser;
