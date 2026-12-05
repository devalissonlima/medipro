import { NavLink, useNavigate } from "react-router-dom"
import {
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from "lucide-react"

import { BrandLogo } from "@/components/shared/BrandLogo"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { getAuthorizedNavItems } from "@/config/navigation"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/authStore"

interface SidebarProps {
  collapsed?: boolean
  onToggleCollapse?: () => void
  onNavigate?: () => void
  className?: string
}

export function Sidebar({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  className,
}: SidebarProps) {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const authorizedNavItems = getAuthorizedNavItems(user?.role)

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "MP"

  const handleProfileClick = () => {
    navigate("/perfil")
    onNavigate?.()
  }

  const canAccessSettings =
    user?.role === "MANAGER" ||
    user?.role === "MASTER" ||
    user?.role === "SOLO"

  return (
    <TooltipProvider delayDuration={120}>
      <aside
        data-sidebar="true"
        className={cn(
          "flex flex-col h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border shrink-0 select-none transition-[width] duration-200 ease-out",
          collapsed ? "w-[74px]" : "w-[264px]",
          className
        )}
      >
        {/* Topo: Logotipo SVG e Botão Recolher */}
        <div
          className={cn(
            "border-b border-sidebar-border bg-black/15",
            collapsed
              ? "px-3 py-4 flex flex-col items-center gap-2.5"
              : "px-5 py-4 flex items-center justify-between gap-2"
          )}
        >
          <BrandLogo collapsed={collapsed} size="md" tone="light-on-dark" />

          {onToggleCollapse && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="unstyled"
                  size="auto"
                  onClick={onToggleCollapse}
                  aria-label={
                    collapsed ? "Expandir menu lateral" : "Recolher menu lateral"
                  }
                  className={cn(
                    "inline-flex items-center justify-center rounded-lg p-1.5 text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors",
                    collapsed && "w-9 h-7"
                  )}
                >
                  {collapsed ? (
                    <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* Meio: Menu de Navegação (Filtrado por RBAC) */}
        <div
          className={cn(
            "flex-1 overflow-y-auto py-4 space-y-1.5",
            collapsed ? "px-2.5" : "px-3.5"
          )}
        >
          {!collapsed && (
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-sidebar-muted/80">
              Menu Principal
            </div>
          )}

          <nav className="space-y-1">
            {authorizedNavItems.map((item) => {
              const Icon = item.icon

              const linkNode = (
                <NavLink
                  key={item.href}
                  to={item.href}
                  end={item.href === "/"}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "group relative flex items-center rounded-lg text-[13px] font-medium transition-colors duration-150 select-none overflow-hidden",
                      collapsed
                        ? "justify-center h-10 w-10 mx-auto px-0"
                        : "gap-3 px-3 py-2.5",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold shadow-2xs before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-sidebar-accent-foreground"
                        : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        strokeWidth={1.75}
                        className={cn(
                          "h-[18px] w-[18px] shrink-0 transition-colors",
                          isActive
                            ? "text-sidebar-accent-foreground"
                            : "text-sidebar-muted group-hover:text-sidebar-foreground"
                        )}
                      />
                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.title}</span>
                          {isActive && (
                            <ChevronRight
                              className="h-3.5 w-3.5 text-sidebar-accent-foreground/80 shrink-0"
                              strokeWidth={1.75}
                            />
                          )}
                        </>
                      )}
                    </>
                  )}
                </NavLink>
              )

              if (collapsed) {
                return (
                  <Tooltip key={item.href}>
                    <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                    <TooltipContent side="right">{item.title}</TooltipContent>
                  </Tooltip>
                )
              }

              return linkNode
            })}
          </nav>
        </div>

        {/* Item Configurações */}
        {canAccessSettings && (
          <div
            className={cn(
              "py-2.5 border-t border-sidebar-border bg-black/10",
              collapsed ? "px-2.5" : "px-3.5"
            )}
          >
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <NavLink
                    to="/configuracoes"
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "group relative flex items-center justify-center h-10 w-10 mx-auto rounded-lg text-[13px] font-medium transition-colors duration-150 select-none overflow-hidden",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-sidebar-accent-foreground"
                          : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                      )
                    }
                  >
                    <Settings className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </NavLink>
                </TooltipTrigger>
                <TooltipContent side="right">Configurações</TooltipContent>
              </Tooltip>
            ) : (
              <NavLink
                to="/configuracoes"
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors duration-150 select-none overflow-hidden",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-sidebar-accent-foreground"
                      : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Settings
                      strokeWidth={1.75}
                      className={cn(
                        "h-[18px] w-[18px] shrink-0 transition-colors",
                        isActive
                          ? "text-sidebar-accent-foreground"
                          : "text-sidebar-muted group-hover:text-sidebar-foreground"
                      )}
                    />
                    <span className="flex-1 truncate">Configurações</span>
                    {isActive && (
                      <ChevronRight
                        className="h-3.5 w-3.5 text-sidebar-accent-foreground/80 shrink-0"
                        strokeWidth={1.75}
                      />
                    )}
                  </>
                )}
              </NavLink>
            )}
          </div>
        )}

        {/* Rodapé da Sidebar: Perfil do Usuário */}
        <div className="p-2.5 border-t border-sidebar-border bg-black/20">
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="unstyled"
                  size="auto"
                  onClick={handleProfileClick}
                  aria-label="Ver perfil e aparência da conta"
                  className="group flex w-full items-center justify-center rounded-xl p-1.5 transition-colors hover:bg-sidebar-accent/70 focus-visible:ring-1 focus-visible:ring-primary/50"
                >
                  <Avatar className="h-9 w-9 border border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground font-bold transition-transform group-hover:scale-105">
                    <AvatarImage src={user?.avatarUrl} alt={user?.name} />
                    <AvatarFallback>{userInitials}</AvatarFallback>
                  </Avatar>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {user?.name || "Minha Conta"}
              </TooltipContent>
            </Tooltip>
          ) : (
            <Button
              type="button"
              variant="unstyled"
              size="auto"
              onClick={handleProfileClick}
              className="group flex w-full items-center gap-3 rounded-xl p-2 text-left border border-transparent transition-colors duration-150 hover:bg-sidebar-accent/70 hover:border-sidebar-border focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/50"
              title="Ver perfil e opções da conta"
            >
              <Avatar className="h-9 w-9 shrink-0 border border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground font-bold transition-transform group-hover:scale-105">
                <AvatarImage src={user?.avatarUrl} alt={user?.name} />
                <AvatarFallback>{userInitials}</AvatarFallback>
              </Avatar>

              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-semibold text-sidebar-foreground truncate">
                  {user?.name || "Usuário MediPro"}
                </span>
                <span className="text-[11px] text-sidebar-muted truncate group-hover:text-sidebar-foreground/80">
                  {user?.email || "usuario@medipro.com.br"}
                </span>
              </div>

              <ChevronRight
                strokeWidth={1.75}
                className="h-4 w-4 shrink-0 text-sidebar-muted transition-transform group-hover:translate-x-0.5 group-hover:text-sidebar-foreground"
              />
            </Button>
          )}
        </div>
      </aside>
    </TooltipProvider>
  )
}
