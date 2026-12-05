import { NavLink, useLocation } from "react-router-dom"
import {
  Briefcase,
  File,
  Layers,
  LayoutDashboard,
  Menu,
  ReceiptText,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/authStore"

interface BottomTabBarProps {
  isMenuOpen: boolean
  onOpenMenu: () => void
}

interface TabItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

export function BottomTabBar({ isMenuOpen, onOpenMenu }: BottomTabBarProps) {
  const location = useLocation()
  const user = useAuthStore((s) => s.user)
  const isMember = user?.role === "MEMBER"

  const primaryTabs: TabItem[] = isMember
    ? [
        { label: "Início", to: "/", icon: LayoutDashboard, end: true },
        { label: "Projetos", to: "/projetos", icon: Briefcase },
        { label: "Medições", to: "/medicoes", icon: File },
        { label: "Serviços", to: "/servicos", icon: Layers },
      ]
    : [
        { label: "Início", to: "/", icon: LayoutDashboard, end: true },
        { label: "Projetos", to: "/projetos", icon: Briefcase },
        { label: "Medições", to: "/medicoes", icon: File },
        { label: "Orçamentos", to: "/orcamentos", icon: ReceiptText },
      ]

  const isOnMenuRoute = [
    "/clientes",
    "/dashboard",
    "/equipe",
    "/plano",
    "/configuracoes",
    "/perfil",
    "/usuario",
    "/minha-conta",
    ...(!isMember ? ["/servicos"] : []),
  ].some(
    (prefix) =>
      location.pathname === prefix ||
      location.pathname.startsWith(`${prefix}/`)
  )

  const menuActive = isMenuOpen || isOnMenuRoute

  return (
    <nav
      aria-label="Navegação rápida mobile"
      className="fixed bottom-0 inset-x-0 z-30 border-t border-border bg-card/90 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-stretch px-1">
        {primaryTabs.map((tab) => {
          const Icon = tab.icon
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  "relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] transition-colors select-none active:scale-95",
                  isActive
                    ? "text-primary font-semibold"
                    : "text-muted-foreground font-medium hover:text-foreground"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-0.5 w-6 rounded-full bg-primary"
                    />
                  )}
                  <Icon
                    className={cn(
                      "h-5 w-5 shrink-0",
                      isActive ? "text-primary" : "text-muted-foreground"
                    )}
                    strokeWidth={isActive ? 2.1 : 1.75}
                  />
                  <span className="truncate max-w-full leading-none">
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
          )
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir menu completo"
          aria-expanded={isMenuOpen}
          className={cn(
            "relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] transition-colors select-none active:scale-95",
            menuActive
              ? "text-primary font-semibold"
              : "text-muted-foreground font-medium hover:text-foreground"
          )}
        >
          {menuActive && (
            <span
              aria-hidden="true"
              className="absolute top-0 h-0.5 w-6 rounded-full bg-primary"
            />
          )}
          <Menu
            className={cn(
              "h-5 w-5 shrink-0",
              menuActive ? "text-primary" : "text-muted-foreground"
            )}
            strokeWidth={menuActive ? 2.1 : 1.75}
          />
          <span className="truncate max-w-full leading-none">Menu</span>
        </button>
      </div>
    </nav>
  )
}
