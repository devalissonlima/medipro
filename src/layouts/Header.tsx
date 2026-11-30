import { useNavigate } from "react-router-dom"
import {
  ArrowLeftRight,
  Building2,
  Check,
  ChevronDown,
  LogOut,
  Menu,
} from "lucide-react"
import { AppBreadcrumb } from "@/components/shared/AppBreadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/components/ui/use-toast"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"

interface HeaderProps {
  onToggleMobileMenu: () => void
}

export function Header({ onToggleMobileMenu }: HeaderProps) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const {
    user,
    workspaces,
    activeWorkspace,
    activeTenantId,
    selectWorkspace,
    logout,
  } = useAuthStore()

  const workspaceTitle =
    activeWorkspace?.companyName ||
    activeWorkspace?.name ||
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

  return (
    <header className="sticky top-0 z-20 flex h-14 w-full items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-md sm:px-6 print:hidden">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleMobileMenu}
          className="lg:hidden text-slate-600 hover:bg-slate-100 -ml-1.5"
          aria-label="Abrir menu lateral"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <AppBreadcrumb />
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-2 border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
            >
              <Building2 className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span className="max-w-[140px] sm:max-w-[200px] truncate text-xs font-semibold">
                {workspaceTitle}
              </span>
              {user?.role && (
                <Badge
                  variant="secondary"
                  className="hidden sm:inline-flex text-[10px] px-1.5 py-0 h-4 bg-slate-200/80 text-slate-700"
                >
                  {user.role}
                </Badge>
              )}
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-slate-500">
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
                  className="flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {ws.companyName || ws.name}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {ws.effectiveRole}
                      {ws.planName ? ` · ${ws.planName}` : ""}
                    </p>
                  </div>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-amber-600 shrink-0" />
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
                  <ArrowLeftRight className="h-3.5 w-3.5 text-slate-500" />
                  <span>Gerenciar seleção de workspace</span>
                </DropdownMenuItem>
              </>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => void handleLogout()}
              className="gap-2 text-xs text-rose-600 focus:text-rose-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair da plataforma</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
