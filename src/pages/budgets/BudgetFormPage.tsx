import { useEffect, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  FolderKanban,
  MapPin,
  Plus,
  Ruler,
  Trash2,
  Wrench,
} from "lucide-react"
import {
  CatalogServicePickerModal,
  type CatalogPickerItem,
} from "@/components/shared/CatalogServicePickerModal"
import { PageContainer } from "@/components/shared/PageContainer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import { apiQueryKeys } from "@/hooks/api/queryKeys"
import {
  useBudgetDetail,
  useCreateBudget,
  useTransitionBudgetStatus,
  useUpdateBudget,
} from "@/hooks/api/useBudgets"
import { useCatalogItems, useMeasurementUnits } from "@/hooks/api/useCatalog"
import { useClientDetail, useClientsList } from "@/hooks/api/useClients"
import { useProjectsList } from "@/hooks/api/useProjects"
import { useCurrentTenant } from "@/hooks/api/useTenancy"
import { useSmartBack } from "@/hooks/useSmartBack"
import { ApiError, getApiErrorMessage } from "@/lib/fetchApi"
import { SummaryFooter } from "@/pages/measurements/components/form/SummaryFooter"
import { useAuthStore } from "@/stores/authStore"
import type { BudgetType } from "@/types/budget"
import { CATALOG_ITEM_TYPE_BADGES, type CatalogItemType } from "@/types/catalog"
import { formatCurrency } from "@/utils/calculations"

interface BudgetFormItem {
  localId: string
  catalogItemId: string | null
  itemType: CatalogItemType
  environment: string
  itemName: string
  description: string
  unitId: string | null
  unitCode: string
  quantity: number
  unitSalePrice: number
  unitCostPrice: number
  discountAmount: number
  saveToCatalog?: boolean
}

function defaultValidDate() {
  const d = new Date()
  d.setDate(d.getDate() + 15)
  return d.toISOString().split("T")[0]
}

export function BudgetFormPage() {
  const { id: editId } = useParams<{ id?: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const goBack = useSmartBack("/orcamentos")
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const user = useAuthStore((state) => state.user)
  const activeTenantId = useAuthStore((state) => state.activeTenantId) || ""
  const isSupervisor = user?.role === "PROJECT_SUPERVISOR"
  const preselectedProjectId = searchParams.get("projectId") || ""

  const { data: existingBudget, isLoading: isLoadingDetail } =
    useBudgetDetail(editId)
  const { data: clientsPage } = useClientsList({
    page: 1,
    pageSize: 100,
    status: "active",
  })
  const { data: projectsPage } = useProjectsList({ page: 1, pageSize: 100 })
  const { data: catalogPage } = useCatalogItems({
    page: 1,
    pageSize: 100,
    isActive: true,
  })
  const { data: units = [] } = useMeasurementUnits()
  const { data: currentTenant } = useCurrentTenant()

  const createBudgetMutation = useCreateBudget()
  const updateBudgetMutation = useUpdateBudget()
  const transitionStatusMutation = useTransitionBudgetStatus()

  const clients = useMemo(
    () => clientsPage?.items ?? [],
    [clientsPage?.items]
  )
  const projects = useMemo(
    () => projectsPage?.items ?? [],
    [projectsPage?.items]
  )
  const catalogItems = useMemo(
    () => catalogPage?.items ?? [],
    [catalogPage?.items]
  )

  const [initialized, setInitialized] = useState(false)
  const [budgetType, setBudgetType] = useState<BudgetType>(
    preselectedProjectId ? "additive" : "base"
  )
  const [projectId, setProjectId] = useState(preselectedProjectId)
  const [clientId, setClientId] = useState("")
  const [clientAddressId, setClientAddressId] = useState("")
  const [title, setTitle] = useState(() => (editId ? "" : "Sem Título"))
  const [description, setDescription] = useState("")
  const [validUntil, setValidUntil] = useState(defaultValidDate())
  const [executionDeadline, setExecutionDeadline] = useState("10 dias úteis")
  const [paymentTerms, setPaymentTerms] = useState(
    "50% na aprovação + 50% na entrega"
  )
  const [termsAndConditions, setTermsAndConditions] = useState("")
  const [discountAmount, setDiscountAmount] = useState("0")
  const [bdiPercentage, setBdiPercentage] = useState("0")
  const [surchargeAmount, setSurchargeAmount] = useState("0")
  const [internalNotes, setInternalNotes] = useState("")
  const [items, setItems] = useState<BudgetFormItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isPickerOpen, setIsPickerOpen] = useState(false)

  const { data: clientDetail } = useClientDetail(clientId || null)

  useEffect(() => {
    if (editId && existingBudget) {
      const canEditStatus =
        existingBudget.status === "draft" ||
        (existingBudget.status === "in_review" && !isSupervisor)
      if (!canEditStatus) {
        toast({
          variant: "destructive",
          title: "Edição não permitida",
          description:
            "Orçamentos já enviados ou finalizados não podem ser editados.",
        })
        navigate(`/orcamentos/${existingBudget.id}`, { replace: true })
        return
      }
    }

    if (editId && existingBudget && !initialized) {
      setBudgetType(existingBudget.budgetType)
      setProjectId(existingBudget.projectId || "")
      setClientId(existingBudget.client.id)
      setClientAddressId(existingBudget.address?.id || "")
      setTitle(existingBudget.title)
      setDescription(existingBudget.description || "")
      setValidUntil(existingBudget.validUntil.slice(0, 10))
      setExecutionDeadline(existingBudget.executionDeadline)
      setPaymentTerms(existingBudget.paymentTerms)
      setTermsAndConditions(existingBudget.termsAndConditions)
      setDiscountAmount(String(existingBudget.discountAmount || 0))
      setBdiPercentage(String(existingBudget.bdiPercentage || 0))
      setSurchargeAmount(String(existingBudget.surchargeAmount || 0))
      setInternalNotes(existingBudget.internalNotes || "")
      setItems(
        existingBudget.items.map((item) => ({
          localId: item.id,
          catalogItemId: item.catalogItemId,
          itemType: item.itemType,
          environment: item.environment || "",
          itemName: item.itemName,
          description: item.description || "",
          unitId: item.unitId,
          unitCode: item.unitCode,
          quantity: item.quantity,
          unitSalePrice: item.unitSalePrice,
          unitCostPrice: item.unitCostPrice ?? 0,
          discountAmount: item.discountAmount || 0,
          saveToCatalog: false,
        }))
      )
      setInitialized(true)
    }
  }, [editId, existingBudget, initialized, isSupervisor, navigate, toast])

  useEffect(() => {
    if (!editId && currentTenant?.settings?.defaultTerms && !termsAndConditions) {
      setTermsAndConditions(currentTenant.settings.defaultTerms)
    }
  }, [editId, currentTenant?.settings?.defaultTerms, termsAndConditions])

  useEffect(() => {
    if (!editId && !clientId && clients.length > 0 && !preselectedProjectId) {
      setClientId(clients[0].id)
    }
  }, [editId, clientId, clients, preselectedProjectId])

  useEffect(() => {
    if (!editId && preselectedProjectId && projects.length > 0) {
      const proj = projects.find((p) => p.id === preselectedProjectId)
      if (proj) {
        setProjectId(proj.id)
        setClientId(proj.clientId)
        setBudgetType("additive")
        if (!title.trim()) setTitle(`Aditivo - ${proj.title}`)
      }
    }
  }, [editId, preselectedProjectId, projects, title])

  const handleSelectProject = (nextProjId: string) => {
    setProjectId(nextProjId)
    const proj = projects.find((p) => p.id === nextProjId)
    if (proj) {
      setClientId(proj.clientId)
      if (!editId && budgetType === "additive" && !title.trim()) {
        setTitle(`Aditivo - ${proj.title}`)
      }
    }
  }

  const canSubmit = useMemo(() => {
    if (!title.trim() || !validUntil || !clientId) return false
    if (budgetType === "additive" && !projectId) return false
    if (items.length === 0) return false
    if (items.some((i) => !i.itemName.trim() || Number(i.quantity) <= 0)) {
      return false
    }
    return true
  }, [title, validUntil, clientId, budgetType, projectId, items])

  const pickerItems = useMemo<CatalogPickerItem[]>(() => {
    return catalogItems.map((item) => ({
      id: item.id,
      itemType: item.itemType,
      name: item.name,
      category: item.category,
      unit: item.unit.symbol || item.unit.code,
      price: item.defaultUnitPrice ?? 0,
      description: item.description ?? undefined,
      tags: item.complexityTags,
    }))
  }, [catalogItems])

  const totals = useMemo(() => {
    let laborTotal = 0
    let materialTotal = 0
    let subcontractTotal = 0
    let subtotal = 0

    for (const item of items) {
      const lineSub = Math.max(
        0,
        Number(
          (
            (Number(item.quantity) || 0) * (Number(item.unitSalePrice) || 0) -
            (Number(item.discountAmount) || 0)
          ).toFixed(2)
        )
      )
      subtotal += lineSub
      if (item.itemType === "labor") laborTotal += lineSub
      else if (item.itemType === "material") materialTotal += lineSub
      else subcontractTotal += lineSub
    }

    const globalDiscount = Math.max(
      0,
      parseFloat(discountAmount.replace(",", ".")) || 0
    )
    const bdiPct = Math.max(0, parseFloat(bdiPercentage.replace(",", ".")) || 0)
    const surcharge = Math.max(
      0,
      parseFloat(surchargeAmount.replace(",", ".")) || 0
    )

    const netBase = Math.max(0, subtotal - globalDiscount)
    const bdiAmt = Number(((netBase * bdiPct) / 100).toFixed(2))
    const totalAmount = Number((netBase + bdiAmt + surcharge).toFixed(2))

    return {
      laborTotal,
      materialTotal,
      subcontractTotal,
      subtotal,
      totalAmount,
    }
  }, [items, discountAmount, bdiPercentage, surchargeAmount])

  const handleSelectPickerItem = (picked: CatalogPickerItem) => {
    const cat = catalogItems.find((c) => c.id === picked.id)
    if (!cat) return

    setItems((prev) => [
      ...prev,
      {
        localId: `bi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        catalogItemId: cat.id,
        itemType: cat.itemType,
        environment: "",
        itemName: cat.name,
        description: cat.description || "",
        unitId: cat.unit.id,
        unitCode: cat.unit.code,
        quantity: 1,
        unitSalePrice: cat.defaultUnitPrice ?? 0,
        unitCostPrice: 0,
        discountAmount: 0,
        saveToCatalog: false,
      },
    ])
    setIsPickerOpen(false)
    setError(null)
  }

  const handleAddCustomItem = (itemType: CatalogItemType = "labor") => {
    const defaultUnit =
      itemType === "subcontract"
        ? units.find((u) => u.code === "diaria") || units[0]
        : itemType === "material"
          ? units.find((u) => u.code === "un") || units[0]
          : units.find((u) => u.code === "m2") || units[0]

    setItems((prev) => [
      ...prev,
      {
        localId: `bi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        catalogItemId: null,
        itemType,
        environment: "",
        itemName: "",
        description: "",
        unitId: defaultUnit?.id || null,
        unitCode: defaultUnit?.code || "m2",
        quantity: 1,
        unitSalePrice: 0,
        unitCostPrice: 0,
        discountAmount: 0,
        saveToCatalog: false,
      },
    ])
    setError(null)
  }

  const handleUpdateItem = (
    localId: string,
    patch: Partial<BudgetFormItem>
  ) => {
    setItems((prev) =>
      prev.map((item) =>
        item.localId === localId ? { ...item, ...patch } : item
      )
    )
  }

  const handleRemoveItem = (localId: string) => {
    setItems((prev) => prev.filter((i) => i.localId !== localId))
  }

  const handleSave = async (sendImmediately: boolean) => {
    setError(null)

    if (!title.trim()) {
      setError("Informe um título para a proposta ou orçamento.")
      return
    }
    if (!clientId) {
      setError("Selecione o cliente destinatário do orçamento.")
      return
    }
    if (budgetType === "additive" && !projectId) {
      setError("Um orçamento aditivo deve estar vinculado a uma obra.")
      return
    }
    if (items.length === 0) {
      setError("Adicione pelo menos um item à composição do orçamento.")
      return
    }
    if (items.some((i) => !i.itemName.trim() || i.quantity <= 0)) {
      setError(
        "Todos os itens devem possuir descrição e quantidade maior que zero."
      )
      return
    }

    const payload = {
      clientId,
      clientAddressId: clientAddressId || null,
      projectId: projectId || null,
      budgetType,
      title: title.trim(),
      description: description.trim() || null,
      validUntil,
      paymentTerms: paymentTerms.trim() || null,
      executionDeadline: executionDeadline.trim() || null,
      termsAndConditions: termsAndConditions.trim() || null,
      discountAmount: Math.max(
        0,
        parseFloat(discountAmount.replace(",", ".")) || 0
      ),
      bdiPercentage: Math.max(
        0,
        parseFloat(bdiPercentage.replace(",", ".")) || 0
      ),
      surchargeAmount: Math.max(
        0,
        parseFloat(surchargeAmount.replace(",", ".")) || 0
      ),
      internalNotes: internalNotes.trim() || null,
      items: items.map((item, idx) => ({
        catalogItemId: item.catalogItemId,
        itemType: item.itemType,
        environment: item.environment.trim() || null,
        itemName: item.itemName.trim(),
        description: item.description.trim() || null,
        unitId: item.unitId,
        unitCode: item.unitCode,
        quantity: Number(item.quantity),
        unitSalePrice: Number(item.unitSalePrice) || 0,
        unitCostPrice: isSupervisor ? 0 : Number(item.unitCostPrice) || 0,
        discountAmount: Number(item.discountAmount) || 0,
        sortOrder: idx + 1,
        saveToCatalog: !item.catalogItemId && Boolean(item.saveToCatalog),
      })),
    }

    const hasCatalogPromotion = items.some(
      (i) => !i.catalogItemId && Boolean(i.saveToCatalog)
    )

    try {
      const saved = editId
        ? await updateBudgetMutation.mutateAsync({ id: editId, data: payload })
        : await createBudgetMutation.mutateAsync(payload)

      if (hasCatalogPromotion && activeTenantId) {
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.catalog.all(activeTenantId),
        })
      }

      if (sendImmediately && !isSupervisor) {
        try {
          await transitionStatusMutation.mutateAsync({
            id: saved.id,
            data: { status: "sent" },
          })
          toast({ title: "Proposta salva e marcada como enviada!" })
        } catch (sendError) {
          toast({
            variant: "destructive",
            title: "Orçamento salvo como rascunho",
            description: getApiErrorMessage(sendError),
          })
          if (
            sendError instanceof ApiError &&
            sendError.code === "signature_required"
          ) {
            navigate(`/orcamentos/${saved.id}`)
            return
          }
        }
      } else {
        toast({ title: editId ? "Orçamento atualizado" : "Rascunho salvo" })
      }

      navigate(`/orcamentos/${saved.id}`)
    } catch (err) {
      const msg = getApiErrorMessage(err, "Erro ao salvar orçamento.")
      setError(msg)
      toast({
        variant: "destructive",
        title: "Falha ao salvar orçamento",
        description: msg,
      })
    }
  }

  if (editId && isLoadingDetail) {
    return (
      <PageContainer className="max-w-5xl space-y-6 pb-16">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </PageContainer>
    )
  }

  const isSubmitting =
    createBudgetMutation.isPending ||
    updateBudgetMutation.isPending ||
    transitionStatusMutation.isPending
  const clientAddresses = clientDetail?.addresses ?? []

  return (
    <div className="flex flex-col min-h-full bg-slate-50/60">
      <div className="md:hidden sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-2 flex items-center gap-1.5 overflow-x-auto flex-nowrap scrollbar-none">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            document
              .getElementById("budget-sec-1")
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          className="shrink-0 min-h-10 rounded-full text-xs font-semibold px-3.5"
        >
          1. Dados
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            document
              .getElementById("budget-sec-2")
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          className="shrink-0 min-h-10 rounded-full text-xs font-semibold px-3.5"
        >
          2. Itens ({items.length})
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            document
              .getElementById("budget-sec-3")
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          className="shrink-0 min-h-10 rounded-full text-xs font-semibold px-3.5"
        >
          3. Ajustes
        </Button>
      </div>

      <PageContainer className="flex-1 max-w-5xl space-y-5 md:space-y-6 pb-6">
        <div className="hidden md:flex items-center gap-3 border-b border-slate-200 pb-5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => goBack("/orcamentos")}
            className="h-9 w-9 text-slate-600 hover:text-slate-900 border-slate-300"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {existingBudget
                  ? `Editar Orçamento ${existingBudget.code}`
                  : "Novo Orçamento Comercial"}
              </h1>
              {existingBudget && (
                <Badge className="text-[10px] font-bold bg-blue-600 text-white">
                  Modo de Edição
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Composições de mão de obra, materiais e terceiros com cálculo de
              BDI, descontos e aprovação por link público.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Bloco 1: Identificação */}
        <Card id="budget-sec-1" className="scroll-mt-16 border-slate-200/90 shadow-2xs bg-white">
          <CardHeader className="p-5 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                1
              </span>
              Identificação da Obra &amp; Destinatário
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Título da Proposta / Obra{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <Input
                  placeholder="Ex: Bancadas Cozinha & Lavabos - Casa 14"
                  value={title}
                  disabled={isSubmitting}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-white"
                />
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Validade da Proposta <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="date"
                  value={validUntil}
                  disabled={isSubmitting}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-1">
              <div className="sm:col-span-6 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  Cliente (CRM) <span className="text-rose-500">*</span>
                </label>
                <Select
                  value={clientId}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setClientId(e.target.value)
                    setClientAddressId("")
                  }}
                  className="h-9 text-xs bg-white"
                >
                  <option value="">Selecione o cliente...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.companyName ? ` (${c.companyName})` : ""}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="sm:col-span-3 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  Endereço da Obra
                </label>
                <Select
                  value={clientAddressId}
                  disabled={isSubmitting || clientAddresses.length === 0}
                  onChange={(e) => setClientAddressId(e.target.value)}
                  className="h-9 text-xs bg-white"
                >
                  <option value="">Endereço principal / padrão</option>
                  {clientAddresses.map((addr) => (
                    <option key={addr.id} value={addr.id}>
                      {addr.label || `${addr.street || ""} - ${addr.city}`}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="sm:col-span-3 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Tipo de Orçamento
                </label>
                <Select
                  value={budgetType}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    const next = e.target.value as BudgetType
                    setBudgetType(next)
                    if (next === "base" && !preselectedProjectId) {
                      setProjectId("")
                    }
                  }}
                  className="h-9 text-xs bg-white"
                >
                  <option value="base">Base (Nova Obra)</option>
                  <option value="additive">Aditivo de Obra</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Prazo de Execução
                </label>
                <Input
                  value={executionDeadline}
                  disabled={isSubmitting}
                  onChange={(e) => setExecutionDeadline(e.target.value)}
                  placeholder="Ex: 10 dias úteis"
                  className="h-9 text-xs bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Forma de Pagamento
                </label>
                <Input
                  value={paymentTerms}
                  disabled={isSubmitting}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  placeholder="Ex: 50% na aprovação + 50% na entrega"
                  className="h-9 text-xs bg-white"
                />
              </div>
            </div>

            {budgetType === "additive" && (
              <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 space-y-1.5">
                <label className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <FolderKanban className="h-4 w-4 text-amber-600" />
                  Projeto Vinculado ao Aditivo{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <Select
                  value={projectId}
                  disabled={isSubmitting}
                  onChange={(e) => handleSelectProject(e.target.value)}
                  className="h-9 text-xs bg-white"
                >
                  <option value="">
                    Selecione a obra que receberá este aditivo...
                  </option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.title}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Resumo / Escopo Geral da Proposta (Opcional)
              </label>
              <Input
                value={description}
                disabled={isSubmitting}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Breve resumo exibido para o cliente..."
                className="h-9 text-xs bg-white"
              />
            </div>
          </CardContent>
        </Card>

        {/* Bloco 2: Itens */}
        <Card id="budget-sec-2" className="scroll-mt-16 border-slate-200/90 shadow-2xs bg-white">
          <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                2
              </span>
              Composições do Orçamento ({items.length})
            </CardTitle>
            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap w-full sm:w-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => handleAddCustomItem("labor")}
                className="min-h-11 md:min-h-0 md:h-8 w-full sm:w-auto text-xs gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Item Manual
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setIsPickerOpen(true)}
                className="min-h-11 md:min-h-0 md:h-8 w-full sm:w-auto text-xs gap-1.5"
              >
                <Wrench className="h-3.5 w-3.5" />
                Selecionar do Catálogo
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-3">
                <Ruler className="h-8 w-8 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-600">
                  Nenhum item adicionado ainda. Use o catálogo do workspace ou
                  adicione itens manuais.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsPickerOpen(true)}
                  className="text-xs"
                >
                  Abrir Catálogo de Serviços
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item, idx) => {
                  const typeBadge = CATALOG_ITEM_TYPE_BADGES[item.itemType]
                  const lineSub = Math.max(
                    0,
                    (Number(item.quantity) || 0) *
                      (Number(item.unitSalePrice) || 0) -
                      (Number(item.discountAmount) || 0)
                  )

                  return (
                    <div
                      key={item.localId}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-500">
                            #{idx + 1}
                          </span>
                          <Badge
                            variant="outline"
                            className={`${typeBadge.className} text-[10px] font-semibold`}
                          >
                            {typeBadge.label}
                          </Badge>
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isSubmitting}
                          onClick={() => handleRemoveItem(item.localId)}
                          className="h-7 text-xs text-rose-600 hover:bg-rose-50 gap-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remover
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-3 space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600">
                            Tipo
                          </label>
                          <Select
                            value={item.itemType}
                            disabled={isSubmitting}
                            onChange={(e) =>
                              handleUpdateItem(item.localId, {
                                itemType: e.target.value as CatalogItemType,
                              })
                            }
                            className="h-9 text-xs bg-white"
                          >
                            <option value="labor">Mão de Obra</option>
                            <option value="material">Material</option>
                            <option value="subcontract">Terceiros</option>
                          </Select>
                        </div>

                        <div className="sm:col-span-3 space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600">
                            Ambiente / Local
                          </label>
                          <Input
                            placeholder="Ex: Cozinha, Banheiro"
                            value={item.environment}
                            disabled={isSubmitting}
                            onChange={(e) =>
                              handleUpdateItem(item.localId, {
                                environment: e.target.value,
                              })
                            }
                            className="h-9 text-xs bg-white"
                          />
                        </div>

                        <div className="sm:col-span-6 space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600">
                            Descrição / Item{" "}
                            <span className="text-rose-500">*</span>
                          </label>
                          <Input
                            placeholder="Ex: Assentamento Porcelanato"
                            value={item.itemName}
                            disabled={isSubmitting}
                            onChange={(e) =>
                              handleUpdateItem(item.localId, {
                                itemName: e.target.value,
                              })
                            }
                            className="h-9 text-xs bg-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
                        <div className="col-span-1 sm:col-span-2 space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600">
                            Unidade
                          </label>
                          <Select
                            value={item.unitId || ""}
                            disabled={isSubmitting}
                            onChange={(e) => {
                              const u = units.find(
                                (x) => x.id === e.target.value
                              )
                              handleUpdateItem(item.localId, {
                                unitId: e.target.value || null,
                                unitCode: u?.code || item.unitCode,
                              })
                            }}
                            className="h-9 text-xs bg-white"
                          >
                            {units.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.symbol}
                              </option>
                            ))}
                          </Select>
                        </div>

                        <div className="col-span-1 sm:col-span-2 space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600">
                            Quantidade
                          </label>
                          <Input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="0.01"
                            value={item.quantity === 0 ? "" : item.quantity}
                            disabled={isSubmitting}
                            onChange={(e) =>
                              handleUpdateItem(item.localId, {
                                quantity: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="md:h-9 md:text-xs font-mono bg-white"
                          />
                        </div>

                        <div className="col-span-1 sm:col-span-3 space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600">
                            Preço Venda (R$)
                          </label>
                          <Input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="0"
                            value={
                              item.unitSalePrice === 0 ? "" : item.unitSalePrice
                            }
                            disabled={isSubmitting}
                            onChange={(e) =>
                              handleUpdateItem(item.localId, {
                                unitSalePrice: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="md:h-9 md:text-xs font-mono bg-white"
                          />
                        </div>

                        {!isSupervisor && (
                          <div className="col-span-1 sm:col-span-2 space-y-1">
                            <label className="text-[11px] font-semibold text-slate-600">
                              Custo Unit. (R$)
                            </label>
                            <Input
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              min="0"
                              value={
                                item.unitCostPrice === 0
                                  ? ""
                                  : item.unitCostPrice
                              }
                              disabled={isSubmitting}
                              onChange={(e) =>
                                handleUpdateItem(item.localId, {
                                  unitCostPrice:
                                    parseFloat(e.target.value) || 0,
                                })
                              }
                              className="md:h-9 md:text-xs font-mono bg-white"
                            />
                          </div>
                        )}

                        <div
                          className={`col-span-2 ${
                            isSupervisor ? "sm:col-span-5" : "sm:col-span-3"
                          } space-y-1`}
                        >
                          <label className="text-[11px] font-bold text-slate-600 block">
                            Subtotal
                          </label>
                          <div className="flex h-9 items-center justify-between rounded-lg bg-white border border-slate-200 px-3 font-mono font-bold text-xs text-slate-900">
                            <span className="text-slate-400">=</span>
                            <span>{formatCurrency(lineSub)}</span>
                          </div>
                        </div>
                      </div>

                      {!item.catalogItemId && (
                        <label className="inline-flex items-center gap-2 pt-1 text-[11px] font-medium text-slate-600 cursor-pointer select-none hover:text-slate-900">
                          <input
                            type="checkbox"
                            checked={Boolean(item.saveToCatalog)}
                            disabled={isSubmitting}
                            onChange={(e) =>
                              handleUpdateItem(item.localId, {
                                saveToCatalog: e.target.checked,
                              })
                            }
                            className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <span>
                            Salvar este serviço no catálogo da empresa para futuras obras
                          </span>
                        </label>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bloco 3: BDI, Descontos, Acréscimos & Termos */}
        <Card id="budget-sec-3" className="scroll-mt-16 border-slate-200/90 shadow-2xs bg-white">
          <CardHeader className="p-5 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                3
              </span>
              Ajustes Financeiros (BDI/Descontos) &amp; Termos Gerais
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Desconto Global (R$)
                </label>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={discountAmount}
                  disabled={isSubmitting}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  className="md:h-9 md:text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  BDI / Taxa Administrativa (%)
                </label>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  value={bdiPercentage}
                  disabled={isSubmitting}
                  onChange={(e) => setBdiPercentage(e.target.value)}
                  className="md:h-9 md:text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Acréscimo / Mobilização (R$)
                </label>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={surchargeAmount}
                  disabled={isSubmitting}
                  onChange={(e) => setSurchargeAmount(e.target.value)}
                  className="md:h-9 md:text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Termos, Garantias &amp; Condições Comerciais
              </label>
              <Textarea
                rows={4}
                value={termsAndConditions}
                disabled={isSubmitting}
                onChange={(e) => setTermsAndConditions(e.target.value)}
                placeholder="Informe observações técnicas, prazos de garantia e condições gerais..."
                className="text-xs leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Observações Internas (não exibidas ao cliente)
              </label>
              <Input
                value={internalNotes}
                disabled={isSubmitting}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Anotações internas para engenharia ou diretoria..."
                className="h-9 text-xs"
              />
            </div>
          </CardContent>
        </Card>
      </PageContainer>

      <SummaryFooter
        servicesTotal={totals.subtotal}
        laborTotal={totals.laborTotal}
        materialTotal={totals.materialTotal}
        subcontractTotal={totals.subcontractTotal}
        showCostsTotal={false}
        grandTotal={totals.totalAmount}
        totalLabel="VALOR TOTAL DO ORÇAMENTO:"
        finalizeLabel="Salvar e Enviar Proposta"
        hideFinalize={isSupervisor}
        canSaveDraft={canSubmit}
        canFinalize={canSubmit}
        isSubmitting={isSubmitting}
        onSaveDraft={() => void handleSave(false)}
        onFinalize={() => void handleSave(true)}
      />

      <CatalogServicePickerModal
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        title="Selecionar Item do Catálogo"
        description="Navegue entre Mão de Obra, Materiais e Terceiros para montar este orçamento."
        items={pickerItems}
        onSelect={handleSelectPickerItem}
        footerAction={{
          label: "+ Adicionar Item Manual em Branco",
          onClick: () => {
            setIsPickerOpen(false)
            handleAddCustomItem("labor")
          },
        }}
      />
    </div>
  )
}

export default BudgetFormPage
