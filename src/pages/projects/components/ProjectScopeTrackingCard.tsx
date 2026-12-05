import React, { useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import {
  CatalogServicePickerModal,
  type CatalogPickerItem,
} from "@/components/shared/CatalogServicePickerModal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { apiQueryKeys } from "@/hooks/api/queryKeys"
import { useCatalogItems, useMeasurementUnits } from "@/hooks/api/useCatalog"
import { useAuthStore } from "@/stores/authStore"
import type { ProjectScopeItemInput } from "@/types/api"
import type { CatalogItemType } from "@/types/catalog"
import type { ProjectScopeItemView } from "@/utils/projectMappers"

interface ProjectScopeTrackingCardProps {
  scopeItems: ProjectScopeItemView[]
  canManageScope?: boolean
  isMutating?: boolean
  onAddScopeItem?: (payload: ProjectScopeItemInput) => Promise<boolean>
  onDeleteScopeItem?: (scopeItemId: string) => Promise<boolean>
}

export const ProjectScopeTrackingCard: React.FC<
  ProjectScopeTrackingCardProps
> = ({
  scopeItems,
  canManageScope = false,
  isMutating = false,
  onAddScopeItem,
  onDeleteScopeItem,
}) => {
  const queryClient = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isPickerOpen, setIsPickerOpen] = useState(false)

  const [catalogItemId, setCatalogItemId] = useState<string | null>(null)
  const [itemType, setItemType] = useState<CatalogItemType>("labor")
  const [itemName, setItemName] = useState("")
  const [environment, setEnvironment] = useState("")
  const [unitId, setUnitId] = useState("")
  const [unitCode, setUnitCode] = useState("m2")
  const [contractedQuantity, setContractedQuantity] = useState("1")
  const [unitSalePrice, setUnitSalePrice] = useState("0")
  const [saveToCatalog, setSaveToCatalog] = useState(false)

  const { data: catalogPage } = useCatalogItems(
    { page: 1, pageSize: 100, isActive: true },
    canManageScope
  )
  const { data: units = [] } = useMeasurementUnits(canManageScope)

  const catalogItems = useMemo(
    () => catalogPage?.items ?? [],
    [catalogPage?.items]
  )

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

  const openAddModal = () => {
    const defaultUnit = units.find((u) => u.code === "m2") || units[0]
    setCatalogItemId(null)
    setItemType("labor")
    setItemName("")
    setEnvironment("")
    setUnitId(defaultUnit?.id || "")
    setUnitCode(defaultUnit?.code || "m2")
    setContractedQuantity("1")
    setUnitSalePrice("0")
    setSaveToCatalog(false)
    setIsAddModalOpen(true)
  }

  const handleSelectPickerItem = (picked: CatalogPickerItem) => {
    const cat = catalogItems.find((c) => c.id === picked.id)
    if (!cat) return
    setCatalogItemId(cat.id)
    setItemType(cat.itemType)
    setItemName(cat.name)
    setUnitId(cat.unit.id)
    setUnitCode(cat.unit.code)
    setUnitSalePrice(String(cat.defaultUnitPrice ?? 0))
    setSaveToCatalog(false)
    setIsPickerOpen(false)
  }

  const handleSubmitNewScope = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!onAddScopeItem || !itemName.trim()) return

    const qty = Math.max(0.01, parseFloat(contractedQuantity) || 0)
    const salePrice = Math.max(0, parseFloat(unitSalePrice) || 0)
    const fallbackUnit = units[0]
    const shouldPromote = !catalogItemId && saveToCatalog

    const ok = await onAddScopeItem({
      catalogItemId,
      itemType,
      itemName: itemName.trim(),
      environment: environment.trim() || null,
      unitId: unitId || fallbackUnit?.id || null,
      unitCode: unitCode || fallbackUnit?.code || "m2",
      contractedQuantity: qty,
      unitSalePrice: salePrice,
      unitCostPrice: 0,
      sortOrder: scopeItems.length + 1,
      saveToCatalog: shouldPromote,
    })
    if (ok) {
      if (shouldPromote && activeTenantId) {
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.catalog.all(activeTenantId),
        })
      }
      setIsAddModalOpen(false)
    }
  }

  return (
    <Card className="border-slate-200/90 bg-white shadow-2xs">
      <CardHeader className="p-5 pb-3 border-b border-slate-100 flex flex-row items-center justify-between gap-2">
        <div className="space-y-1">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="h-4 w-4 text-amber-600" />
            <span>Acompanhamento de Escopo Previsto (Físico)</span>
          </CardTitle>
          <p className="text-xs text-slate-500">
            Progresso das quantidades executadas vs contratadas nesta obra.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[11px] font-semibold">
            {scopeItems.length} {scopeItems.length === 1 ? "item" : "itens"}
          </Badge>
          {canManageScope && onAddScopeItem && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openAddModal}
              className="h-7 gap-1 text-xs font-semibold border-amber-300 bg-amber-50/70 text-amber-900 hover:bg-amber-100/70"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Adicionar</span>
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-5">
        {scopeItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Nenhum escopo previsto definido para este projeto.
            </p>
            {canManageScope && onAddScopeItem && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openAddModal}
                className="h-8 gap-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Primeiro Item ao Escopo
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scopeItems.map((item) => {
              const rawPercentage = item.progressPercentage
              const percentage = Math.min(100, Math.max(0, rawPercentage))
              const exceededBy = Math.max(
                0,
                item.measuredQuantity - item.contractedQuantity
              )
              const isFull =
                !item.isExceeded &&
                item.measuredQuantity >= item.contractedQuantity &&
                item.contractedQuantity > 0

              const progressColor = item.isExceeded
                ? "bg-rose-500"
                : isFull
                  ? "bg-emerald-500"
                  : rawPercentage >= 75
                    ? "bg-amber-500"
                    : "bg-blue-500"

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-2.5 group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs font-bold text-slate-900 leading-snug">
                        {item.serviceName}
                      </p>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.environment && (
                          <Badge
                            variant="outline"
                            className="text-[10px] bg-slate-100 text-slate-600 border-slate-200"
                          >
                            {item.environment}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.isExceeded ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                          <AlertTriangle className="h-3 w-3" />
                          +{exceededBy.toFixed(2)} {item.unit}
                        </span>
                      ) : isFull ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          100% Concluído
                        </span>
                      ) : (
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {rawPercentage.toFixed(0)}%
                        </span>
                      )}

                      {canManageScope &&
                        onDeleteScopeItem &&
                        item.measuredQuantity === 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isMutating}
                            onClick={() => onDeleteScopeItem(item.id)}
                            className="h-6 w-6 text-slate-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-opacity"
                            aria-label="Remover item do escopo"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                    </div>
                  </div>

                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${progressColor} transition-all duration-300 rounded-full`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <span>
                      Executado:{" "}
                      <strong className="text-slate-800">
                        {item.measuredQuantity.toFixed(2)} {item.unit}
                      </strong>
                    </span>
                    <span>
                      Previsto:{" "}
                      <strong className="text-slate-800">
                        {item.contractedQuantity.toFixed(2)} {item.unit}
                      </strong>
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>

      {/* Modal: Adicionar Item ao Escopo */}
      <Dialog
        open={isAddModalOpen}
        onOpenChange={(open) => !open && setIsAddModalOpen(false)}
      >
        <DialogContent
          onClose={() => setIsAddModalOpen(false)}
          className="max-w-md bg-white"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Adicionar Item ao Escopo Previsto
            </DialogTitle>
            <DialogDescription>
              Vincule um serviço ou material do catálogo ou cadastre um item
              previsto manualmente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitNewScope} className="space-y-3.5 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsPickerOpen(true)}
              className="w-full gap-1.5 text-xs border-amber-300 bg-amber-50/70 text-amber-900 hover:bg-amber-100/70"
            >
              <Search className="h-3.5 w-3.5" />
              Buscar no Catálogo da Empresa
            </Button>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Descrição do Item <span className="text-rose-500">*</span>
              </label>
              <Input
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Ex: Assentamento de porcelanato"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">
                  Natureza
                </label>
                <Select
                  value={itemType}
                  onChange={(e) =>
                    setItemType(e.target.value as CatalogItemType)
                  }
                >
                  <option value="labor">Mão de Obra</option>
                  <option value="material">Material</option>
                  <option value="subcontract">Terceiro</option>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">
                  Unidade
                </label>
                <Select
                  value={unitId}
                  onChange={(e) => {
                    const sel = units.find((u) => u.id === e.target.value)
                    if (sel) {
                      setUnitId(sel.id)
                      setUnitCode(sel.code)
                    }
                  }}
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.symbol || u.code}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">
                  Quantidade Prevista <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  value={contractedQuantity}
                  onChange={(e) => setContractedQuantity(e.target.value)}
                  className="font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">
                  Valor Unit. (R$)
                </label>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={unitSalePrice}
                  onChange={(e) => setUnitSalePrice(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Ambiente / Local
              </label>
              <Input
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                placeholder="Ex: Cozinha / Torre A"
              />
            </div>

            {!catalogItemId && (
              <label className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-600 cursor-pointer select-none hover:text-slate-900">
                <input
                  type="checkbox"
                  checked={saveToCatalog}
                  onChange={(e) => setSaveToCatalog(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span>
                  Salvar este serviço no catálogo da empresa para futuras obras
                </span>
              </label>
            )}

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={isMutating}
                onClick={() => setIsAddModalOpen(false)}
                className="text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isMutating}
                className="text-xs"
              >
                {isMutating ? "Salvando..." : "Adicionar ao Escopo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <CatalogServicePickerModal
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        title="Selecionar Item do Catálogo"
        description="Escolha um serviço, material ou equipe auxiliar para incluir no escopo previsto."
        items={pickerItems}
        onSelect={handleSelectPickerItem}
      />
    </Card>
  )
}
