import * as React from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from "lucide-react"
import { BrandLogo } from "@/components/shared/BrandLogo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/components/ui/use-toast"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"

const ROLE_LABELS: Record<string, string> = {
  MASTER: "Master Global",
  MANAGER: "Gestor / Admin",
  PROJECT_SUPERVISOR: "Encarregado de Obras",
  MEMBER: "Equipe de Campo",
  SOLO: "Autônomo",
}

export function WorkspaceSelectorPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const {
    authProfile,
    workspaces,
    activeTenantId,
    isBootstrapping,
    selectWorkspace,
    refreshWorkspaces,
    logout,
  } = useAuthStore()

  const [selectingId, setSelectingId] = React.useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = React.useState(false)

  const handleSelectWorkspace = async (tenantId: string) => {
    setSelectingId(tenantId)
    try {
      const selected = await selectWorkspace(tenantId)
      if (!selected) {
        toast({
          variant: "destructive",
          title: "Workspace indisponível",
          description: "Não foi possível carregar os dados deste workspace.",
        })
        return
      }
      navigate("/", { replace: true })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao acessar workspace",
        description: getApiErrorMessage(error),
      })
    } finally {
      setSelectingId(null)
    }
  }

  const handleRefreshList = async () => {
    setIsRefreshing(true)
    try {
      await refreshWorkspaces()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Falha ao atualizar workspaces",
        description: getApiErrorMessage(error),
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4 sm:p-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-15 pointer-events-none" />

      <div className="relative z-10 w-full max-w-3xl space-y-6">
        <div
          data-sidebar="true"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-sidebar/95 border border-sidebar-border rounded-2xl p-5 shadow-xl"
        >
          <div className="flex items-center gap-3.5">
            <BrandLogo collapsed size="md" tone="light-on-dark" />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                Selecione seu Workspace
              </h1>
              <p className="text-xs text-slate-400">
                {authProfile
                  ? `Conectado como ${authProfile.fullName} (${authProfile.email})`
                  : "Escolha a empresa ou ambiente autônomo para operar"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshList}
              disabled={isRefreshing || Boolean(selectingId)}
              className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white gap-1.5 text-xs"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              Atualizar
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              disabled={Boolean(selectingId)}
              className="text-slate-300 hover:text-rose-400 hover:bg-rose-500/10 gap-1.5 text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </Button>
          </div>
        </div>

        {isBootstrapping || isRefreshing ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 2 }).map((_, idx) => (
              <Card
                key={idx}
                className="border-slate-800 bg-slate-900/80 text-slate-100"
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-xl bg-slate-800" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-40 bg-slate-800" />
                      <Skeleton className="h-3 w-24 bg-slate-800" />
                    </div>
                  </div>
                  <Skeleton className="h-9 w-full bg-slate-800" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : workspaces.length === 0 ? (
          <Card className="border-slate-800 bg-slate-900/90 text-slate-100">
            <CardContent className="p-8 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-amber-400">
                <Building2 className="h-6 w-6" />
              </div>
              <h2 className="text-base font-semibold text-white">
                Nenhum workspace ativo vinculado
              </h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Sua conta autenticou na plataforma, mas ainda não possui vínculo
                ativo com nenhuma empresa ou ambiente MediPro. Solicite ao gestor
                da sua empresa a ativação do seu acesso.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workspaces.map((ws) => {
              const displayName = ws.name || ws.companyName || "Workspace"
              const isCurrent = activeTenantId === ws.tenantId
              const isSelectingThis = selectingId === ws.tenantId
              const isDisabled = ws.status !== "active" || Boolean(selectingId)

              return (
                <Card
                  key={ws.tenantId}
                  className={`border transition-colors bg-slate-900/90 text-slate-100 ${
                    isCurrent
                      ? "border-amber-500/60 ring-1 ring-amber-500/30"
                      : "border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {ws.logoUrl ? (
                            <img
                              src={ws.logoUrl}
                              alt={displayName}
                              className="h-11 w-11 rounded-xl object-contain bg-white p-1 border border-slate-700 shrink-0"
                            />
                          ) : (
                            <div
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white font-bold text-sm shadow-sm"
                              style={{
                                backgroundColor: ws.primaryColor || "#f59e0b",
                              }}
                            >
                              {displayName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-white truncate">
                              {displayName}
                            </h3>
                            <p className="text-[11px] text-slate-400 truncate">
                              @{ws.slug}
                            </p>
                            {ws.companyName && ws.companyName !== displayName && (
                              <p className="text-[11px] text-slate-400 truncate">
                                Comercial: {ws.companyName}
                              </p>
                            )}
                          </div>
                        </div>

                        {isCurrent && (
                          <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px] gap-1 shrink-0">
                            <CheckCircle2 className="h-3 w-3" />
                            Ativo
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="border-slate-700 bg-slate-800/80 text-slate-200 text-[11px] gap-1"
                        >
                          {ws.tenantType === "solo" ? (
                            <UserCheck className="h-3 w-3 text-amber-400" />
                          ) : (
                            <ShieldCheck className="h-3 w-3 text-amber-400" />
                          )}
                          {ROLE_LABELS[ws.effectiveRole] || ws.effectiveRole}
                        </Badge>

                        {ws.planName && (
                          <Badge
                            variant="outline"
                            className="border-slate-700 bg-slate-800/50 text-slate-300 text-[11px]"
                          >
                            {ws.planName}
                          </Badge>
                        )}

                        {ws.status !== "active" && (
                          <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 text-[11px]">
                            {ws.status}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <Button
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleSelectWorkspace(ws.tenantId)}
                      className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold h-9 gap-2"
                    >
                      <span>
                        {isSelectingThis
                          ? "Carregando ambiente..."
                          : isCurrent
                            ? "Continuar neste workspace"
                            : "Acessar workspace"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
