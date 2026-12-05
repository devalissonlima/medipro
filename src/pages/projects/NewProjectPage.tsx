import React, { useEffect, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Folder,
  MapPin,
  Save,
  ShieldAlert,
  Users,
} from "lucide-react"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import { apiQueryKeys } from "@/hooks/api/queryKeys"
import { useMeasurementUnits } from "@/hooks/api/useCatalog"
import { useClientDetail, useClientsList } from "@/hooks/api/useClients"
import { useCreateProject, useProjectFolders } from "@/hooks/api/useProjects"
import { useCurrentTenant } from "@/hooks/api/useTenancy"
import { useSmartBack } from "@/hooks/useSmartBack"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type { BillingCondition } from "@/types/project"
import { formatCurrency } from "@/utils/calculations"
import type { ProjectScopeDraftItem } from "@/utils/projectMappers"
import { getProjectUrl } from "@/utils/projectRoutes"
import { ProjectScopeBuilder } from "./components/form/ProjectScopeBuilder"

export function NewProjectPage() {
  const navigate = useNavigate()
  const goBack = useSmartBack("/projetos")
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const user = useAuthStore((state) => state.user)
  const activeTenantId = useAuthStore((state) => state.activeTenantId) || ""
  const isSolo = user?.role === "SOLO"
  const canCreate =
    user?.role === "MANAGER" ||
    user?.role === "SOLO" ||
    user?.role === "MASTER"

  const { data: clientsPage, isLoading: isLoadingClients } = useClientsList({
    page: 1,
    pageSize: 100,
    status: "active",
  })
  const { data: folders = [], isLoading: isLoadingFolders } =
    useProjectFolders()
  const { data: currentTenant } = useCurrentTenant()
  const { data: units = [] } = useMeasurementUnits()
  const createProjectMutation = useCreateProject()

  const activeClients = useMemo(
    () => clientsPage?.items ?? [],
    [clientsPage?.items]
  )

  const [title, setTitle] = useState("")
  const [clientId, setClientId] = useState("")
  const [location, setLocation] = useState("")
  const [description, setDescription] = useState("")
  const [folderId, setFolderId] = useState("")
  const [billingCondition, setBillingCondition] =
    useState<BillingCondition>("by_stage")
  const [startDate, setStartDate] = useState(
    () => new Date().toISOString().split("T")[0]
  )
  const [expectedEndDate, setExpectedEndDate] = useState("")
  const [approvedBudgetTotal, setApprovedBudgetTotal] = useState("")
  const [laborCostCap, setLaborCostCap] = useState("")
  const [maxMembers, setMaxMembers] = useState(
    String(currentTenant?.entitlement?.maxMembersPerProject ?? 10)
  )
  const [scopeItems, setScopeItems] = useState<ProjectScopeDraftItem[]>([])

  const { data: selectedClientDetail } = useClientDetail(clientId || null)

  useEffect(() => {
    if (!clientId && activeClients.length > 0) {
      setClientId(activeClients[0].id)
    }
  }, [clientId, activeClients])

  useEffect(() => {
    if (selectedClientDetail && !location.trim()) {
      const addr =
        selectedClientDetail.addresses.find((a) => a.isPrimary) ??
        selectedClientDetail.addresses[0]
      if (addr) {
        const formatted = [addr.street, addr.number, addr.neighborhood, addr.city]
          .filter(Boolean)
          .join(", ")
        if (formatted) setLocation(formatted)
      }
    }
  }, [selectedClientDetail, location])

  const scopeEstimatedTotal = useMemo(() => {
    return scopeItems.reduce(
      (sum, item) =>
        sum + (Number(item.maxQuantity) || 0) * (Number(item.unitSalePrice) || 0),
      0
    )
  }, [scopeItems])

  if (!canCreate) {
    return (
      <PageContainer className="py-12">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Acesso Restrito</h2>
          <p className="text-sm text-slate-500">
            Apenas gestores e administradores podem cadastrar novos projetos.
          </p>
          <Button onClick={() => goBack("/projetos")} className="w-full">
            Voltar para Projetos
          </Button>
        </div>
      </PageContainer>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!title.trim()) {
      toast({
        variant: "destructive",
        title: "Título obrigatório",
        description: "Informe o nome da obra ou projeto.",
      })
      return
    }

    if (!clientId) {
      toast({
        variant: "destructive",
        title: "Cliente obrigatório",
        description: "Selecione o cliente contratante do projeto.",
      })
      return
    }

    if (!location.trim()) {
      toast({
        variant: "destructive",
        title: "Localização obrigatória",
        description: "Informe o endereço ou local de execução da obra.",
      })
      return
    }

    const fallbackUnitId = units[0]?.id || ""
    for (const item of scopeItems) {
      if (!item.serviceName.trim()) {
        toast({
          variant: "destructive",
          title: "Item de escopo incompleto",
          description: "Preencha a descrição de todos os itens adicionados.",
        })
        return
      }
      if (!item.unitId && !fallbackUnitId) {
        toast({
          variant: "destructive",
          title: "Unidade ausente",
          description: "Selecione uma unidade válida para os itens de escopo.",
        })
        return
      }
      if (item.maxQuantity <= 0) {
        toast({
          variant: "destructive",
          title: "Quantidade inválida",
          description:
            "Todos os itens do escopo precisam ter quantidade prevista maior que zero.",
        })
        return
      }
    }

    const parsedApprovedBudget = approvedBudgetTotal.trim()
      ? Number(approvedBudgetTotal.replace(",", "."))
      : scopeEstimatedTotal > 0
        ? scopeEstimatedTotal
        : undefined

    const parsedLaborCap = laborCostCap.trim()
      ? Number(laborCostCap.replace(",", "."))
      : undefined

    const hasCatalogPromotion = scopeItems.some(
      (item) => !item.catalogItemId && Boolean(item.saveToCatalog)
    )

    try {
      const created = await createProjectMutation.mutateAsync({
        folderId: folderId || null,
        clientId,
        title: title.trim(),
        description: description.trim() || null,
        address: location.trim(),
        billingCondition,
        startDate,
        expectedEndDate: expectedEndDate || null,
        approvedBudgetTotal:
          parsedApprovedBudget !== undefined &&
          !Number.isNaN(parsedApprovedBudget)
            ? parsedApprovedBudget
            : undefined,
        laborCostCap:
          parsedLaborCap !== undefined && !Number.isNaN(parsedLaborCap)
            ? parsedLaborCap
            : undefined,
        maxMembers: isSolo ? 1 : Math.max(1, parseInt(maxMembers, 10) || 10),
        scopeItems: scopeItems.map((item, idx) => ({
          catalogItemId: item.catalogItemId || null,
          unitId: item.unitId || fallbackUnitId,
          unitCode: item.unitCode || null,
          itemType: item.itemType,
          itemName: item.serviceName.trim(),
          environment: item.environment?.trim() || null,
          contractedQuantity: Number(item.maxQuantity),
          unitSalePrice: Number(item.unitSalePrice) || 0,
          unitCostPrice: Number(item.unitCostPrice) || 0,
          sortOrder: idx + 1,
          saveToCatalog: !item.catalogItemId && Boolean(item.saveToCatalog),
        })),
      })

      if (hasCatalogPromotion && activeTenantId) {
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.catalog.all(activeTenantId),
        })
      }

      toast({
        title: "Projeto criado com sucesso!",
        description: `${created.code} — ${created.title}`,
      })
      navigate(getProjectUrl(created, "dashboard"), { replace: true })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Não foi possível criar o projeto",
        description: getApiErrorMessage(error),
      })
    }
  }

  return (
    <PageContainer className="max-w-4xl space-y-6 pb-20">
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => goBack("/projetos")}
          className="h-8 -ml-2 text-xs font-semibold text-slate-600 hover:text-slate-900 gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Projetos
        </Button>
      </div>

      <PageHeader
        title="Novo Projeto / Obra"
        description="Defina os dados contratuais, prazos, limites financeiros e o escopo previsto de execução."
      />

      {isLoadingClients || isLoadingFolders ? (
        <div className="space-y-4">
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="border-slate-200/90 bg-white shadow-2xs">
            <CardHeader className="p-4 sm:p-5 border-b border-slate-100">
              <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-amber-600" />
                <span>Identificação & Local da Obra</span>
              </CardTitle>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Nome do Projeto / Obra <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Reforma Residencial Alphaville - Bloco B"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Cliente Contratante <span className="text-rose-500">*</span>
                  </label>
                  <Select
                    value={clientId}
                    onChange={(e) => {
                      setClientId(e.target.value)
                      setLocation("")
                    }}
                  >
                    <option value="">Selecione um cliente</option>
                    {activeClients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.companyName
                          ? `${client.name} (${client.companyName})`
                          : client.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Folder className="h-3.5 w-3.5 text-slate-400" />
                    Pasta de Organização
                  </label>
                  <Select
                    value={folderId}
                    onChange={(e) => setFolderId(e.target.value)}
                  >
                    <option value="">Sem Pasta</option>
                    {folders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    Localização / Endereço da Obra{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ex: Alameda Rio Negro, 500 - Barueri/SP"
                    required
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Descrição / Observações Gerais
                  </label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detalhes construtivos, horários de acesso ao condomínio, regras da obra..."
                    className="min-h-[80px]"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white shadow-2xs">
            <CardHeader className="p-4 sm:p-5 border-b border-slate-100">
              <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-amber-600" />
                <span>Prazos & Parâmetros Contratuais</span>
              </CardTitle>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Início Previsto
                  </label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Previsão de Entrega
                  </label>
                  <Input
                    type="date"
                    value={expectedEndDate}
                    onChange={(e) => setExpectedEndDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Condição de Faturamento
                  </label>
                  <Select
                    value={billingCondition}
                    onChange={(e) =>
                      setBillingCondition(e.target.value as BillingCondition)
                    }
                  >
                    <option value="by_stage">Por Etapas / Avanço</option>
                    <option value="weekly">Medição Semanal</option>
                    <option value="biweekly">Medição Quinzenal</option>
                    <option value="on_completion">Na Entrega</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <DollarSign className="h-3.5 w-3.5 text-slate-400" />
                    Valor Aprovado (R$)
                  </label>
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={approvedBudgetTotal}
                    onChange={(e) => setApprovedBudgetTotal(e.target.value)}
                    placeholder={
                      scopeEstimatedTotal > 0
                        ? formatCurrency(scopeEstimatedTotal)
                        : "Opcional"
                    }
                    className="font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Teto de Mão de Obra (R$)
                  </label>
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={laborCostCap}
                    onChange={(e) => setLaborCostCap(e.target.value)}
                    placeholder="Opcional"
                    className="font-mono"
                  />
                </div>

                {!isSolo && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      Limite de Equipe
                    </label>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="200"
                      value={maxMembers}
                      onChange={(e) => setMaxMembers(e.target.value)}
                      className="font-mono"
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <ProjectScopeBuilder items={scopeItems} onChange={setScopeItems} />

          <div className="sticky bottom-0 z-20 -mx-4 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-card/95 backdrop-blur-md border-t border-border md:static md:mx-0 md:rounded-2xl md:border md:border-slate-200 md:bg-white md:p-4 md:shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                Você poderá alocar a equipe, adicionar orçamentos aditivos e
                enviar medições logo após criar a obra.
              </span>
            </div>
            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full md:w-auto justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={createProjectMutation.isPending}
                onClick={() => goBack("/projetos")}
                className="min-h-11 md:min-h-0 text-xs md:h-9 w-full md:w-auto"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={createProjectMutation.isPending}
                className="min-h-11 md:min-h-0 gap-2 text-xs md:h-9 font-semibold w-full md:w-auto"
              >
                <Save className="h-3.5 w-3.5" />
                <span>
                  {createProjectMutation.isPending
                    ? "Criando Projeto..."
                    : "Criar Projeto / Obra"}
                </span>
              </Button>
            </div>
          </div>
        </form>
      )}
    </PageContainer>
  )
}
