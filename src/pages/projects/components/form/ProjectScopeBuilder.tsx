import React, { useMemo, useState } from "react"
import { Layers, MapPin, Plus, Search, Trash2 } from "lucide-react"
import {
  CatalogServicePickerModal,
  type CatalogPickerItem,
} from "@/components/shared/CatalogServicePickerModal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useCatalogItems, useMeasurementUnits } from "@/hooks/api/useCatalog"
import { CATALOG_ITEM_TYPE_BADGES, type CatalogItemType } from "@/types/catalog"
import { formatCurrency } from "@/utils/calculations"
import type { ProjectScopeDraftItem } from "@/utils/projectMappers"

interface ProjectScopeBuilderProps {
  items: ProjectScopeDraftItem[]
  onChange: (items: ProjectScopeDraftItem[]) => void
}

export const ProjectScopeBuilder: React.FC<ProjectScopeBuilderProps> = ({
  items,
  onChange,
}) => {
  const [isPickerOpen, setIsPickerOpen] = useState(false)

  const { data: catalogPage, isLoading: isLoadingCatalog } = useCatalogItems({
    page: 1,
    pageSize: 100,
    isActive: true,
  })
  const { data: units = [] } = useMeasurementUnits()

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

  const handleSelectPickerItem = (picked: CatalogPickerItem) => {
    const cat = catalogItems.find((c) => c.id === picked.id)
    if (!cat) return

    const newItem: ProjectScopeDraftItem = {
      id: `scp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogItemId: cat.id,
      unitId: cat.unit.id,
      unitCode: cat.unit.code,
      itemType: cat.itemType,
      environment: "",
      serviceName: cat.name,
      unit: cat.unit.symbol || cat.unit.code,
      maxQuantity: 1,
      unitSalePrice: cat.defaultUnitPrice ?? 0,
      unitCostPrice: 0,
    }

    onChange([...items, newItem])
    setIsPickerOpen(false)
  }

  const handleAddManualItem = (itemType: CatalogItemType = "labor") => {
    const defaultUnit =
      itemType === "subcontract"
        ? units.find((u) => u.code === "diaria") || units[0]
        : itemType === "material"
          ? units.find((u) => u.code === "un") || units[0]
          : units.find((u) => u.code === "m2") || units[0]

    const newItem: ProjectScopeDraftItem = {
      id: `scp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogItemId: null,
      unitId: defaultUnit?.id || null,
      unitCode: defaultUnit?.code || "m2",
      itemType,
      environment: "",
      serviceName: "",
      unit: defaultUnit?.symbol || defaultUnit?.code || "m²",
      maxQuantity: 1,
      unitSalePrice: 0,
      unitCostPrice: 0,
    }

    onChange([...items, newItem])
  }

  const handleUpdateItem = (
    id: string,
    patch: Partial<ProjectScopeDraftItem>
  ) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  const handleRemoveItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id))
  }

  const scopeTotalValue = useMemo(() => {
    return items.reduce(
      (sum, item) =>
        sum + (Number(item.maxQuantity) || 0) * (Number(item.unitSalePrice) || 0),
      0
    )
  }, [items])

  return (
    <Card className="border-slate-200/90 bg-white shadow-2xs">
      <CardHeader className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layers className="h-4 w-4 text-amber-600" />
            <span>Escopo Previsto da Obra (Itens & Metragens)</span>
          </CardTitle>
          <p className="text-xs text-slate-500 mt-1">
            Cadastre os serviços, materiais e equipes que servirão como limite
            contratual nas medições de campo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsPickerOpen(true)}
            className="h-8 gap-1.5 text-xs font-semibold border-amber-300 bg-amber-50/70 text-amber-900 hover:bg-amber-100/70"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Buscar no Catálogo</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleAddManualItem("labor")}
            className="h-8 gap-1.5 text-xs font-semibold border-slate-300 bg-white hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Item Avulso</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-4">
        {isLoadingCatalog ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Nenhum item de escopo adicionado ainda
            </p>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto">
              Você pode buscar serviços/materiais do catálogo da empresa ou
              adicionar itens personalizados.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => {
              const typeBadge = CATALOG_ITEM_TYPE_BADGES[item.itemType]
              const lineTotal =
                (Number(item.maxQuantity) || 0) *
                (Number(item.unitSalePrice) || 0)

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-3.5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground tabular-nums">
                        {idx + 1}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-semibold ${typeBadge.className}`}
                      >
                        {typeBadge.label}
                      </Badge>
                      {item.catalogItemId && (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-semibold">
                          Catálogo
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-800">
                        {formatCurrency(lineTotal)}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveItem(item.id)}
                        className="h-10 w-10 sm:h-7 sm:w-7 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        aria-label="Remover item do escopo"
                      >
                        <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
                    <div className="col-span-2 sm:col-span-4 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 block">
                        Descrição do Item <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        value={item.serviceName}
                        onChange={(e) =>
                          handleUpdateItem(item.id, {
                            serviceName: e.target.value,
                          })
                        }
                        placeholder="Ex: Pintura acrílica 2 demãos"
                        className="md:h-8 md:text-xs bg-white"
                      />
                    </div>

                    <div className="col-span-1 sm:col-span-2 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 block">
                        Natureza
                      </label>
                      <Select
                        value={item.itemType}
                        onChange={(e) =>
                          handleUpdateItem(item.id, {
                            itemType: e.target.value as CatalogItemType,
                          })
                        }
                        className="md:h-8 md:text-xs bg-white"
                      >
                        <option value="labor">Mão de Obra</option>
                        <option value="material">Material</option>
                        <option value="subcontract">Terceiro</option>
                      </Select>
                    </div>

                    <div className="col-span-1 sm:col-span-2 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-slate-400" />
                        Ambiente
                      </label>
                      <Input
                        value={item.environment || ""}
                        onChange={(e) =>
                          handleUpdateItem(item.id, {
                            environment: e.target.value,
                          })
                        }
                        placeholder="Ex: Sala / Apto 101"
                        className="md:h-8 md:text-xs bg-white"
                      />
                    </div>

                    <div className="col-span-1 sm:col-span-1 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 block">
                        Unid.
                      </label>
                      <Select
                        value={item.unitId || ""}
                        onChange={(e) => {
                          const selected = units.find(
                            (u) => u.id === e.target.value
                          )
                          if (selected) {
                            handleUpdateItem(item.id, {
                              unitId: selected.id,
                              unitCode: selected.code,
                              unit: selected.symbol || selected.code,
                            })
                          }
                        }}
                        className="md:h-8 md:text-xs bg-white"
                      >
                        {units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.symbol || u.code}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="col-span-1 sm:col-span-1 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 block">
                        Qtd.
                      </label>
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0.01"
                        value={item.maxQuantity}
                        onChange={(e) =>
                          handleUpdateItem(item.id, {
                            maxQuantity: Number(e.target.value) || 0,
                          })
                        }
                        className="md:h-8 md:text-xs bg-white font-mono"
                      />
                    </div>

                    <div className="col-span-2 sm:col-span-2 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 block">
                        Valor Unit. (R$)
                      </label>
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        value={item.unitSalePrice}
                        onChange={(e) =>
                          handleUpdateItem(item.id, {
                            unitSalePrice: Number(e.target.value) || 0,
                          })
                        }
                        className="md:h-8 md:text-xs bg-white font-mono"
                      />
                    </div>
                  </div>

                  {!item.catalogItemId && (
                    <label className="inline-flex items-center gap-2 pt-0.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none hover:text-slate-900">
                      <input
                        type="checkbox"
                        checked={Boolean(item.saveToCatalog)}
                        onChange={(e) =>
                          handleUpdateItem(item.id, {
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

            <div
              data-sidebar="true"
              className="flex items-center justify-between rounded-xl border border-sidebar-border bg-sidebar px-4 py-3 text-sidebar-foreground"
            >
              <span className="text-xs font-semibold text-sidebar-foreground/75">
                Total Estimado do Escopo ({items.length}{" "}
                {items.length === 1 ? "item" : "itens"})
              </span>
              <span className="text-base font-black font-mono tabular-nums text-amber-400">
                {formatCurrency(scopeTotalValue)}
              </span>
            </div>
          </div>
        )}
      </CardContent>

      <CatalogServicePickerModal
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        title="Adicionar Item do Catálogo ao Escopo"
        description="Selecione um serviço, material ou diária para compor o escopo previsto desta obra."
        items={pickerItems}
        onSelect={handleSelectPickerItem}
      />
    </Card>
  )
}
