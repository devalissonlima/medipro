import { useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  ArrowLeftRight,
  Building2,
  Check,
  ChevronDown,
  LogOut,
  Menu,
} from "lucide-react"
import { AppBreadcrumb } from "@/components/shared/AppBreadcrumb"
import { BrandLogo } from "@/components/shared/BrandLogo"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useToast } from "@/components/ui/use-toast"
import { ENV } from "@/config/env"
import { useSmartBack } from "@/hooks/useSmartBack"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { realtimeConnectionManager } from "@/lib/realtime"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/authStore"
import type { RealtimeConnectionState } from "@/types/realtime"

interface HeaderProps {
  onToggleMobileMenu: () => void
  showBottomTabBar?: boolean
}

function getMobileHeaderInfo(pathname: string): {
  title: string
  backFallback: string | null
} {
  if (pathname === "/") return { title: "MediPro", backFallback: null }
  if (pathname === "/dashboard") return { title: "Dashboard", backFallback: null }
  if (pathname === "/clientes") return { title: "Clientes", backFallback: null }
  if (pathname === "/servicos") return { title: "Serviços", backFallback: null }
  if (pathname === "/equipe") return { title: "Minha Equipe", backFallback: null }
  if (pathname === "/plano") return { title: "Meu Plano", backFallback: null }
  if (pathname === "/configuracoes")
    return { title: "Configurações", backFallback: null }
  if (
    pathname === "/perfil" ||
    pathname === "/usuario" ||
    pathname === "/minha-conta"
  ) {
    return { title: "Minha Conta", backFallback: null }
  }
  if (pathname === "/medicoes") return { title: "Medições", backFallback: null }
  if (pathname === "/medicoes/nova")
    return { title: "Nova Medição", backFallback: "/medicoes" }
  if (pathname.startsWith("/medicoes/editar/"))
    return { title: "Editar Medição", backFallback: "/medicoes" }
  if (pathname.startsWith("/medicoes/"))
    return { title: "Medição", backFallback: "/medicoes" }

  if (pathname === "/orcamentos")
    return { title: "Orçamentos", backFallback: null }
  if (pathname === "/orcamentos/novo")
    return { title: "Novo Orçamento", backFallback: "/orcamentos" }
  if (/^\/orcamentos\/[^/]+\/editar$/.test(pathname))
    return { title: "Editar Orçamento", backFallback: "/orcamentos" }
  if (pathname.startsWith("/orcamentos/"))
    return { title: "Orçamento", backFallback: "/orcamentos" }

  if (pathname === "/projetos") return { title: "Projetos", backFallback: null }
  if (pathname === "/projetos/novo")
    return { title: "Novo Projeto", backFallback: "/projetos" }
  if (pathname.startsWith("/projetos/"))
    return { title: "Obra", backFallback: "/projetos" }

  return { title: "MediPro", backFallback: null }
}

const REALTIME_INDICATOR_MAP: Record<
  RealtimeConnectionState,
  { label: string; tooltip: string; dotClass: string; textClass: string }
> = {
  connected: {
    label: "Online",
    tooltip: "Sincronização em tempo real ativa",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-700 dark:text-emerald-300",
  },
  connecting: {
    label: "Conectando",
    tooltip: "Conectando ao servidor em tempo real...",
    dotClass: "bg-amber-500 animate-pulse",
    textClass: "text-amber-700 dark:text-amber-300",
  },
  reconnecting: {
    label: "Sincronizando",
    tooltip: "Reconectando ao servidor em tempo real...",
    dotClass: "bg-amber-500 animate-pulse",
    textClass: "text-amber-700 dark:text-amber-300",
  },
  disconnected: {
    label: "Offline",
    tooltip: "Sincronização em tempo real desconectada",
    dotClass: "bg-muted-foreground/60",
    textClass: "text-muted-foreground",
  },
}

export function Header({
  onToggleMobileMenu,
  showBottomTabBar = true,
}: HeaderProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const goBack = useSmartBack("/")
  const { toast } = useToast()
  const {
    user,
    workspaces,
    activeWorkspace,
    activeTenantId,
    selectWorkspace,
    logout,
  } = useAuthStore()

  const [realtimeState, setRealtimeState] = useState<RealtimeConnectionState>(
    () => realtimeConnectionManager.getState()
  )

  useEffect(() => {
    setRealtimeState(realtimeConnectionManager.getState())
    return realtimeConnectionManager.onStateChange((next) => {
      setRealtimeState(next)
    })
  }, [])

  const workspaceTitle =
    activeWorkspace?.name ||
    activeWorkspace?.companyName ||
    user?.companyName ||
    "Workspace"

  const handleSwitchWorkspace = async (tenantId: string) => {
    if (tenantId === activeTenantId) return
    try {
      await selectWorkspace(tenantId)
      navigate("/", { replace: true })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao trocar workspace",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  const realtimeIndicator = REALTIME_INDICATOR_MAP[realtimeState]
  const hasRealtimeHub = Boolean(ENV.realtimeHubUrl)
  const mobileHeader = getMobileHeaderInfo(location.pathname)

  return (
    <header className="sticky top-0 z-20 flex h-14 w-full shrink-0 items-center justify-between gap-2 md:gap-3 border-b border-border bg-card/85 px-4 backdrop-blur-md sm:px-6 lg:px-8 print:hidden">
      <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleMobileMenu}
          className={cn(
            "text-muted-foreground hover:text-foreground -ml-1.5 shrink-0",
            showBottomTabBar ? "hidden md:inline-flex lg:hidden" : "hidden md:inline-flex lg:hidden"
          )}
          aria-label="Abrir menu lateral"
        >
          <Menu className="h-5 w-5" strokeWidth={1.75} />
        </Button>

        {/* Mobile compacto (< 768px) */}
        <div className="flex items-center gap-2 min-w-0 flex-1 md:hidden">
          {mobileHeader.backFallback ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => goBack(mobileHeader.backFallback!)}
              className="h-11 w-11 -ml-2.5 shrink-0 text-foreground"
              aria-label="Voltar"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
            </Button>
          ) : (
            <BrandLogo collapsed size="sm" tone="adaptive" />
          )}
          <span className="font-display text-sm font-bold text-foreground truncate">
            {mobileHeader.title}
          </span>
        </div>

        {/* Tablet & Desktop (md:+) */}
        <div className="hidden md:flex min-w-0 flex-1">
          <AppBreadcrumb />
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-2.5 shrink-0">
        {hasRealtimeHub && (
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  aria-label={realtimeIndicator.tooltip}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-medium select-none"
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full shrink-0",
                      realtimeIndicator.dotClass
                    )}
                  />
                  <span className={cn("hidden xl:inline", realtimeIndicator.textClass)}>
                    {realtimeIndicator.label}
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {realtimeIndicator.tooltip}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 h-10 md:min-h-0 md:h-9 gap-1.5 md:gap-2 border-border bg-secondary/40 text-foreground hover:bg-secondary/80 px-2.5 md:px-3"
            >
              <Building2
                className="h-3.5 w-3.5 text-primary shrink-0"
                strokeWidth={1.75}
              />
              <span className="max-w-[110px] sm:max-w-[160px] md:max-w-[190px] truncate text-xs font-semibold">
                {workspaceTitle}
              </span>
              {user?.role && (
                <StatusBadge
                  status={user.role}
                  showDot={false}
                  size="sm"
                  className="hidden md:inline-flex"
                />
              )}
              <ChevronDown
                className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                strokeWidth={1.75}
              />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Workspaces Acessíveis
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            {workspaces.map((ws) => {
              const isSelected = ws.tenantId === activeTenantId
              return (
                <DropdownMenuItem
                  key={ws.tenantId}
                  disabled={ws.status !== "active"}
                  onSelect={() => void handleSwitchWorkspace(ws.tenantId)}
                  className={cn(
                    "flex items-center justify-between gap-2 cursor-pointer py-2",
                    isSelected && "bg-primary/10"
                  )}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {ws.name || ws.companyName}
                    </p>
                    {ws.companyName && ws.companyName !== ws.name && (
                      <p className="text-[10px] text-muted-foreground truncate">
                        Comercial: {ws.companyName}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <StatusBadge
                        status={ws.effectiveRole}
                        showDot={false}
                        size="sm"
                      />
                      {ws.planName && (
                        <span className="text-[10px] text-muted-foreground truncate">
                          · {ws.planName}
                        </span>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <Check
                      className="h-3.5 w-3.5 text-primary shrink-0"
                      strokeWidth={2}
                    />
                  )}
                </DropdownMenuItem>
              )
            })}

            {workspaces.length > 1 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => navigate("/selecionar-workspace")}
                  className="gap-2 text-xs cursor-pointer"
                >
                  <ArrowLeftRight
                    className="h-3.5 w-3.5 text-muted-foreground"
                    strokeWidth={1.75}
                  />
                  <span>Gerenciar seleção de workspace</span>
                </DropdownMenuItem>
              </>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => void handleLogout()}
              className="gap-2 text-xs text-rose-600 dark:text-rose-400 focus:text-rose-700 dark:focus:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Sair da plataforma</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
