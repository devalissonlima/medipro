import { CheckCircle2, ShieldCheck, Zap } from "lucide-react"
import { BrandLogo } from "@/components/shared/BrandLogo"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { LoginForm } from "./components/LoginForm"
import { LoginShowcaseCanvas } from "./components/LoginShowcaseCanvas"

export function LoginPage() {
  const isDesktopOrTablet = useMediaQuery("(min-width: 768px)")

  return (
    <div className="min-h-[100dvh] w-full flex bg-card text-foreground overflow-x-clip">
      {/* Coluna Esquerda — Painel de Autenticação */}
      <main className="w-full md:w-[440px] lg:w-[480px] shrink-0 flex flex-col justify-between bg-card md:border-r md:border-border/60 md:shadow-[12px_0_40px_-16px_rgba(15,23,42,0.14)] dark:md:shadow-[12px_0_40px_-16px_rgba(0,0,0,0.5)] px-5 sm:px-8 md:px-10 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:py-10 relative z-10">
        <div className="flex justify-center md:justify-start">
          <BrandLogo size="md" tone="adaptive" />
        </div>

        <div className="my-auto w-full max-w-[380px] mx-auto py-8">
          <LoginForm />
        </div>

        <footer className="space-y-3 pt-4 border-t border-border/50">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Medições Precisas</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Aprovação Ágil</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Dados Seguros</span>
            </span>
          </div>

          <p className="text-center md:text-left text-[11px] text-muted-foreground/80">
            MediPro SaaS &copy; {new Date().getFullYear()} — Plataforma Especializada para Construção &amp; Reformas
          </p>
        </footer>
      </main>

      {/* Coluna Direita — Palco Cinematográfico (montado apenas >= 768px) */}
      {isDesktopOrTablet && <LoginShowcaseCanvas />}
    </div>
  )
}
