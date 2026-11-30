import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useToast } from "@/components/ui/use-toast"
import {
  useCatalogItems,
  useMeasurementUnits,
} from "@/hooks/api/useCatalog"
import { useClientsList } from "@/hooks/api/useClients"
import {
  useAddMeasurementCost,
  useAddMeasurementEvidence,
  useCreateMeasurement,
  useDeleteMeasurementCost,
  useDeleteMeasurementEvidence,
  useMeasurementDetail,
  useSubmitMeasurement,
  useUpdateMeasurement,
} from "@/hooks/api/useMeasurements"
import { useProjectDetail, useProjectsList } from "@/hooks/api/useProjects"
import { useCurrentTenant, useTenantMembers } from "@/hooks/api/useTenancy"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type {
  MeasurementCostInput,
  MeasurementItemInput,
  MeasurementUnitResponse,
} from "@/types/api"
import type {
  AuditStatus,
  MeasurementServiceItem,
  OperationalCosts,
} from "@/types/measurement"
import {
  normalizeMeasurementUnit,
  type CatalogItemType,
  type ServiceItem,
} from "@/types/service"
import {
  calculateGrandTotal,
  calculateItemSubtotal,
  calculateOperationalCostsTotal,
  calculateServicesTotal,
} from "@/utils/calculations"
import { mapMeasurementDetailToView } from "@/utils/measurementMappers"
import {
  mapProjectListItemToView,
  mapProjectScopeItemToView,
  type ProjectScopeItemView,
  type ProjectView,
} from "@/utils/projectMappers"

function detectDataUrlMimeType(url: string): string {
  const match = /^data:([^;]+);/i.exec(url)
  return match?.[1] || "image/jpeg"
}

export function useMeasurementForm() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const params = useParams<{ id?: string }>()
  const [searchParams] = useSearchParams()

  const user = useAuthStore((state) => state.user)
  const activeTenantId = useAuthStore((state) => state.activeTenantId) || ""

  const editId = params.id || searchParams.get("editId") || undefined
  const preselectedClientId = searchParams.get("clientId")
  const preselectedProjectId = searchParams.get("projectId")

  const requiresProjectSelection =
    user?.role === "MEMBER" || user?.role === "PROJECT_SUPERVISOR"
  const canSelectLeader =
    user?.role === "MANAGER" || user?.role === "MASTER"

  const { data: existingDetail, isLoading: isLoadingDetail } =
    useMeasurementDetail(editId)
  const { data: projectsPage, isLoading: isLoadingProjects } = useProjectsList({
    page: 1,
    pageSize: 100,
  })
  const { data: clientsPage } = useClientsList({
    page: 1,
    pageSize: 100,
    status: "active",
  })
  const { data: catalogPage, isLoading: isLoadingCatalog } = useCatalogItems({
    page: 1,
    pageSize: 100,
    isActive: true,
  })
  const { data: units = [] } = useMeasurementUnits()
  const { data: tenantMembersPage } = useTenantMembers(
    { page: 1, pageSize: 100 },
    canSelectLeader
  )
  const { data: currentTenant } = useCurrentTenant()

  const createMeasurementMutation = useCreateMeasurement()
  const updateMeasurementMutation = useUpdateMeasurement()
  const addEvidenceMutation = useAddMeasurementEvidence()
  const deleteEvidenceMutation = useDeleteMeasurementEvidence()
  const addCostMutation = useAddMeasurementCost()
  const deleteCostMutation = useDeleteMeasurementCost()
  const submitMeasurementMutation = useSubmitMeasurement()

  const [initialized, setInitialized] = useState(false)
  const [title, setTitle] = useState("")
  const [date, setDate] = useState(
    () => new Date().toISOString().split("T")[0]
  )
  const [location, setLocation] = useState("")
  const [notes, setNotes] = useState("")
  const [projectId, setProjectId] = useState("")
  const [clientId, setClientId] = useState("")
  const [clientName, setClientName] = useState("")
  const [leaderMembershipId, setLeaderMembershipId] = useState("")
  const [isTeamContext, setIsTeamContext] = useState(requiresProjectSelection)
  const [items, setItems] = useState<MeasurementServiceItem[]>([])
  const [operationalCosts, setOperationalCosts] = useState<OperationalCosts>({
    transport: 0,
    lodging: 0,
    food: 0,
    extraSetup: 0,
    notes: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const serverItemIdsRef = useRef<Set<string>>(new Set())

  const { data: selectedProjectDetail } = useProjectDetail(projectId || null)

  const existingMeasurement = useMemo(() => {
    return existingDetail ? mapMeasurementDetailToView(existingDetail) : null
  }, [existingDetail])

  const isEditing = Boolean(editId)
  const isApproved =
    existingMeasurement?.status === "approved" ||
    existingMeasurement?.isLockedInPayout === true

  const clients = useMemo(
    () => clientsPage?.items ?? [],
    [clientsPage?.items]
  )

  const tenantMembers = useMemo(() => {
    return (tenantMembersPage?.items ?? []).filter(
      (m) => m.status === "active" || m.status === "invite_sent"
    )
  }, [tenantMembersPage?.items])

  const availableProjects = useMemo<ProjectView[]>(() => {
    return (projectsPage?.items ?? []).map((item) =>
      mapProjectListItemToView(item, 0, activeTenantId)
    )
  }, [projectsPage?.items, activeTenantId])

  const selectedProject = useMemo(
    () => availableProjects.find((p) => p.id === projectId) || null,
    [availableProjects, projectId]
  )

  // Catálogo unificado de serviços/materiais da empresa
  const { availableServices, catalogIdByServiceId } = useMemo(() => {
    const idMap = new Map<string, string | null>()
    const companyItems = catalogPage?.items ?? []

    const mapped: ServiceItem[] = companyItems.map((cat) => {
      idMap.set(cat.id, cat.id)
      return {
        id: cat.id,
        itemType: cat.itemType,
        name: cat.name,
        category: cat.category,
        unitId: cat.unit.id,
        unitCode: cat.unit.code,
        unitSymbol: cat.unit.symbol,
        unit: normalizeMeasurementUnit(cat.unit.symbol || cat.unit.code),
        basePrice: cat.defaultUnitPrice ?? 0,
        complexityTags: cat.complexityTags,
        description: cat.description ?? undefined,
        isActive: cat.isActive,
        createdAt: cat.createdAt,
        updatedAt: cat.updatedAt,
      }
    })

    return { availableServices: mapped, catalogIdByServiceId: idMap }
  }, [catalogPage?.items])

  // Inicializa no modo edição a partir do detalhe real
  useEffect(() => {
    if (editId && existingDetail && !initialized) {
      const mapped = mapMeasurementDetailToView(existingDetail)
      setTitle(mapped.title)
      setDate(mapped.date.slice(0, 10))
      setLocation(mapped.location || "")
      setNotes(existingDetail.notes || "")
      setProjectId(mapped.projectId || "")
      setClientId(mapped.clientId || "")
      setClientName(mapped.clientName || "")
      setLeaderMembershipId(existingDetail.leaderMembershipId || "")
      setIsTeamContext(mapped.isTeamContext)
      setItems(mapped.items)
      if (mapped.operationalCosts) {
        setOperationalCosts(mapped.operationalCosts)
      }
      serverItemIdsRef.current = new Set(existingDetail.items.map((i) => i.id))
      setInitialized(true)
    }
  }, [editId, existingDetail, initialized])

  // Pré-seleção via query string ?projectId=
  useEffect(() => {
    if (preselectedProjectId && !editId && !projectId && availableProjects.length > 0) {
      const found = availableProjects.find((p) => p.id === preselectedProjectId)
      if (found) {
        setProjectId(found.id)
        setClientId(found.clientId)
        setClientName(found.clientName)
        if (!location.trim() && found.address) {
          setLocation(found.address)
        }
      }
    }
  }, [preselectedProjectId, editId, projectId, availableProjects, location])

  // Pré-seleção via query string ?clientId=
  useEffect(() => {
    if (
      preselectedClientId &&
      !requiresProjectSelection &&
      !editId &&
      !clientId &&
      clients.length > 0
    ) {
      const found = clients.find((c) => c.id === preselectedClientId)
      if (found) {
        setClientId(found.id)
        setClientName(found.companyName || found.name)
        setIsTeamContext(false)
        if (!location.trim() && found.primaryAddress) {
          const addr = [
            found.primaryAddress.street,
            found.primaryAddress.neighborhood,
            found.primaryAddress.city,
          ]
            .filter(Boolean)
            .join(", ")
          if (addr) setLocation(addr)
        }
      }
    }
  }, [
    preselectedClientId,
    requiresProjectSelection,
    editId,
    clientId,
    clients,
    location,
  ])

  const handleSelectProject = (newProjectId: string) => {
    if (isApproved) return
    setProjectId(newProjectId)
    const proj = availableProjects.find((p) => p.id === newProjectId)
    if (proj) {
      setClientId(proj.clientId)
      setClientName(proj.clientName)
      if (!location.trim() && proj.address) {
        setLocation(proj.address)
      }
    }
    if (errors.project) {
      setErrors((prev) => {
        const rest = { ...prev }
        delete rest.project
        return rest
      })
    }
  }

  const projectScopeItems = useMemo<ProjectScopeItemView[]>(() => {
    if (!selectedProjectDetail) return []
    return selectedProjectDetail.scopeItems.map((s) =>
      mapProjectScopeItemToView(s, selectedProjectDetail.id)
    )
  }, [selectedProjectDetail])

  // Quantidade executada por OUTRAS medições nesta obra (usando agregado real do servidor)
  const scopeItemExecutions = useMemo(() => {
    const map = new Map<string, number>()
    if (!projectId) return map

    for (const s of projectScopeItems) {
      let otherQty = s.measuredQuantity
      if (existingDetail && existingDetail.projectId === projectId) {
        const matchExisting = existingDetail.items.find(
          (i) => i.projectScopeItemId === s.id
        )
        if (matchExisting) {
          otherQty = matchExisting.previouslyMeasuredQuantity
        }
      }
      map.set(s.id, Math.max(0, otherQty))
    }
    return map
  }, [projectId, projectScopeItems, existingDetail])

  const findScopeItem = (service: {
    id?: string
    name?: string
    serviceName?: string
    masterServiceId?: string
    projectScopeItemId?: string | null
  }) => {
    if (service.projectScopeItemId) {
      const exact = projectScopeItems.find(
        (s) => s.id === service.projectScopeItemId
      )
      if (exact) return exact
    }
    const sName = service.name || service.serviceName || ""
    const sId = service.masterServiceId || service.id
    return projectScopeItems.find(
      (s) =>
        (sId && s.catalogItemId === sId) ||
        (sName && s.serviceName.toLowerCase() === sName.toLowerCase())
    )
  }

  const servicesTotal = useMemo(() => calculateServicesTotal(items), [items])
  const costsTotal = useMemo(
    () => calculateOperationalCostsTotal(operationalCosts),
    [operationalCosts]
  )
  const grandTotal = useMemo(
    () => calculateGrandTotal(servicesTotal, costsTotal),
    [servicesTotal, costsTotal]
  )

  const typeBreakdown = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const t = item.itemType || "labor"
        if (t === "material") acc.material += item.subtotal
        else if (t === "subcontract") acc.subcontract += item.subtotal
        else acc.labor += item.subtotal
        return acc
      },
      { labor: 0, material: 0, subcontract: 0 }
    )
  }, [items])

  const inScopeTotal = useMemo(() => {
    return items.reduce((sum, item) => {
      if (item.isOutOfScope) return sum
      if (item.isExceeded && item.exceededQuantity) {
        const withinQty = Math.max(0, item.quantity - item.exceededQuantity)
        return sum + calculateItemSubtotal(withinQty, item.unitPrice)
      }
      return sum + item.subtotal
    }, 0)
  }, [items])

  const auditPendingTotal = useMemo(() => {
    return items.reduce((sum, item) => {
      if (item.isOutOfScope) return sum + item.subtotal
      if (item.isExceeded && item.exceededQuantity) {
        return sum + calculateItemSubtotal(item.exceededQuantity, item.unitPrice)
      }
      return sum
    }, 0)
  }, [items])

  const addItemFromService = (service: ServiceItem, forceOutOfScope = false) => {
    if (isApproved) return
    const matchedScope = !forceOutOfScope ? findScopeItem(service) : undefined

    let isExceeded = false
    let exceededQuantity: number | undefined = undefined
    let auditStatus: AuditStatus = "not_required"

    if (forceOutOfScope || (projectScopeItems.length > 0 && !matchedScope)) {
      auditStatus = "pending"
    } else if (matchedScope) {
      const otherQty = scopeItemExecutions.get(matchedScope.id) || 0
      const existingInForm = items
        .filter(
          (i) =>
            !i.isOutOfScope &&
            (i.projectScopeItemId === matchedScope.id ||
              (i.masterServiceId &&
                i.masterServiceId === matchedScope.catalogItemId) ||
              i.serviceName.toLowerCase() ===
                matchedScope.serviceName.toLowerCase())
        )
        .reduce((sum, i) => sum + i.quantity, 0)

      const totalWithNew = otherQty + existingInForm + 1
      if (totalWithNew > matchedScope.maxQuantity) {
        isExceeded = true
        exceededQuantity = totalWithNew - matchedScope.maxQuantity
        auditStatus = "pending"
      }
    }

    const basePrice =
      matchedScope?.unitSalePrice && matchedScope.unitSalePrice > 0
        ? matchedScope.unitSalePrice
        : (service.basePrice ?? 0)

    const catalogItemId = catalogIdByServiceId.get(service.id) ?? null
    const resolvedUnit = normalizeMeasurementUnit(
      matchedScope ? matchedScope.unit : service.unit
    )
    const resolvedUnitId = matchedScope?.unitId || service.unitId

    const newItem: MeasurementServiceItem = {
      id: `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      masterServiceId: catalogItemId ?? undefined,
      serviceId: service.id,
      projectScopeItemId: matchedScope?.id ?? null,
      unitId: resolvedUnitId,
      itemType: matchedScope?.itemType || service.itemType || "labor",
      serviceName: service.name,
      materialName: "",
      unit: resolvedUnit,
      quantity: 1,
      unitPrice: basePrice,
      subtotal: calculateItemSubtotal(1, basePrice),
      isOutOfScope:
        forceOutOfScope || (projectScopeItems.length > 0 && !matchedScope),
      isExceeded,
      exceededQuantity,
      exceededReason: isExceeded ? "client_additive" : undefined,
      auditStatus:
        forceOutOfScope || (projectScopeItems.length > 0 && !matchedScope)
          ? "pending"
          : auditStatus,
    }

    setItems((prev) => [...prev, newItem])
    if (errors.items) {
      setErrors((prev) => {
        const rest = { ...prev }
        delete rest.items
        return rest
      })
    }
  }

  const addOutOfScopeItem = (service: ServiceItem) => {
    addItemFromService(service, true)
  }

  const addManualItem = (itemType: CatalogItemType = "labor") => {
    if (isApproved) return
    const isOutOfScopeContext = projectScopeItems.length > 0
    const defaultUnitObj =
      itemType === "subcontract"
        ? units.find((u) => u.code === "diaria") || units[0]
        : itemType === "material"
          ? units.find((u) => u.code === "un") || units[0]
          : units.find((u) => u.code === "m2") || units[0]

    const newItem: MeasurementServiceItem = {
      id: `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      serviceId: `manual-${Date.now().toString(36)}`,
      unitId: defaultUnitObj?.id ?? null,
      itemType,
      serviceName: "",
      materialName: "",
      unit: normalizeMeasurementUnit(
        defaultUnitObj?.symbol || defaultUnitObj?.code || "m2"
      ),
      quantity: 1,
      unitPrice: 0,
      subtotal: 0,
      isOutOfScope: isOutOfScopeContext,
      isExceeded: false,
      auditStatus: isOutOfScopeContext ? "pending" : "not_required",
    }

    setItems((prev) => [...prev, newItem])
    if (errors.items) {
      setErrors((prev) => {
        const rest = { ...prev }
        delete rest.items
        return rest
      })
    }
  }

  const updateItem = (
    itemId: string,
    field:
      | "serviceName"
      | "materialName"
      | "unit"
      | "unitId"
      | "itemType"
      | "quantity"
      | "unitPrice",
    value: string | number
  ) => {
    if (isApproved) return
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item

        const updated = { ...item }

        if (field === "serviceName") {
          updated.serviceName = String(value)
        } else if (field === "materialName") {
          updated.materialName = String(value)
        } else if (field === "unit") {
          updated.unit = String(value)
        } else if (field === "unitId") {
          updated.unitId = String(value) || null
        } else if (field === "itemType") {
          updated.itemType = value as CatalogItemType
        } else if (field === "quantity") {
          const num =
            typeof value === "number" ? value : parseFloat(String(value)) || 0
          updated.quantity = num
          updated.subtotal = calculateItemSubtotal(num, updated.unitPrice)

          if (!updated.isOutOfScope) {
            const matchedScope = findScopeItem(updated)
            if (matchedScope) {
              const otherInProject =
                scopeItemExecutions.get(matchedScope.id) || 0
              const otherInForm = items
                .filter(
                  (i) =>
                    i.id !== itemId &&
                    !i.isOutOfScope &&
                    (i.projectScopeItemId === matchedScope.id ||
                      (i.masterServiceId &&
                        i.masterServiceId === matchedScope.catalogItemId) ||
                      i.serviceName.toLowerCase() ===
                        matchedScope.serviceName.toLowerCase())
                )
                .reduce((sum, i) => sum + i.quantity, 0)

              const totalCombined = otherInProject + otherInForm + num
              if (totalCombined > matchedScope.maxQuantity) {
                updated.isExceeded = true
                updated.exceededQuantity =
                  totalCombined - matchedScope.maxQuantity
                updated.auditStatus = "pending"
                if (!updated.exceededReason) {
                  updated.exceededReason = "client_additive"
                }
              } else {
                updated.isExceeded = false
                updated.exceededQuantity = undefined
                updated.auditStatus = "not_required"
              }
            }
          }
        } else if (field === "unitPrice") {
          const num =
            typeof value === "number" ? value : parseFloat(String(value)) || 0
          updated.unitPrice = num
          updated.subtotal = calculateItemSubtotal(updated.quantity, num)
        }

        return updated
      })
    )
  }

  const updateItemAuditField = <K extends keyof MeasurementServiceItem>(
    itemId: string,
    field: K,
    value: MeasurementServiceItem[K]
  ) => {
    if (isApproved) return
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, [field]: value } : i))
    )
  }

  const removeItem = (itemId: string) => {
    if (isApproved) return
    setItems((prev) => prev.filter((i) => i.id !== itemId))
  }

  const updateOperationalCost = (
    field: keyof OperationalCosts,
    value: string | number
  ) => {
    if (isApproved) return
    setOperationalCosts((prev) => ({
      ...prev,
      [field]: field === "notes" ? String(value) : Number(value) || 0,
    }))
  }

  const resolveUnit = (item: MeasurementServiceItem): MeasurementUnitResponse | undefined => {
    const normalized = normalizeMeasurementUnit(item.unit)
    return (
      units.find(
        (u) =>
          (item.unitId && u.id === item.unitId) ||
          u.code === item.unit ||
          u.symbol === item.unit ||
          normalizeMeasurementUnit(u.code) === normalized
      ) || units[0]
    )
  }

  const validateForSubmit = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!title.trim()) {
      newErrors.title = "Informe um título ou nome para a medição."
    }

    if (requiresProjectSelection && !projectId) {
      newErrors.project =
        "Selecione a qual projeto esta medição será vinculada."
    }

    if (!requiresProjectSelection && !isTeamContext && !clientId) {
      newErrors.client = "Selecione ou cadastre o cliente contratante."
    }

    if (items.length === 0) {
      newErrors.items = "Adicione ao menos um serviço na medição."
    } else {
      const hasInvalidItem = items.some(
        (i) => !i.serviceName?.trim() || i.quantity <= 0
      )
      if (hasInvalidItem) {
        newErrors.items =
          "Todos os itens devem possuir nome e quantidade maior que zero."
      }

      const requireEvidence =
        currentTenant?.settings?.requireMeasurementEvidence ?? false

      const missingPhotoExceeded = items.find(
        (i) => i.isExceeded && !i.evidencePhotoUrl
      )
      if (missingPhotoExceeded) {
        newErrors.audit = `O item excedente "${missingPhotoExceeded.serviceName}" requer o envio de foto de evidência da obra para liberação.`
      }

      const missingDetailsOutOfScope = items.find(
        (i) =>
          i.isOutOfScope &&
          (!i.justificationNotes?.trim() || !i.evidencePhotoUrl)
      )
      if (missingDetailsOutOfScope) {
        if (!missingDetailsOutOfScope.justificationNotes?.trim()) {
          newErrors.audit = `O item fora de escopo "${missingDetailsOutOfScope.serviceName}" requer uma justificativa textual detalhada.`
        } else if (!missingDetailsOutOfScope.evidencePhotoUrl) {
          newErrors.audit = `O item fora de escopo "${missingDetailsOutOfScope.serviceName}" requer o envio de foto de evidência da obra.`
        }
      }

      if (requireEvidence && !newErrors.audit) {
        const missingGeneralEvidence = items.find((i) => !i.evidencePhotoUrl)
        if (missingGeneralEvidence) {
          newErrors.audit = `A empresa exige evidência fotográfica nos itens. Anexe uma foto ao item "${missingGeneralEvidence.serviceName}".`
        }
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const buildApiItems = (): MeasurementItemInput[] => {
    return items.map((item, idx) => {
      const resolvedUnit = resolveUnit(item)
      const matchedScope = !item.isOutOfScope ? findScopeItem(item) : undefined
      const unitPriceValue = Number(item.unitPrice) || 0

      return {
        id: serverItemIdsRef.current.has(item.id) ? item.id : null,
        projectScopeItemId:
          item.projectScopeItemId || matchedScope?.id || null,
        catalogItemId: item.masterServiceId || null,
        itemType: item.itemType || "labor",
        environment: item.environment || null,
        itemName: item.serviceName.trim() || `Item ${idx + 1}`,
        materialName: item.materialName?.trim() || null,
        unitId: resolvedUnit?.id || null,
        unitCode: resolvedUnit?.code || "m2",
        quantity: Number(item.quantity) || 0,
        unitPrice: unitPriceValue,
        payoutUnitPrice: unitPriceValue,
        exceededReason: item.exceededReason || null,
        justificationNotes: item.justificationNotes?.trim() || null,
        sortOrder: idx + 1,
      }
    })
  }

  const buildApiCosts = (): MeasurementCostInput[] => {
    const costList: MeasurementCostInput[] = []
    if (operationalCosts.transport && operationalCosts.transport > 0) {
      costList.push({
        costType: "transport",
        description: operationalCosts.notes?.trim() || "Deslocamento / Combustível",
        amount: Number(operationalCosts.transport),
      })
    }
    if (operationalCosts.lodging && operationalCosts.lodging > 0) {
      costList.push({
        costType: "lodging",
        description: null,
        amount: Number(operationalCosts.lodging),
      })
    }
    if (operationalCosts.food && operationalCosts.food > 0) {
      costList.push({
        costType: "food",
        description: null,
        amount: Number(operationalCosts.food),
      })
    }
    if (operationalCosts.extraSetup && operationalCosts.extraSetup > 0) {
      costList.push({
        costType: "extra_setup",
        description: null,
        amount: Number(operationalCosts.extraSetup),
      })
    }
    return costList
  }

  const saveMeasurement = async (shouldSubmit: boolean) => {
    if (isApproved) {
      toast({
        variant: "destructive",
        title: "Alteração bloqueada",
        description: "Medições aprovadas ou quitadas não podem ser alteradas.",
      })
      return
    }

    if (shouldSubmit) {
      if (!validateForSubmit()) return
    } else {
      if (!title.trim()) {
        setErrors({
          title: "Informe ao menos um título para salvar como rascunho.",
        })
        return
      }
      if (requiresProjectSelection && !projectId) {
        setErrors({
          project: "Selecione o projeto vinculado para salvar o rascunho.",
        })
        return
      }
    }

    setIsSubmitting(true)
    const apiItems = buildApiItems()
    const apiCosts = buildApiCosts()

    try {
      let measurementId = existingDetail?.id || ""

      if (existingDetail) {
        // 1. Sincroniza despesas operacionais existentes vs atuais
        for (const oldCost of existingDetail.costs) {
          await deleteCostMutation.mutateAsync({
            measurementId: existingDetail.id,
            costId: oldCost.id,
          })
        }
        for (const cost of apiCosts) {
          await addCostMutation.mutateAsync({
            measurementId: existingDetail.id,
            data: cost,
          })
        }

        // 2. Atualiza dados principais e itens (preservando IDs existentes)
        const updated = await updateMeasurementMutation.mutateAsync({
          id: existingDetail.id,
          data: {
            projectId: projectId || null,
            clientId: selectedProject?.clientId || clientId || null,
            leaderMembershipId: leaderMembershipId || null,
            title: title.trim(),
            referenceDate: date,
            location: location.trim() || null,
            notes: operationalCosts.notes?.trim() || notes.trim() || null,
            isTeamContext: requiresProjectSelection ? true : isTeamContext,
            items: apiItems,
          },
        })
        measurementId = updated.id

        // 3. Sincroniza evidências novas/removidas por item
        for (let idx = 0; idx < items.length; idx++) {
          const formItem = items[idx]
          const serverItem =
            updated.items.find((si) => si.id === formItem.id) ||
            updated.items[idx]
          if (!serverItem) continue

          const prevPhoto = serverItem.evidences[0]?.fileUrl
          if (!formItem.evidencePhotoUrl && serverItem.evidences.length > 0) {
            for (const ev of serverItem.evidences) {
              await deleteEvidenceMutation.mutateAsync({
                measurementId: updated.id,
                measurementItemId: serverItem.id,
                evidenceId: ev.id,
              })
            }
          } else if (
            formItem.evidencePhotoUrl &&
            formItem.evidencePhotoUrl !== prevPhoto
          ) {
            for (const ev of serverItem.evidences) {
              await deleteEvidenceMutation.mutateAsync({
                measurementId: updated.id,
                measurementItemId: serverItem.id,
                evidenceId: ev.id,
              })
            }
            await addEvidenceMutation.mutateAsync({
              measurementId: updated.id,
              measurementItemId: serverItem.id,
              data: {
                fileUrl: formItem.evidencePhotoUrl,
                storageKey: `inline/${Date.now()}-${idx}`,
                fileName: `evidencia-${idx + 1}.jpg`,
                contentType: detectDataUrlMimeType(formItem.evidencePhotoUrl),
              },
            })
          }
        }
      } else {
        // 1. Cria medição (rascunho inicial para anexar evidências antes do submit)
        const created = await createMeasurementMutation.mutateAsync({
          projectId: projectId || null,
          clientId: selectedProject?.clientId || clientId || null,
          leaderMembershipId: leaderMembershipId || null,
          title: title.trim(),
          referenceDate: date,
          location: location.trim() || null,
          notes: operationalCosts.notes?.trim() || notes.trim() || null,
          isTeamContext: requiresProjectSelection ? true : isTeamContext,
          items: apiItems,
          costs: apiCosts.length > 0 ? apiCosts : null,
          submitImmediately: false,
        })
        measurementId = created.id

        // 2. Anexa evidências nos itens recém-criados
        for (let idx = 0; idx < items.length; idx++) {
          const formItem = items[idx]
          const createdItem = created.items[idx]
          if (formItem.evidencePhotoUrl && createdItem) {
            await addEvidenceMutation.mutateAsync({
              measurementId: created.id,
              measurementItemId: createdItem.id,
              data: {
                fileUrl: formItem.evidencePhotoUrl,
                storageKey: `inline/${Date.now()}-${idx}`,
                fileName: `evidencia-${idx + 1}.jpg`,
                contentType: detectDataUrlMimeType(formItem.evidencePhotoUrl),
              },
            })
          }
        }
      }

      if (shouldSubmit && measurementId) {
        await submitMeasurementMutation.mutateAsync({
          measurementId,
          data: {},
        })
      }

      toast({
        title: shouldSubmit
          ? "Medição enviada para conferência!"
          : existingDetail
            ? "Rascunho atualizado!"
            : "Rascunho salvo!",
        description: `"${title.trim()}" foi gravado no servidor.`,
      })

      navigate(projectId ? `/projetos/${projectId}/medicoes` : "/medicoes")
    } catch (error) {
      toast({
        variant: "destructive",
        title: shouldSubmit
          ? "Erro ao enviar medição"
          : "Erro ao salvar medição",
        description: getApiErrorMessage(error),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const canSaveDraft = useMemo(() => {
    if (isApproved) return false
    if (!title.trim() || !date) return false
    if (requiresProjectSelection && !projectId) return false
    if (!requiresProjectSelection && !isTeamContext && !clientId) return false
    if (items.length === 0) return false
    if (items.some((i) => !i.serviceName?.trim() || Number(i.quantity) <= 0)) {
      return false
    }
    return true
  }, [
    isApproved,
    title,
    date,
    requiresProjectSelection,
    projectId,
    isTeamContext,
    clientId,
    items,
  ])

  const canFinalize = useMemo(() => {
    if (!canSaveDraft) return false
    const requireEvidence =
      currentTenant?.settings?.requireMeasurementEvidence ?? false
    if (items.some((i) => i.isExceeded && !i.evidencePhotoUrl)) {
      return false
    }
    if (
      items.some(
        (i) =>
          i.isOutOfScope &&
          (!i.justificationNotes?.trim() || !i.evidencePhotoUrl)
      )
    ) {
      return false
    }
    if (requireEvidence && items.some((i) => !i.evidencePhotoUrl)) {
      return false
    }
    return true
  }, [canSaveDraft, items, currentTenant?.settings?.requireMeasurementEvidence])

  return {
    isEditing,
    isApproved,
    canSaveDraft,
    canFinalize,
    isLoadingInitial:
      (Boolean(editId) && isLoadingDetail && !initialized) ||
      isLoadingProjects ||
      isLoadingCatalog,
    existingMeasurement,
    availableServices,
    units,
    tenantMembers,
    canSelectLeader,
    leaderMembershipId,
    setLeaderMembershipId,
    title,
    setTitle,
    date,
    setDate,
    location,
    setLocation,
    projectId,
    handleSelectProject,
    availableProjects,
    requiresProjectSelection,
    selectedProject,
    projectScopeItems,
    scopeItemExecutions,
    findScopeItem,
    clientId,
    setClientId,
    clientName,
    setClientName,
    isTeamContext,
    setIsTeamContext,
    items,
    operationalCosts,
    errors,
    isSubmitting,
    servicesTotal,
    laborTotal: typeBreakdown.labor,
    materialTotal: typeBreakdown.material,
    subcontractTotal: typeBreakdown.subcontract,
    inScopeTotal,
    auditPendingTotal,
    costsTotal,
    grandTotal,
    addItemFromService,
    addOutOfScopeItem,
    addManualItem,
    updateItem,
    updateItemAuditField,
    removeItem,
    updateOperationalCost,
    handleSaveDraft: () => saveMeasurement(false),
    handleFinalizeAndShare: () => saveMeasurement(true),
  }
}
