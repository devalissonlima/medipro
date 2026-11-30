import { useEffect, useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import {
  useCreateCatalogItem,
  useMeasurementUnits,
  useUpdateCatalogItem,
} from "@/hooks/api/useCatalog"
import { getApiErrorMessage } from "@/lib/fetchApi"
import type { CatalogItemType, ServiceItem } from "@/types/service"

interface UseServiceFormParams {
  open: boolean
  editingService: ServiceItem | null
  onClose: () => void
}

export function useServiceForm({
  open,
  editingService,
  onClose,
}: UseServiceFormParams) {
  const { toast } = useToast()
  const { data: units = [] } = useMeasurementUnits()
  const createMutation = useCreateCatalogItem()
  const updateMutation = useUpdateCatalogItem()

  const [itemType, setItemType] = useState<CatalogItemType>("labor")
  const [name, setName] = useState("")
  const [category, setCategory] = useState<string>("Assentamento")
  const [unitId, setUnitId] = useState<string>("")
  const [basePrice, setBasePrice] = useState<string>("")
  const [complexityTags, setComplexityTags] = useState<string[]>([])
  const [description, setDescription] = useState("")
  const [tagInput, setTagInput] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return

    if (editingService) {
      setItemType(editingService.itemType || "labor")
      setName(editingService.name)
      setCategory(editingService.category || "Assentamento")
      setUnitId(editingService.unitId || units[0]?.id || "")
      setBasePrice(
        editingService.basePrice !== null
          ? editingService.basePrice.toFixed(2)
          : ""
      )
      setComplexityTags(editingService.complexityTags || [])
      setDescription(editingService.description || "")
    } else {
      setItemType("labor")
      setName("")
      setCategory("Assentamento")
      setUnitId(units.find((u) => u.code === "m2")?.id || units[0]?.id || "")
      setBasePrice("")
      setComplexityTags([])
      setDescription("")
    }
    setTagInput("")
    setErrors({})
  }, [editingService, open, units])

  const handleItemTypeChange = (nextType: CatalogItemType) => {
    setItemType(nextType)
    if (!editingService && units.length > 0) {
      if (nextType === "material") {
        setCategory("Materiais")
        setUnitId(units.find((u) => u.code === "un")?.id || units[0].id)
      } else if (nextType === "subcontract") {
        setCategory("Equipe Auxiliar")
        setUnitId(units.find((u) => u.code === "diaria")?.id || units[0].id)
      } else {
        setCategory("Assentamento")
        setUnitId(units.find((u) => u.code === "m2")?.id || units[0].id)
      }
    }
  }

  const addTag = (tagToAdd: string) => {
    const trimmed = tagToAdd.trim()
    if (!trimmed) return
    if (!complexityTags.includes(trimmed)) {
      setComplexityTags((prev) => [...prev, trimmed])
    }
    setTagInput("")
  }

  const removeTag = (tagToRemove: string) => {
    setComplexityTags((prev) => prev.filter((t) => t !== tagToRemove))
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!name.trim()) {
      newErrors.name = "O nome do item é obrigatório."
    }
    if (!category.trim()) {
      newErrors.category = "Informe a categoria."
    }
    if (!unitId) {
      newErrors.unitId = "Selecione a unidade de cobrança."
    }

    const priceNum = parseFloat(basePrice.replace(",", "."))
    if (Number.isNaN(priceNum) || priceNum < 0) {
      newErrors.basePrice = "Informe um valor numérico válido."
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const priceNum = parseFloat(basePrice.replace(",", "."))

    const payload = {
      itemType,
      name: name.trim(),
      category: category.trim(),
      unitId,
      defaultUnitPrice: priceNum,
      complexityTags,
      description: description.trim() || null,
    }

    try {
      if (editingService) {
        await updateMutation.mutateAsync({
          id: editingService.id,
          data: payload,
        })
        toast({ title: "Item atualizado no catálogo" })
      } else {
        await createMutation.mutateAsync(payload)
        toast({ title: "Item adicionado ao catálogo" })
      }
      onClose()
    } catch (error) {
      const msg = getApiErrorMessage(error, "Erro ao salvar item no catálogo.")
      setErrors((prev) => ({ ...prev, form: msg }))
      toast({
        variant: "destructive",
        title: "Erro ao salvar item",
        description: msg,
      })
    }
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending

  return {
    isEditing: Boolean(editingService),
    isSubmitting,
    units,
    itemType,
    setItemType: handleItemTypeChange,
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
  }
}
