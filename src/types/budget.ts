import type { CatalogItemType } from "./catalog"

export type BudgetStatus =
  | "draft"
  | "sent"
  | "in_review"
  | "approved"
  | "rejected"
  | "expired"
  | "converted"
  | "cancelled"

export type BudgetType = "base" | "additive"

export interface BudgetItem {
  id: string
  masterServiceId?: string
  itemType: CatalogItemType
  environment?: string
  description: string
  unit: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface Budget {
  id: string
  code: string
  tenantId: string
  clientId: string
  projectId?: string
  budgetType: BudgetType
  title: string
  status: BudgetStatus
  validUntil: string
  paymentTerms: string
  executionDeadline: string
  termsAndConditions: string
  items: BudgetItem[]
  laborTotal: number
  materialTotal: number
  subcontractTotal: number
  totalAmount: number
  signatureUrl?: string
  signatureName?: string
  createdAt: string
  updatedAt?: string
}

export const BUDGET_STATUS_CONFIG: Record<
  BudgetStatus,
  { label: string; badgeClass: string }
> = {
  draft: {
    label: "Rascunho",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
  sent: {
    label: "Enviado",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  in_review: {
    label: "Em Revisão",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
  },
  approved: {
    label: "Aprovado",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-300",
  },
  rejected: {
    label: "Recusado",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-300",
  },
  expired: {
    label: "Expirado",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-300",
  },
  converted: {
    label: "Convertido em Obra",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  cancelled: {
    label: "Cancelado",
    badgeClass: "bg-slate-200 text-slate-600 border-slate-300",
  },
}

export const BUDGET_TYPE_CONFIG: Record<
  BudgetType,
  { label: string; badgeClass: string }
> = {
  base: {
    label: "Base",
    badgeClass: "bg-slate-900 text-white border-slate-900",
  },
  additive: {
    label: "Aditivo",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
  },
}
