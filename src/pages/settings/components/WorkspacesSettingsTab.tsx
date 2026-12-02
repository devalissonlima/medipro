import { useEffect, useState } from "react"
import {
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  Layers,
  Save,
  ShieldCheck,
  User,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/components/ui/use-toast"
import {
  useCurrentTenant,
  useUpdateCurrentTenant,
  useWorkspaces,
} from "@/hooks/api/useTenancy"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"

const ROLE_LABELS: Record<string, string> = {
  MASTER: "Master",
  MANAGER: "Gestor (Admin)",
  PROJECT_SUPERVISOR: "Encarregado de Obra",
  MEMBER: "Membro / Instalador",
  SOLO: "Autônomo (SOLO)",
}

const TENANT_STATUS_LABELS: Record<string, { label: string; className: string }> =
  {
    active: {
      label: "Ativo",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    suspended: {
      label: "Suspenso",
      className: "bg-amber-50 text-amber-700 border-amber-200",
    },
    cancelled: {
      label: "Cancelado",
      className: "bg-rose-50 text-rose-700 border-rose-200",
    },
  }

export function WorkspacesSettingsTab() {
  const { toast } = useToast()
  const { data: currentTenant, isLoading: isLoadingCurrent } = useCurrentTenant()
  const { data: workspaces = [], isLoading: isLoadingWorkspaces } =
    useWorkspaces()
  const updateTenantMutation = useUpdateCurrentTenant()

  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  const selectWorkspace = useAuthStore((s) => s.selectWorkspace)
  const refreshWorkspaces = useAuthStore((s) => s.refreshWorkspaces)
  const refreshCurrentWorkspaceDetails = useAuthStore(
    (s) => s.refreshCurrentWorkspaceDetails
  )

  const [workspaceName, setWorkspaceName] = useState("")
  const [nameError, setNameError] = useState("")
  const [switchingId, setSwitchingId] = useState<string | null>(null)

  useEffect(() => {
    if (currentTenant?.name) {
      setWorkspaceName(currentTenant.name)
    }
  }, [currentTenant?.name])

  const trimmedName = workspaceName.trim()
  const hasChanges = Boolean(
    currentTenant && trimmedName && trimmedName !== currentTenant.name
  )

  const handleRenameWorkspace = async (e: React.FormEvent) => {
    e.preventDefault()

    if (trimmedName.length < 2) {
      setNameError("Informe um nome com ao menos 2 caracteres para o workspace.")
      return
    }
    if (trimmedName.length > 160) {
      setNameError("O nome do workspace deve ter no máximo 160 caracteres.")
      return
    }

    setNameError("")

    try {
      await updateTenantMutation.mutateAsync({ name: trimmedName })
      await refreshWorkspaces()
      await refreshCurrentWorkspaceDetails()
      toast({
        title: "Workspace atualizado!",
        description: `O nome do workspace agora é "${trimmedName}".`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao renomear workspace",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleSwitchWorkspace = async (tenantId: string, name: string) => {
    if (tenantId === activeTenantId || switchingId) return
    setSwitchingId(tenantId)
    try {
      await selectWorkspace(tenantId)
      toast({
        title: "Workspace alterado",
        description: `Você agora está operando em "${name}".`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao alternar workspace",
        description: getApiErrorMessage(error),
      })
    } finally {
      setSwitchingId(null)
    }
  }

  if (isLoadingCurrent && !currentTenant) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Renomear Workspace Atual */}
      <Card className="border-slate-200/90 shadow-2xs bg-white">
        <CardHeader className="pb-4 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                {currentTenant?.tenantType === "solo" ? (
                  <User className="h-4 w-4 text-amber-600" />
                ) : (
                  <Building2 className="h-4 w-4 text-amber-600" />
                )}
                <span>Workspace em Uso</span>
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Gerencie o nome operacional deste workspace exibido nos seletores de ambiente da sua conta e equipe.
              </CardDescription>
            </div>

            {currentTenant && (
              <div className="flex items-center gap-2 shrink-0">
                <Badge
                  variant="outline"
                  className="bg-slate-50 text-slate-700 border-slate-200 text-[11px]"
                >
                  {currentTenant.tenantType === "solo"
                    ? "Perfil Autônomo (SOLO)"
                    : "Empresa (Company)"}
                </Badge>
                {TENANT_STATUS_LABELS[currentTenant.status] && (
                  <Badge
                    variant="outline"
                    className={`text-[11px] ${TENANT_STATUS_LABELS[currentTenant.status].className}`}
                  >
                    {TENANT_STATUS_LABELS[currentTenant.status].label}
                  </Badge>
                )}
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={handleRenameWorkspace} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Nome do Workspace <span className="text-rose-500">*</span>
                </label>
                <Input
                  placeholder="Ex: Marmoraria Silveira - Matriz"
                  value={workspaceName}
                  maxLength={160}
                  disabled={updateTenantMutation.isPending}
                  onChange={(e) => {
                    setWorkspaceName(e.target.value)
                    if (nameError) setNameError("")
                  }}
                  className={
                    nameError
                      ? "border-rose-400 focus-visible:ring-rose-400"
                      : ""
                  }
                />
                {nameError ? (
                  <p className="text-[11px] text-rose-500 font-medium">
                    {nameError}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Este nome identifica seu workspace na plataforma e é independente do Nome Fantasia impresso nas propostas.
                  </p>
                )}
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Identificador (Slug)
                </label>
                <Input
                  value={currentTenant?.slug || "—"}
                  readOnly
                  disabled
                  className="bg-slate-50 font-mono text-xs text-slate-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="submit"
                disabled={updateTenantMutation.isPending || !hasChanges}
                className="gap-2 bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold h-9 px-4"
              >
                <Save className="h-3.5 w-3.5 text-amber-400" />
                <span>
                  {updateTenantMutation.isPending
                    ? "Salvando..."
                    : "Salvar Nome do Workspace"}
                </span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Lista de Workspaces Vinculados */}
      <Card className="border-slate-200/90 shadow-2xs bg-white">
        <CardHeader className="pb-4 border-b border-slate-100">
          <CardTitle className="text-base flex items-center gap-2">
            <Layers className="h-4 w-4 text-blue-600" />
            <span>Meus Workspaces Vinculados ({workspaces.length})</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Visualize os ambientes aos quais sua conta possui acesso e alterne entre eles a qualquer momento.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4 space-y-3">
          {isLoadingWorkspaces ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : workspaces.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-xl">
              Nenhum workspace vinculado encontrado.
            </p>
          ) : (
            workspaces.map((ws) => {
              const isCurrent = ws.tenantId === activeTenantId
              const statusMeta = TENANT_STATUS_LABELS[ws.status]

              return (
                <div
                  key={ws.tenantId}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4 transition-all ${
                    isCurrent
                      ? "border-amber-300 bg-amber-50/40"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {ws.logoUrl ? (
                      <img
                        src={ws.logoUrl}
                        alt={ws.name}
                        className="h-10 w-10 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
                      />
                    ) : (
                      <div
                        className="h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
                        style={{
                          backgroundColor: ws.primaryColor || "#1E293B",
                        }}
                      >
                        {ws.name.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {ws.name}
                        </span>
                        {isCurrent && (
                          <Badge className="bg-emerald-600 text-white text-[10px] gap-1 px-2 py-0">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            <span>Ativo Agora</span>
                          </Badge>
                        )}
                        {statusMeta && (
                          <Badge
                            variant="outline"
                            className={`text-[10px] px-2 py-0 ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        {ws.companyName && ws.companyName !== ws.name && (
                          <span>Comercial: {ws.companyName}</span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3 text-slate-400" />
                          {ROLE_LABELS[ws.effectiveRole] || ws.effectiveRole}
                        </span>
                        <span>
                          {ws.tenantType === "solo" ? "Solo" : "Company"}
                        </span>
                        {ws.planName && (
                          <span className="font-medium text-slate-700">
                            Plano {ws.planName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isCurrent && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={Boolean(switchingId)}
                      onClick={() =>
                        void handleSwitchWorkspace(ws.tenantId, ws.name)
                      }
                      className="gap-1.5 text-xs font-semibold shrink-0"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      <span>
                        {switchingId === ws.tenantId
                          ? "Alternando..."
                          : "Acessar Workspace"}
                      </span>
                    </Button>
                  )}
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
