import type {
  ProjectDetailResponse,
  ProjectFolderResponse,
  ProjectListItemResponse,
  ProjectMemberResponse,
  ProjectScopeItemResponse,
} from "@/types/api"
import type { CatalogItemType } from "@/types/catalog"
import type {
  Project,
  ProjectFolder,
  ProjectMember,
  ProjectScopeItem,
} from "@/types/project"
import { normalizeMeasurementUnit } from "@/types/service"

export type ProjectFolderColor =
  | "amber"
  | "blue"
  | "emerald"
  | "purple"
  | "slate"

export interface ProjectFolderView extends ProjectFolder {
  color: ProjectFolderColor
  activeProjectsCount: number
}

export interface ProjectView extends Project {
  code: string
  clientName: string
  clientCompanyName?: string | null
  hasCommercialData: boolean
  activeMembersCount: number
  maxMembers: number
  scopeItemsCount: number
  measurementsCount: number
  expectedEndDate?: string | null
  actualEndDate?: string | null
  approvedBudgetTotal?: number | null
  measuredFinancialTotal: number | null
  physicalProgressPercentage: number
  originBudgetId?: string | null
  originBudgetCode?: string | null
  originBudgetTitle?: string | null
  folderName: string | null
  folderColor?: string | null
}

export interface ProjectScopeItemView extends ProjectScopeItem {
  itemType: CatalogItemType
  catalogItemId: string | null
  unitId: string | null
  unitCode: string
  description: string | null
  contractedQuantity: number
  measuredQuantity: number
  remainingQuantity: number
  progressPercentage: number
  isExceeded: boolean
  unitSalePrice: number | null
  unitCostPrice: number | null
  contractedTotal: number | null
  measuredValue: number | null
}

export interface ProjectMemberView extends ProjectMember {
  membershipId: string
  phone: string | null
  tenantRole: string
  assignedAt: string
}

export interface ProjectScopeDraftItem {
  id: string
  catalogItemId?: string | null
  unitId?: string | null
  unitCode?: string
  itemType: CatalogItemType
  environment?: string
  serviceName: string
  unit: string
  maxQuantity: number
  unitSalePrice: number
  unitCostPrice: number
}

const VALID_FOLDER_COLORS: ProjectFolderColor[] = [
  "amber",
  "blue",
  "emerald",
  "purple",
  "slate",
]

export function normalizeFolderColor(
  color?: string | null
): ProjectFolderColor {
  if (color && VALID_FOLDER_COLORS.includes(color as ProjectFolderColor)) {
    return color as ProjectFolderColor
  }
  return "amber"
}

export function mapProjectFolderToView(
  folder: ProjectFolderResponse,
  tenantId = ""
): ProjectFolderView {
  return {
    id: folder.id,
    tenantId,
    name: folder.name,
    color: normalizeFolderColor(folder.color),
    activeProjectsCount: folder.activeProjectsCount,
    createdAt: folder.createdAt,
  }
}

export function mapProjectListItemToView(
  item: ProjectListItemResponse,
  measurementsCount = 0,
  tenantId = ""
): ProjectView {
  return {
    id: item.id,
    code: item.code,
    tenantId,
    folderId: item.folderId,
    folderName: item.folderName,
    folderColor: item.folderColor,
    clientId: item.clientId,
    clientName: item.clientName,
    clientCompanyName: item.clientCompanyName,
    originBudgetId: item.originBudgetId,
    title: item.title,
    address: item.address ?? undefined,
    status: item.status,
    startDate: item.startDate ?? undefined,
    endDate: item.expectedEndDate ?? undefined,
    expectedEndDate: item.expectedEndDate,
    actualEndDate: item.actualEndDate,
    budgetedAmount: item.approvedBudgetTotal,
    approvedBudgetTotal: item.approvedBudgetTotal,
    laborCostCap: item.laborCostCap,
    measuredFinancialTotal: item.measuredFinancialTotal,
    physicalProgressPercentage: item.physicalProgressPercentage,
    scopeItemsCount: item.scopeItemsCount,
    activeMembersCount: item.activeMembersCount,
    maxMembers: item.maxMembers,
    measurementsCount,
    hasCommercialData: item.approvedBudgetTotal !== null,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }
}

export function mapProjectDetailToView(
  detail: ProjectDetailResponse,
  measurementsCount = 0,
  tenantId = ""
): ProjectView {
  const clientName = detail.client.companyName || detail.client.name
  return {
    id: detail.id,
    code: detail.code,
    tenantId,
    folderId: detail.folder?.id ?? null,
    folderName: detail.folder?.name ?? null,
    folderColor: detail.folder?.color ?? null,
    clientId: detail.client.id,
    clientName,
    clientCompanyName: detail.client.companyName,
    originBudgetId: detail.originBudgetId,
    originBudgetCode: detail.originBudgetCode,
    originBudgetTitle: detail.originBudgetTitle,
    title: detail.title,
    description: detail.description ?? undefined,
    address: detail.address ?? undefined,
    status: detail.status,
    startDate: detail.startDate ?? undefined,
    endDate: detail.expectedEndDate ?? undefined,
    expectedEndDate: detail.expectedEndDate,
    actualEndDate: detail.actualEndDate,
    budgetedAmount: detail.approvedBudgetTotal,
    approvedBudgetTotal: detail.approvedBudgetTotal,
    laborCostCap: detail.laborCostCap,
    measuredFinancialTotal: detail.measuredFinancialTotal,
    physicalProgressPercentage: detail.physicalProgressPercentage,
    billingCondition: detail.billingCondition ?? undefined,
    totalAreaExpected: detail.totalAreaExpected ?? undefined,
    areaUnit: detail.areaUnit ?? undefined,
    materialsInvolved: detail.materialsInvolved ?? undefined,
    accessRules: detail.accessRules ?? undefined,
    scopeItemsCount: detail.scopeItems.length,
    activeMembersCount: detail.activeMembersCount,
    maxMembers: detail.maxMembers,
    measurementsCount,
    hasCommercialData: detail.approvedBudgetTotal !== null,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  }
}

export function mapProjectScopeItemToView(
  item: ProjectScopeItemResponse,
  projectId: string
): ProjectScopeItemView {
  return {
    id: item.id,
    projectId,
    masterServiceId: item.catalogItemId || item.id,
    catalogItemId: item.catalogItemId,
    unitId: item.unitId,
    unitCode: item.unitCode,
    itemType: item.itemType,
    environment: item.environment ?? undefined,
    serviceName: item.itemName,
    description: item.description,
    unit: normalizeMeasurementUnit(item.unitCode),
    maxQuantity: item.contractedQuantity,
    executedQuantity: item.measuredQuantity,
    contractedQuantity: item.contractedQuantity,
    measuredQuantity: item.measuredQuantity,
    remainingQuantity: item.remainingQuantity,
    progressPercentage: item.progressPercentage,
    isExceeded: item.measuredQuantity > item.contractedQuantity,
    unitSalePrice: item.unitSalePrice,
    unitCostPrice: item.unitCostPrice,
    contractedTotal: item.contractedTotal,
    measuredValue: item.measuredValue,
  }
}

export function mapProjectMemberToView(
  member: ProjectMemberResponse,
  projectId: string
): ProjectMemberView {
  return {
    id: member.id,
    projectId,
    membershipId: member.membershipId,
    userId: member.membershipId,
    userName: member.displayName,
    userEmail: member.email,
    avatarUrl: member.avatarUrl ?? undefined,
    phone: member.phone,
    tenantRole: member.tenantRole,
    projectRole: member.projectRole,
    specialtyTag: member.specialtyTag,
    status: member.status,
    assignedAt: member.assignedAt,
  }
}
