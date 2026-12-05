import { useState } from "react"
import { ChevronDown, ChevronUp, MapPin, Minus, Plus, Trash2, Wrench } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { useMeasurementUnits } from "@/hooks/api/useCatalog"
import { cn } from "@/lib/utils"
import type { MeasurementUnitResponse } from "@/types/api"
import type { MeasurementServiceItem } from "@/types/measurement"
import type { ProjectScopeItemView } from "@/utils/projectMappers"
import {
  CATALOG_ITEM_TYPE_BADGES,
  normalizeMeasurementUnit,
  type CatalogItemType,
} from "@/types/service"
import { formatCurrency } from "@/utils/calculations"
import { ElasticGuardAlert } from "./ElasticGuardAlert"

interface ServiceItemRowProps {
  index: number
  item: MeasurementServiceItem
  units?: MeasurementUnitResponse[]
  scopeItem?: ProjectScopeItemView
  otherExecutedInProject?: number
  isPersonalRole?: boolean
  onUpdate: (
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
  ) => void
  onUpdateAuditField?: <K extends keyof MeasurementServiceItem>(
    itemId: string,
    field: K,
    value: MeasurementServiceItem[K]
  ) => void
  onRemove: (itemId: string) => void
  isReadOnly?: boolean
}

export function ServiceItemRow({
  index,
  item,
  units: propUnits,
  scopeItem,
  otherExecutedInProject = 0,
  isPersonalRole = false,
  onUpdate,
  onUpdateAuditField,
  onRemove,
  isReadOnly = false,
}: ServiceItemRowProps) {
  const { data: queryUnits = [] } = useMeasurementUnits(!propUnits)
  const units = propUnits ?? queryUnits
  const [isExpandedMobile, setIsExpandedMobile] = useState(
    !item.serviceName.trim() || item.quantity === 0
  )

  const itemType: CatalogItemType = item.itemType || "labor"
  const badgeInfo = CATALOG_ITEM_TYPE_BADGES[itemType]
  const normalizedUnit = normalizeMeasurementUnit(item.unit)
  const isLockedToScope = Boolean(scopeItem)
  const isAdHocScope = Boolean(scopeItem && !scopeItem.catalogItemId)

  const matchedUnit = units.find(
    (u) =>
      (item.unitId && u.id === item.unitId) ||
      u.code === item.unit ||
      u.symbol === item.unit ||
      normalizeMeasurementUnit(u.code) === normalizedUnit
  )

  const adjustQuantity = (delta: number) => {
    if (isReadOnly) return
    const current = Number(item.quantity) || 0
    const next = Math.max(0.01, Math.round((current + delta) * 100) / 100)
    onUpdate(item.id, "quantity", next)
  }

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4 relative group hover:border-slate-300 transition-colors">
      <div className="flex items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground tabular-nums">
              {index + 1}
            </span>
            <h4 className="font-bold text-slate-900 text-sm truncate max-w-full sm:max-w-md">
              {item.serviceName.trim() || "Novo Item Manual"}
            </h4>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pl-8 sm:pl-0">
            <Badge
              variant="outline"
              className={`text-[10px] font-semibold shrink-0 ${badgeInfo.className}`}
            >
              {badgeInfo.label}
            </Badge>
            <Badge
              variant="outline"
              className="text-[10px] bg-slate-50 text-slate-600 border-slate-200 uppercase font-semibold shrink-0"
            >
              {normalizedUnit}
            </Badge>
            {scopeItem && (
              <Badge
                variant="outline"
                className={
                  isAdHocScope
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px] font-semibold"
                    : "bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-semibold"
                }
              >
                {isAdHocScope ? "Item do Projeto" : "Escopo (Catálogo)"}
              </Badge>
            )}
            {!isExpandedMobile && (
              <span className="md:hidden text-xs font-mono font-bold text-slate-800 tabular-nums ml-auto">
                {item.quantity || 0} {normalizedUnit} · {formatCurrency(item.subtotal)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isReadOnly && (
            <div className="hidden md:block">
              <Select
                value={itemType}
                disabled={isLockedToScope}
                onChange={(e) =>
                  onUpdate(item.id, "itemType", e.target.value as CatalogItemType)
                }
                className="h-8 text-[11px] font-semibold bg-white w-44"
              >
                <option value="labor">Mão de Obra</option>
                <option value="material">Material / Insumo</option>
                <option value="subcontract">Ajudante / Terceiro</option>
              </Select>
            </div>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsExpandedMobile((v) => !v)}
            className="md:hidden h-11 w-11 text-slate-500 hover:text-slate-800"
            aria-label={isExpandedMobile ? "Recolher item" : "Expandir item"}
          >
            {isExpandedMobile ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>

          {!isReadOnly && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onRemove(item.id)}
              className="h-11 w-11 md:h-8 md:w-8 p-0 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
              title="Remover item"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className={cn(isExpandedMobile ? "space-y-4" : "hidden md:block space-y-4")}>
        {!isReadOnly && !isLockedToScope && (
          <div className="md:hidden space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Natureza do Item
            </label>
            <Select
              value={itemType}
              onChange={(e) =>
                onUpdate(item.id, "itemType", e.target.value as CatalogItemType)
              }
              className="bg-white"
            >
              <option value="labor">Mão de Obra</option>
              <option value="material">Material / Insumo</option>
              <option value="subcontract">Ajudante / Terceiro</option>
            </Select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 sm:gap-4">
          <div className="sm:col-span-7 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>
                Qual é o Serviço, Material ou Diária?{" "}
                <span className="text-rose-500">*</span>
              </span>
            </label>
            <Input
              placeholder={
                itemType === "material"
                  ? "Ex: Argamassa AC3 Branca, Selante PU..."
                  : itemType === "subcontract"
                    ? "Ex: Diária de Ajudante, Frete / Içamento..."
                    : "Ex: Assentamento de Mármore, Corte 45°..."
              }
              value={item.serviceName}
              disabled={isReadOnly || isLockedToScope}
              onChange={(e) => onUpdate(item.id, "serviceName", e.target.value)}
              className="md:h-10 md:text-xs bg-white"
            />
          </div>

          <div className="sm:col-span-5 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>Ambiente / Material Aplicado (Detalhe)</span>
            </label>
            <Input
              placeholder="Ex: Cozinha Ilha - Mármore Branco Paraná..."
              value={item.materialName || ""}
              disabled={isReadOnly}
              onChange={(e) => onUpdate(item.id, "materialName", e.target.value)}
              className="md:h-10 md:text-xs bg-white"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4">
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 sm:gap-4 items-end">
            <div className="col-span-1 sm:col-span-3 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Unidade
              </label>
              <Select
                value={matchedUnit?.id || normalizedUnit}
                disabled={isReadOnly || isLockedToScope}
                onChange={(e) => {
                  const selected = units.find((u) => u.id === e.target.value)
                  if (selected) {
                    onUpdate(item.id, "unitId", selected.id)
                    onUpdate(item.id, "unit", selected.symbol || selected.code)
                  } else {
                    onUpdate(item.id, "unit", e.target.value)
                  }
                }}
                className="md:h-10 md:text-xs bg-white"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.symbol || u.code} ({u.name})
                  </option>
                ))}
                {!matchedUnit && (
                  <option value={normalizedUnit}>{normalizedUnit}</option>
                )}
              </Select>
            </div>

            <div className="col-span-1 sm:col-span-3 space-y-1.5 sm:order-3">
              <label className="text-xs font-semibold text-slate-700 block truncate">
                {isPersonalRole && isAdHocScope
                  ? `Meu Unit. (${normalizedUnit})`
                  : `Valor / ${normalizedUnit}`}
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
                  placeholder="0,00"
                  disabled={isReadOnly}
                  value={item.unitPrice === 0 ? "" : item.unitPrice}
                  onChange={(e) => onUpdate(item.id, "unitPrice", e.target.value)}
                  className={`md:h-10 md:text-xs font-mono font-semibold text-slate-900 pl-9 ${
                    isPersonalRole && isAdHocScope && item.unitPrice === 0
                      ? "border-indigo-300 bg-indigo-50/40"
                      : "bg-white"
                  }`}
                />
              </div>
            </div>

            <div className="col-span-2 sm:col-span-3 space-y-1.5 sm:order-2">
              <label className="text-xs font-semibold text-slate-700 block">
                Quantidade Executada
              </label>
              <div className="flex items-center gap-1.5">
                {!isReadOnly && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => adjustQuantity(-1)}
                    className="md:hidden h-11 w-11 shrink-0 bg-white"
                    aria-label="Diminuir quantidade em 1"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                )}
                <div className="relative flex-1 min-w-0">
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    placeholder="0,00"
                    disabled={isReadOnly}
                    value={item.quantity === 0 ? "" : item.quantity}
                    onChange={(e) => onUpdate(item.id, "quantity", e.target.value)}
                    className="md:h-10 md:text-xs font-mono font-semibold text-slate-900 pr-14 bg-white"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                    {normalizedUnit}
                  </span>
                </div>
                {!isReadOnly && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => adjustQuantity(1)}
                    className="md:hidden h-11 w-11 shrink-0 bg-white"
                    aria-label="Aumentar quantidade em 1"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="col-span-2 sm:col-span-3 space-y-1.5 sm:order-4">
              <label className="text-xs font-bold text-slate-600 block text-left">
                Valor Total do Item
              </label>
              <div className="flex min-h-11 h-11 md:min-h-0 md:h-10 items-center justify-between rounded-lg bg-white border border-slate-200 px-3 font-mono font-black text-sm text-slate-900 shadow-2xs tabular-nums">
                <span className="text-xs font-bold text-slate-400">=</span>
                <span>{formatCurrency(item.subtotal)}</span>
              </div>
            </div>
          </div>
        </div>

        {scopeItem && (
          <ElasticGuardAlert
            item={item}
            scopeItem={scopeItem}
            otherExecutedInProject={otherExecutedInProject}
            onUpdateAuditField={(field, val) =>
              onUpdateAuditField?.(item.id, field, val)
            }
            isReadOnly={isReadOnly}
          />
        )}
      </div>
    </div>
  )
}
