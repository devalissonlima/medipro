export type ProjectStatus =
  | "active"
  | "planning"
  | "paused"
  | "completed"
  | "cancelled"

export type BillingCondition =
  | "weekly"
  | "biweekly"
  | "by_stage"
  | "on_completion"

export interface ProjectFolder {
  id: string
  tenantId: string
  name: string
  color?: string
  createdAt: string
}

export interface ProjectScopeItem {
  id: string
  projectId: string
  masterServiceId: string
  serviceName: string
  environment?: string
  unit: string
  maxQuantity: number
  executedQuantity: number
}

export interface Project {
  id: string
  code?: string
  tenantId: string
  folderId?: string | null
  clientId: string
  clientName?: string
  title: string
  description?: string
  address?: string
  startDate?: string
  endDate?: string
  status: ProjectStatus
  budgetedAmount?: number | null
  laborCostCap?: number | null
  billingCondition?: BillingCondition
  totalAreaExpected?: number
  areaUnit?: string
  materialsInvolved?: string
  accessRules?: string
  scopeItems?: ProjectScopeItem[]
  maxMembers: number
  createdAt: string
  updatedAt?: string
}

export interface ProjectMember {
  id: string
  projectId: string
  userId: string
  userName: string
  userEmail?: string
  avatarUrl?: string
  projectRole: "PROJECT_SUPERVISOR" | "MEMBER"
  specialtyTag: string
  status: "active" | "inactive"
}

export const PROJECT_STATUS_CONFIG: Record<
  ProjectStatus,
  { label: string; badgeClass: string }
> = {
  active: {
    label: "Em andamento",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  planning: {
    label: "Planejamento",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  paused: {
    label: "Pausado",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  completed: {
    label: "Concluído",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
  cancelled: {
    label: "Cancelado",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-300",
  },
}
