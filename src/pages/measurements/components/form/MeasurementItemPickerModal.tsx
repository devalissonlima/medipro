import React, { useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FolderPlus,
  Hammer,
  Layers,
  Package,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import type {
  CatalogItemListItemResponse,
  MemberCatalogItemResponse,
} from "@/types/api"
import type { CatalogItemType } from "@/types/catalog"
import { CATALOG_ITEM_TYPE_BADGES } from "@/types/catalog"
import type { ProjectScopeItemView } from "@/utils/projectMappers"
import { normalizeMeasurementUnit, type ServiceItem } from "@/types/service"
import { formatCurrency } from "@/utils/calculations"

export interface MeasurementScopeSelectOptions {
  unitPrice: number
  importToMyCatalog?: boolean
  memberCatalogItemId?: string | null
  companyCatalogItem?: CatalogItemListItemResponse | null
}

interface MeasurementItemPickerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab?: "scope" | "extras"
  hasPersonalCatalog: boolean
  projectScopeItems: ProjectScopeItemView[]
  scopeExecutionMap?: Map<string, number>
  myCatalogItems: MemberCatalogItemResponse[]
  companyCatalogItems: CatalogItemListItemResponse[]
  extraServices: ServiceItem[]
  alreadyAddedScopeIds?: Set<string>
  alreadyAddedServiceIds?: Set<string>
  isSubmittingImport?: boolean
  onSelectScopeItem: (
    scopeItem: ProjectScopeItemView,
    options: MeasurementScopeSelectOptions
  ) => Promise<void> | void
  onSelectExtraService: (service: ServiceItem, isOutOfScope: boolean) => void
  onAddManualExtra: (isOutOfScope: boolean) => void
}

type MainPickerTab = "scope" | "extras"
type NatureFilter = "all" | CatalogItemType
type ScopeOriginStatus = "in_my_catalog" | "new_in_company" | "project_adhoc"

interface ResolvedScopeOrigin {
  status: ScopeOriginStatus
  originLabel: string
  originBadgeClass: string
  presetPrice: number | null
  memberItem: MemberCatalogItemResponse | null
  companyItem: CatalogItemListItemResponse | null
  categoryLabel: string | null
}

const NATURE_FILTERS: Array<{
  value: NatureFilter
  label: string
  icon?: typeof Hammer
}> = [
  { value: "all", label: "Todos" },
  { value: "labor", label: "Mão de Obra", icon: Hammer },
  { value: "material", label: "Materiais", icon: Package },
  { value: "subcontract", label: "Terceiros", icon: Users },
]

function resolveScopeOrigin(
  scope: ProjectScopeItemView,
  hasPersonalCatalog: boolean,
  myCatalogByCatalogId: Map<string, MemberCatalogItemResponse>,
  companyCatalogById: Map<string, CatalogItemListItemResponse>
): ResolvedScopeOrigin {
  if (!scope.catalogItemId) {
    return {
      status: "project_adhoc",
      originLabel: "Item do Projeto",
      originBadgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
      presetPrice: hasPersonalCatalog ? null : scope.unitSalePrice,
      memberItem: null,
      companyItem: null,
      categoryLabel: null,
    }
  }

  const companyItem = companyCatalogById.get(scope.catalogItemId) ?? null

  if (!hasPersonalCatalog) {
    return {
      status: "in_my_catalog",
      originLabel: "No catálogo",
      originBadgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      presetPrice:
        companyItem?.defaultUnitPrice ?? scope.unitSalePrice ?? null,
      memberItem: null,
      companyItem,
      categoryLabel: companyItem?.category ?? null,
    }
  }

  const memberItem = myCatalogByCatalogId.get(scope.catalogItemId) ?? null
  if (memberItem) {
    return {
      status: "in_my_catalog",
      originLabel: "No meu catálogo",
      originBadgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      presetPrice: memberItem.unitPrice,
      memberItem,
      companyItem,
      categoryLabel: memberItem.category || companyItem?.category || null,
    }
  }

  return {
    status: "new_in_company",
    originLabel: "Novo no catálogo",
    originBadgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    presetPrice: null,
    memberItem: null,
    companyItem,
    categoryLabel: companyItem?.category ?? null,
  }
}

export const MeasurementItemPickerModal: React.FC<
  MeasurementItemPickerModalProps
> = ({
  open,
  onOpenChange,
  initialTab,
  hasPersonalCatalog,
  projectScopeItems,
  scopeExecutionMap,
  myCatalogItems,
  companyCatalogItems,
  extraServices,
  alreadyAddedScopeIds,
  alreadyAddedServiceIds,
  isSubmittingImport = false,
  onSelectScopeItem,
  onSelectExtraService,
  onAddManualExtra,
}) => {
  const hasScope = projectScopeItems.length > 0

  const [activeTab, setActiveTab] = useState<MainPickerTab>("scope")
  const [natureFilter, setNatureFilter] = useState<NatureFilter>("all")
  const [search, setSearch] = useState("")
  const [expandedScopeId, setExpandedScopeId] = useState<string | null>(null)
  const [inlineUnitPrice, setInlineUnitPrice] = useState("")
  const [importToMyCatalog, setImportToMyCatalog] = useState(false)
  const [priceError, setPriceError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setActiveTab(hasScope ? (initialTab ?? "scope") : "extras")
    setNatureFilter("all")
    setSearch("")
    setExpandedScopeId(null)
    setInlineUnitPrice("")
    setImportToMyCatalog(false)
    setPriceError(null)
  }, [open, initialTab, hasScope])

  const myCatalogByCatalogId = useMemo(() => {
    const map = new Map<string, MemberCatalogItemResponse>()
    for (const item of myCatalogItems) {
      if (item.catalogItemId && item.isActive) {
        map.set(item.catalogItemId, item)
      }
    }
    return map
  }, [myCatalogItems])

  const companyCatalogById = useMemo(() => {
    const map = new Map<string, CatalogItemListItemResponse>()
    for (const item of companyCatalogItems) {
      map.set(item.id, item)
    }
    return map
  }, [companyCatalogItems])

  const enrichedScopeItems = useMemo(() => {
    return projectScopeItems.map((scope) => {
      const origin = resolveScopeOrigin(
        scope,
        hasPersonalCatalog,
        myCatalogByCatalogId,
        companyCatalogById
      )
      const measured =
        scopeExecutionMap?.get(scope.id) ?? scope.measuredQuantity
      const remaining = Math.max(0, scope.contractedQuantity - measured)
      return {
        scope,
        origin,
        measured,
        remaining,
      }
    })
  }, [
    projectScopeItems,
    hasPersonalCatalog,
    myCatalogByCatalogId,
    companyCatalogById,
    scopeExecutionMap,
  ])

  const filteredScopeItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enrichedScopeItems.filter(({ scope, origin }) => {
      if (
        natureFilter !== "all" &&
        (scope.itemType || "labor") !== natureFilter
      ) {
        return false
      }
      if (!q) return true
      return (
        scope.serviceName.toLowerCase().includes(q) ||
        (scope.environment && scope.environment.toLowerCase().includes(q)) ||
        (scope.description && scope.description.toLowerCase().includes(q)) ||
        (origin.categoryLabel &&
          origin.categoryLabel.toLowerCase().includes(q)) ||
        origin.originLabel.toLowerCase().includes(q)
      )
    })
  }, [enrichedScopeItems, natureFilter, search])

  const filteredExtraServices = useMemo(() => {
    const q = search.trim().toLowerCase()
    return extraServices.filter((svc) => {
      if (natureFilter !== "all" && (svc.itemType || "labor") !== natureFilter) {
        return false
      }
      if (!q) return true
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q) ||
        (svc.description && svc.description.toLowerCase().includes(q)) ||
        svc.complexityTags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [extraServices, natureFilter, search])

  const resetInlineConfig = () => {
    setExpandedScopeId(null)
    setInlineUnitPrice("")
    setImportToMyCatalog(false)
    setPriceError(null)
  }

  const handleTabSwitch = (tab: MainPickerTab) => {
    setActiveTab(tab)
    resetInlineConfig()
  }

  const handleOpenInlineScope = (
    scope: ProjectScopeItemView,
    origin: ResolvedScopeOrigin
  ) => {
    if (expandedScopeId === scope.id) {
      resetInlineConfig()
      return
    }
    setExpandedScopeId(scope.id)
    setPriceError(null)
    setImportToMyCatalog(false)
    if (!hasPersonalCatalog && origin.presetPrice !== null && origin.presetPrice > 0) {
      setInlineUnitPrice(String(origin.presetPrice))
    } else {
      setInlineUnitPrice("")
    }
  }

  const handleConfirmInlineScope = async (
    scope: ProjectScopeItemView,
    origin: ResolvedScopeOrigin
  ) => {
    const trimmed = inlineUnitPrice.trim().replace(",", ".")
    const parsed = trimmed === "" ? 0 : Number(trimmed)
    if (Number.isNaN(parsed) || parsed < 0) {
      setPriceError("Informe um valor unitário válido (maior ou igual a zero).")
      return
    }

    setPriceError(null)
    await onSelectScopeItem(scope, {
      unitPrice: parsed,
      importToMyCatalog:
        origin.status === "new_in_company" && hasPersonalCatalog
          ? importToMyCatalog
          : false,
      memberCatalogItemId: origin.memberItem?.id ?? null,
      companyCatalogItem: origin.companyItem,
    })
  }

  const extrasTabLabel = hasScope
    ? hasPersonalCatalog
      ? "Meu Catálogo / Extras"
      : "Catálogo / Extras"
    : hasPersonalCatalog
      ? "Meu Catálogo"
      : "Catálogo de Serviços"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onClose={() => onOpenChange(false)}
        className="max-w-4xl p-0 flex flex-col h-[calc(100dvh-2rem)] sm:h-[660px] max-h-[calc(100dvh-2rem)] sm:max-h-[90dvh] overflow-hidden bg-white"
      >
        {/* Cabeçalho Fixo */}
        <div className="px-5 pt-5 pb-3.5 sm:px-6 border-b border-slate-200 bg-white space-y-3.5 shrink-0">
          <DialogHeader className="mb-0">
            <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl">
              <ClipboardList className="h-5 w-5 text-amber-600 shrink-0" />
              <span>Adicionar Item na Medição</span>
            </DialogTitle>
            <DialogDescription>
              {hasScope
                ? "Selecione diretamente os serviços previstos no escopo da obra ou adicione um item extra fora do escopo."
                : "Este projeto não possui escopo fechado — escolha um serviço do catálogo ou adicione manualmente."}
            </DialogDescription>
          </DialogHeader>

          {/* 2 Abas Principais (quando projeto possui escopo) */}
          {hasScope && (
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <Button
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => handleTabSwitch("scope")}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "scope"
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    activeTab === "scope" ? "text-blue-600" : "text-slate-400"
                  }`}
                />
                <span className="truncate">Escopo do Projeto</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    activeTab === "scope"
                      ? "bg-blue-600 text-white"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {projectScopeItems.length}
                </span>
              </Button>

              <Button
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => handleTabSwitch("extras")}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "extras"
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-amber-300"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FolderPlus
                  className={`h-4 w-4 shrink-0 ${
                    activeTab === "extras" ? "text-amber-600" : "text-slate-400"
                  }`}
                />
                <span className="truncate">{extrasTabLabel}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    activeTab === "extras"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {extraServices.length}
                </span>
              </Button>
            </div>
          )}

          {/* Barra de Busca + Filtro de Natureza */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
              <Input
                placeholder={
                  activeTab === "scope"
                    ? "Buscar item do escopo ou ambiente..."
                    : "Buscar no catálogo por nome ou categoria..."
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-8 h-9 text-xs bg-slate-50/60 focus:bg-white"
              />
              {search && (
                <Button
                  type="button"
                  variant="unstyled"
                  size="auto"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Limpar busca"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap scrollbar-none pb-0.5">
              {NATURE_FILTERS.map((filter) => {
                const isSelected = natureFilter === filter.value
                const Icon = filter.icon
                return (
                  <Button
                    key={filter.value}
                    type="button"
                    variant="unstyled"
                    size="auto"
                    onClick={() => setNatureFilter(filter.value)}
                    className={`shrink-0 min-h-11 md:min-h-0 inline-flex items-center gap-1 rounded-full px-3.5 py-2 md:px-2.5 md:py-1 text-xs md:text-[11px] font-semibold transition-colors ${
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    }`}
                  >
                    {Icon && <Icon className="h-3 w-3" />}
                    {filter.label}
                  </Button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Corpo Rolável */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-slate-50/70 space-y-3">
          {activeTab === "scope" && hasScope ? (
            filteredScopeItems.length === 0 ? (
              <EmptyFilterState
                hasSearch={search.trim() !== "" || natureFilter !== "all"}
                emptyTitle="Nenhum item de escopo encontrado"
                emptySubtitle="Tente limpar a busca ou alterar o filtro de natureza."
                onClearFilters={() => {
                  setSearch("")
                  setNatureFilter("all")
                }}
              />
            ) : (
              <div className="space-y-2.5">
                {filteredScopeItems.map(
                  ({ scope, origin, measured, remaining }) => {
                    const typeBadge =
                      CATALOG_ITEM_TYPE_BADGES[scope.itemType || "labor"]
                    const unitLabel = normalizeMeasurementUnit(scope.unit)
                    const isAlreadyAdded = alreadyAddedScopeIds?.has(scope.id)
                    const isExpanded = expandedScopeId === scope.id
                    const needsInlineInput =
                      origin.status === "new_in_company" ||
                      origin.status === "project_adhoc"

                    return (
                      <div
                        key={scope.id}
                        className={`rounded-xl border bg-white p-3.5 sm:p-4 transition-all ${
                          isExpanded
                            ? "border-blue-400 ring-2 ring-blue-500/15 shadow-sm"
                            : "border-slate-200/90 hover:border-slate-300 shadow-2xs"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1.5 min-w-0 flex-1">
                            {/* Badges de tipo e origem */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant="outline"
                                className={`text-[10px] font-semibold ${typeBadge.className}`}
                              >
                                {typeBadge.label}
                              </Badge>

                              <Badge
                                variant="outline"
                                className={`text-[10px] font-semibold ${origin.originBadgeClass}`}
                              >
                                {origin.status === "new_in_company" && (
                                  <Sparkles className="h-2.5 w-2.5 mr-1 inline" />
                                )}
                                {origin.originLabel}
                              </Badge>

                              {scope.environment && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] font-medium bg-amber-50 text-amber-800 border-amber-200"
                                >
                                  {scope.environment}
                                </Badge>
                              )}

                              {isAlreadyAdded && (
                                <Badge className="text-[10px] font-semibold bg-slate-800 text-white">
                                  Já na medição
                                </Badge>
                              )}
                            </div>

                            {/* Nome + Descrição */}
                            <h4 className="font-bold text-slate-900 text-sm leading-snug">
                              {scope.serviceName}
                            </h4>
                            {scope.description && (
                              <p className="text-[11px] text-slate-500 line-clamp-2">
                                {scope.description}
                              </p>
                            )}

                            {/* Progresso do Escopo */}
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px]">
                              <span className="text-slate-500">
                                Previsto:{" "}
                                <strong className="font-semibold text-slate-800 font-mono">
                                  {scope.contractedQuantity} {unitLabel}
                                </strong>
                              </span>
                              <span className="text-slate-500">
                                Medido:{" "}
                                <strong className="font-semibold text-slate-800 font-mono">
                                  {measured} {unitLabel}
                                </strong>
                              </span>
                              <span
                                className={
                                  remaining <= 0
                                    ? "text-rose-600 font-semibold"
                                    : "text-emerald-700 font-semibold"
                                }
                              >
                                Restam:{" "}
                                <strong className="font-mono">
                                  {remaining} {unitLabel}
                                </strong>
                              </span>
                            </div>
                          </div>

                          {/* Coluna de Ação */}
                          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                            {origin.status === "in_my_catalog" &&
                              origin.presetPrice !== null && (
                                <div className="text-left sm:text-right">
                                  <span className="block text-[10px] uppercase font-semibold text-slate-400">
                                    {hasPersonalCatalog
                                      ? "Meu Valor"
                                      : "Valor Base"}
                                  </span>
                                  <span className="font-mono text-sm font-bold text-slate-900">
                                    {formatCurrency(origin.presetPrice)}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {" "}
                                    / {unitLabel}
                                  </span>
                                </div>
                              )}

                            {!needsInlineInput ? (
                              <Button
                                type="button"
                                size="sm"
                                disabled={isSubmittingImport}
                                onClick={() =>
                                  onSelectScopeItem(scope, {
                                    unitPrice: origin.presetPrice ?? 0,
                                    memberCatalogItemId:
                                      origin.memberItem?.id ?? null,
                                    companyCatalogItem: origin.companyItem,
                                  })
                                }
                                className="min-h-11 md:min-h-0 md:h-8 w-full sm:w-auto text-xs font-semibold"
                              >
                                <Plus className="h-3.5 w-3.5 mr-1" />
                                Selecionar
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant={isExpanded ? "outline" : "default"}
                                onClick={() =>
                                  handleOpenInlineScope(scope, origin)
                                }
                                className={
                                  isExpanded
                                    ? "min-h-11 md:min-h-0 md:h-8 w-full sm:w-auto text-xs"
                                    : "min-h-11 md:min-h-0 md:h-8 w-full sm:w-auto text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                                }
                              >
                                {isExpanded
                                  ? "Fechar"
                                  : "Informar Valor e Adicionar"}
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Painel Inline para Novo no Catálogo / Item do Projeto */}
                        {isExpanded && needsInlineInput && (
                          <div className="mt-3 pt-3 border-t border-slate-200 bg-slate-50/80 -mx-3.5 -mb-3.5 sm:-mx-4 sm:-mb-4 px-3.5 py-3 sm:px-4 rounded-b-xl space-y-3">
                            {origin.status === "project_adhoc" && (
                              <p className="text-[11px] text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg px-2.5 py-1.5">
                                Este item faz parte do escopo contratado do
                                projeto e não exigirá foto ou justificativa de
                                fora de escopo.
                              </p>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                              <div className="sm:col-span-5 space-y-1">
                                <label className="block text-xs font-semibold text-slate-700">
                                  {hasPersonalCatalog
                                    ? "Meu Valor Unitário (R$)"
                                    : "Valor Unitário (R$)"}{" "}
                                  <span className="text-slate-400 font-normal">
                                    / {unitLabel}
                                  </span>
                                </label>
                                <div className="relative">
                                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                                    R$
                                  </span>
                                  <Input
                                    type="number"
                                    inputMode="decimal"
                                    step="0.01"
                                    min="0"
                                    autoFocus
                                    placeholder="0,00"
                                    value={inlineUnitPrice}
                                    onChange={(e) => {
                                      setInlineUnitPrice(e.target.value)
                                      if (priceError) setPriceError(null)
                                    }}
                                    className="md:h-9 pl-9 bg-white md:text-xs font-mono font-semibold"
                                  />
                                </div>
                              </div>

                              <div className="sm:col-span-7 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                {origin.status === "new_in_company" &&
                                  hasPersonalCatalog && (
                                    <label
                                      htmlFor={`import-scope-${scope.id}`}
                                      className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none"
                                    >
                                      <input
                                        id={`import-scope-${scope.id}`}
                                        type="checkbox"
                                        checked={importToMyCatalog}
                                        onChange={(e) =>
                                          setImportToMyCatalog(e.target.checked)
                                        }
                                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                      />
                                      <span>
                                        Importar também para o meu catálogo
                                      </span>
                                    </label>
                                  )}

                                <div className="flex items-center justify-end gap-2 ml-auto">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isSubmittingImport}
                                    onClick={resetInlineConfig}
                                    className="min-h-11 md:min-h-0 md:h-8 text-xs flex-1 sm:flex-none"
                                  >
                                    Cancelar
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isSubmittingImport}
                                    onClick={() =>
                                      handleConfirmInlineScope(scope, origin)
                                    }
                                    className="min-h-11 md:min-h-0 md:h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex-1 sm:flex-none"
                                  >
                                    {isSubmittingImport
                                      ? "Salvando..."
                                      : origin.status === "new_in_company" &&
                                          importToMyCatalog
                                        ? "Importar e Adicionar"
                                        : "Adicionar à Medição"}
                                  </Button>
                                </div>
                              </div>
                            </div>

                            {priceError && (
                              <p className="text-xs font-medium text-rose-600">
                                {priceError}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  }
                )}
              </div>
            )
          ) : (
            <div className="space-y-3">
              {hasScope && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p>
                    Itens adicionados por esta aba{" "}
                    <strong>não estão previstos no escopo do projeto</strong> e
                    entrarão como <strong>Fora de Escopo</strong>, exigindo
                    justificativa e evidência fotográfica.
                  </p>
                </div>
              )}

              {filteredExtraServices.length === 0 ? (
                <EmptyFilterState
                  hasSearch={search.trim() !== "" || natureFilter !== "all"}
                  emptyTitle={
                    extraServices.length === 0
                      ? hasScope
                        ? "Todos os itens do catálogo já estão no escopo"
                        : "Nenhum serviço disponível no catálogo"
                      : "Nenhum serviço encontrado para a busca"
                  }
                  emptySubtitle={
                    extraServices.length === 0
                      ? "Use o botão abaixo para registrar manualmente um serviço não previsto."
                      : "Tente limpar a busca ou alterar o filtro de natureza."
                  }
                  onClearFilters={() => {
                    setSearch("")
                    setNatureFilter("all")
                  }}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredExtraServices.map((svc) => {
                    const typeBadge =
                      CATALOG_ITEM_TYPE_BADGES[svc.itemType || "labor"]
                    const unitLabel = normalizeMeasurementUnit(svc.unit)
                    const isAdded = alreadyAddedServiceIds?.has(svc.id)

                    return (
                      <Button
                        key={svc.id}
                        type="button"
                        variant="unstyled"
                        size="auto"
                        onClick={() => onSelectExtraService(svc, hasScope)}
                        className={`group flex flex-col justify-between rounded-xl border bg-white p-3.5 text-left shadow-2xs transition-all hover:shadow-md ${
                          hasScope
                            ? "border-amber-200/90 hover:border-amber-400 hover:bg-amber-50/25"
                            : "border-slate-200/90 hover:border-blue-400 hover:bg-blue-50/20"
                        }`}
                      >
                        <div className="space-y-2 w-full">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1 min-w-0">
                              <Badge
                                variant="outline"
                                className={`text-[10px] font-semibold ${typeBadge.className}`}
                              >
                                {typeBadge.label}
                              </Badge>
                              <Badge
                                variant="outline"
                                className="text-[10px] font-medium bg-slate-50 text-slate-600 border-slate-200"
                              >
                                {svc.category}
                              </Badge>
                            </div>
                            <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                              {unitLabel}
                            </span>
                          </div>

                          <h4 className="font-bold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2">
                            {svc.name}
                          </h4>

                          {svc.description && (
                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                              {svc.description}
                            </p>
                          )}
                        </div>

                        <div className="w-full pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-slate-800">
                            {svc.basePrice !== null && svc.basePrice !== undefined
                              ? formatCurrency(svc.basePrice)
                              : "Valor a definir"}
                          </span>
                          <span className="text-[11px] font-semibold text-amber-700 group-hover:translate-x-0.5 transition-transform">
                            {isAdded ? "Adicionar novamente →" : "Selecionar →"}
                          </span>
                        </div>
                      </Button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rodapé Fixo com Ação Manual / Fora de Escopo */}
        <div className="px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-6 md:pb-3 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
          <p className="text-[11px] text-slate-500 hidden sm:block">
            {hasScope
              ? "Precisa lançar algo fora do catálogo e fora do contrato?"
              : "Não encontrou o item que executou no catálogo?"}
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onAddManualExtra(hasScope)}
              className={
                hasScope
                  ? "min-h-11 md:min-h-0 md:h-8 w-full sm:w-auto text-xs font-semibold border-amber-300 text-amber-800 bg-amber-50/70 hover:bg-amber-100"
                  : "min-h-11 md:min-h-0 md:h-8 w-full sm:w-auto text-xs font-semibold"
              }
            >
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              {hasScope
                ? "Serviço não previsto (Fora de escopo)"
                : "Digitar serviço manualmente"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="min-h-11 md:min-h-0 md:h-8 w-full sm:w-auto text-xs"
            >
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface EmptyFilterStateProps {
  hasSearch: boolean
  emptyTitle: string
  emptySubtitle: string
  onClearFilters: () => void
}

const EmptyFilterState: React.FC<EmptyFilterStateProps> = ({
  hasSearch,
  emptyTitle,
  emptySubtitle,
  onClearFilters,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-12 px-6 text-center space-y-3">
    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
      <Layers className="h-6 w-6" />
    </div>
    <div className="space-y-1">
      <p className="text-sm font-bold text-slate-800">{emptyTitle}</p>
      <p className="text-xs text-slate-500 max-w-sm mx-auto">{emptySubtitle}</p>
    </div>
    {hasSearch && (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onClearFilters}
        className="text-xs h-8"
      >
        Limpar filtros
      </Button>
    )}
  </div>
)
