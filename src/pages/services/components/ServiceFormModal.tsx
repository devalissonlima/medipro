import React from "react"
import { Plus, Tag, Wallet, X } from "lucide-react"
import { CatalogItemTypeSelector } from "@/components/shared/CatalogItemTypeSelector"
import { ResponsiveModal } from "@/components/shared/ResponsiveModal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { ServiceItem } from "@/types/service"
import { SERVICE_CATEGORIES } from "@/types/service"
import { useServiceForm } from "../hooks/useServiceForm"

const SUGGESTED_TAGS = [
  "Material Nobre",
  "Alto Risco",
  "Precisão Milimétrica",
  "Padrão",
  "Acabamento Fino",
  "Grandes Formatos",
]

interface ServiceFormModalProps {
  open: boolean
  editingService: ServiceItem | null
  mode?: "company" | "personal"
  onSaved?: () => void
  onClose: () => void
}

export function ServiceFormModal({
  open,
  editingService,
  mode = "company",
  onSaved,
  onClose,
}: ServiceFormModalProps) {
  const {
    isEditing,
    isSubmitting,
    units,
    itemType,
    setItemType,
    name,
    setName,
    category,
    setCategory,
    unitId,
    setUnitId,
    basePrice,
    setBasePrice,
    complexityTags,
    description,
    setDescription,
    tagInput,
    setTagInput,
    errors,
    addTag,
    removeTag,
    handleSubmit,
  } = useServiceForm({ open, editingService, mode, onSaved, onClose })

  const selectedUnit = units.find((u) => u.id === unitId)

  const handleKeyDownTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      addTag(tagInput)
    }
  }

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(next) => (!next ? onClose() : undefined)}
      maxWidthClassName="md:max-w-2xl"
      title={
        isEditing
          ? mode === "personal"
            ? "Editar Item do Meu Catálogo"
            : "Editar Item do Catálogo"
          : mode === "personal"
            ? "Novo Item no Meu Catálogo"
            : "Novo Item do Catálogo"
      }
      description={
        mode === "personal"
          ? isEditing
            ? "Personalize nome, unidade e o preço praticado por você neste item."
            : "Cadastre um serviço, material ou diária no seu catálogo pessoal."
          : isEditing
            ? "Atualize preço base, unidade de cobrança e especificações técnicas."
            : "Cadastre um serviço, material ou diária no catálogo unificado do workspace."
      }
      asForm
      onSubmit={handleSubmit}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-xs md:h-10 px-4"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="text-xs font-semibold shadow-sm md:h-10 px-5"
          >
            {isSubmitting
              ? "Salvando..."
              : isEditing
                ? "Salvar Alterações"
                : "Salvar no Catálogo"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {errors.form && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errors.form}
          </div>
        )}

        <CatalogItemTypeSelector
          label="1. Qual é o tipo deste item?"
          value={itemType}
          onChange={setItemType}
        />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8 space-y-1.5">
            <label
              htmlFor="service-name"
              className="text-xs font-semibold text-slate-700 block"
            >
              Nome do Serviço ou Material{" "}
              <span className="text-rose-500">*</span>
            </label>
            <Input
              id="service-name"
              placeholder={
                itemType === "material"
                  ? "Ex: Argamassa AC3 Branca 20kg"
                  : itemType === "subcontract"
                    ? "Ex: Diária de Ajudante / Auxiliar"
                    : "Ex: Assentamento de Mármore Travertino"
              }
              value={name}
              disabled={isSubmitting}
              onChange={(e) => setName(e.target.value)}
              className={
                errors.name
                  ? "border-rose-400 focus-visible:ring-rose-400"
                  : ""
              }
            />
            {errors.name && (
              <p className="text-[11px] text-rose-500 font-medium">
                {errors.name}
              </p>
            )}
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label
              htmlFor="service-category"
              className="text-xs font-semibold text-slate-700 block"
            >
              Categoria / Grupo <span className="text-rose-500">*</span>
            </label>
            <Select
              id="service-category"
              value={category}
              disabled={isSubmitting}
              onChange={(e) => setCategory(e.target.value)}
            >
              {!SERVICE_CATEGORIES.includes(category as never) && (
                <option value={category}>{category}</option>
              )}
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 md:p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-amber-600 shrink-0" />
            <span className="text-xs font-bold text-slate-800">
              2. Unidade e Preço Base
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="service-unit"
                className="text-xs font-semibold text-slate-700 block"
              >
                Unidade de Cobrança <span className="text-rose-500">*</span>
              </label>
              <Select
                id="service-unit"
                value={unitId}
                disabled={isSubmitting}
                onChange={(e) => setUnitId(e.target.value)}
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.symbol})
                  </option>
                ))}
              </Select>
              {errors.unitId && (
                <p className="text-[11px] text-rose-500 font-medium">
                  {errors.unitId}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="service-price"
                className="text-xs font-semibold text-slate-700 block"
              >
                Preço Padrão Unitário (R$){" "}
                <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  R$
                </span>
                <Input
                  id="service-price"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  placeholder="0,00"
                  value={basePrice}
                  disabled={isSubmitting}
                  onChange={(e) => setBasePrice(e.target.value)}
                  className={`pl-9 font-mono ${
                    errors.basePrice
                      ? "border-rose-400 focus-visible:ring-rose-400"
                      : ""
                  }`}
                />
              </div>
              {errors.basePrice && (
                <p className="text-[11px] text-rose-500 font-medium">
                  {errors.basePrice}
                </p>
              )}
            </div>
          </div>

          {selectedUnit && (
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Valor unitário padrão por{" "}
              <strong className="text-slate-700">
                {selectedUnit.symbol}
              </strong>
              .{" "}
              {mode === "personal"
                ? "Você pode definir o preço que desejar para as suas medições sem alterar o catálogo padrão da empresa."
                : "Ao alterar este valor, ele é atualizado automaticamente para toda a equipe no catálogo."}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-1">
          <div className="md:col-span-6 space-y-2.5">
            <label
              htmlFor="service-tags"
              className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
            >
              <Tag className="h-3.5 w-3.5 text-slate-400" />
              Etiquetas Rápidas (Opcional)
            </label>

            <div className="flex gap-2">
              <Input
                id="service-tags"
                placeholder="Ex: Andaime, Altura > 3m..."
                value={tagInput}
                disabled={isSubmitting}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleKeyDownTag}
                className="md:h-9 md:text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => addTag(tagInput)}
                className="min-h-11 md:min-h-0 md:h-9 px-3 shrink-0 text-xs"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Adicionar
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5 items-center">
              {SUGGESTED_TAGS.map((tag) => (
                <Button
                  key={tag}
                  type="button"
                  variant="unstyled"
                  size="auto"
                  onClick={() => addTag(tag)}
                  disabled={complexityTags.includes(tag) || isSubmitting}
                  className={`min-h-9 md:min-h-0 text-xs md:text-[10px] rounded-md px-3 md:px-2 py-1 md:py-0.5 border transition-colors ${
                    complexityTags.includes(tag)
                      ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                      : "bg-white text-slate-600 border-slate-300 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300"
                  }`}
                >
                  + {tag}
                </Button>
              ))}
            </div>

            {complexityTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {complexityTags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="gap-1 bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 text-[11px] py-0.5"
                  >
                    {tag}
                    <Button
                      type="button"
                      variant="unstyled"
                      size="auto"
                      onClick={() => removeTag(tag)}
                      className="text-amber-700 hover:text-rose-600 p-0.5"
                      aria-label={`Remover tag ${tag}`}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-6 space-y-2.5">
            <label
              htmlFor="service-description"
              className="text-xs font-semibold text-slate-700 block"
            >
              Observações / O que está incluso (Opcional)
            </label>
            <Textarea
              id="service-description"
              rows={4}
              placeholder="Descreva particularidades, ferramentas necessárias ou especificações..."
              value={description}
              disabled={isSubmitting}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[112px] md:text-xs leading-relaxed"
            />
          </div>
        </div>
      </div>
    </ResponsiveModal>
  )
}
