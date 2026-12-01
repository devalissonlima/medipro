import type { CatalogItemType } from "./catalog"
export type { CatalogItemType } from "./catalog"
export {
  CATALOG_ITEM_TYPE_LABELS,
  CATALOG_ITEM_TYPE_SHORT_LABELS,
  CATALOG_ITEM_TYPE_BADGES,
} from "./catalog"

export type ServiceUnit = "m2" | "m_linear" | "cm" | "un" | "diaria" | "kg" | "saco"

export type ServiceCategory =
  | "Corte"
  | "Assentamento"
  | "Acabamento"
  | "Furação"
  | "Instalação"
  | "Materiais"
  | "Equipe Auxiliar"
  | "Outros"

export interface ServiceItem {
  id: string
  catalogItemId?: string | null
  source?: "company" | "personal"
  itemType: CatalogItemType
  name: string
  category: string
  unitId: string
  unitCode: string
  unitSymbol: string
  unit: string
  basePrice: number | null
  complexityTags: string[]
  description?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type ServiceViewMode = "grid" | "table"

export const SERVICE_UNIT_LABELS: Record<string, string> = {
  m2: "m²",
  m_linear: "m linear",
  cm: "cm",
  un: "unidade",
  diaria: "diária",
  kg: "kg",
  saco: "saco",
}

export function normalizeMeasurementUnit(unit?: string): string {
  if (!unit) return "m²"
  const trimmed = unit.trim()
  const lower = trimmed.toLowerCase()
  const keyMap: Record<string, string> = {
    m2: "m²",
    "m²": "m²",
    m_linear: "m linear",
    "m linear": "m linear",
    cm: "cm",
    un: "unidade",
    unidade: "unidade",
    diaria: "diária",
    "diária": "diária",
    kg: "kg",
    saco: "saco",
  }
  return keyMap[lower] || trimmed
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  "Corte",
  "Assentamento",
  "Acabamento",
  "Furação",
  "Instalação",
  "Materiais",
  "Equipe Auxiliar",
  "Outros",
]
