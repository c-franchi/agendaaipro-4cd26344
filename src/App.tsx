import Project from "./pages/Project";
import RouteScroll from "./components/RouteScroll";
import MyOrders from "./pages/MyOrders";
import PasswordRecoveryGate from "./components/auth/PasswordRecoveryGate";
import AffiliateOAuthReturn from "./components/auth/AffiliateOAuthReturn";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import FAQ from "./pages/FAQ";
import Admin from "./pages/Admin";
import Terms from "./pages/Terms";
import AffiliateTerms from "./pages/AffiliateTerms";
import Privacy from "./pages/Privacy";
import Auth from "./pages/Auth";
import PaymentSuccess from "./pages/PaymentSuccess";
import MySubscription from "./pages/MySubscription";
import MyProfile from "./pages/MyProfile";
import Affiliate from "./pages/Affiliate";
import NotFound from "./pages/NotFound";
import CookieConsentBanner from "./components/CookieConsentBanner";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <RouteScroll />
        <PasswordRecoveryGate>
        <Routes>
          <Route path="/" element={<AffiliateOAuthReturn><Index /></AffiliateOAuthReturn>} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/termos" element={<Terms />} />
          <Route path="/termos-afiliados" element={<AffiliateTerms />} />
          <Route path="/privacidade" element={<Privacy />} />
          <Route path="/payment-success" element={<PaymentSuccess />} />
          <Route path="/minha-assinatura" element={<MySubscription />} />
          <Route path="/meus-pedidos" element={<MyOrders />} />
          <Route path="/meus-pedidos/:orderId/:step" element={<Project />} />
          <Route path="/admin/pedidos/:orderId/:step" element={<Project />} />
          <Route path="/meu-perfil" element={<MyProfile />} />
          <Route path="/afiliado" element={<Affiliate />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </PasswordRecoveryGate>
        {/* LGPD Cookie Consent Banner */}
        <CookieConsentBanner />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
