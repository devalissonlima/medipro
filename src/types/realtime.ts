import type {
  ActivityEventResponse,
  BudgetDetailResponse,
  BudgetListItemResponse,
  CatalogItemDetailResponse,
  CatalogItemListItemResponse,
  ClientDetailResponse,
  ClientListItemResponse,
  CurrentTenantResponse,
  MeasurementDetailResponse,
  MeasurementListItemResponse,
  MemberCatalogItemResponse,
  ProjectDetailResponse,
  ProjectFolderResponse,
  ProjectListItemResponse,
  TenantMemberResponse,
} from "./api"

export type CrudOperation = "created" | "updated" | "deleted"

export type NotificationType = "info" | "success" | "warning" | "alert"

export interface DeletedEntityPayload {
  id: string
}

export interface CrudEventPayload<
  T = unknown,
  TEntity extends string = string,
> {
  entity: TEntity
  action: CrudOperation
  tenantId: string
  data: T
  timestamp: string
  eventId: string
}

export type CrudEventEnvelope<
  TEntity extends string = string,
  TData = unknown,
> = CrudEventPayload<TData, TEntity>

export interface RealtimeEntityPayloadMap {
  Project: ProjectDetailResponse
  ProjectFolder: ProjectFolderResponse
  Budget: BudgetDetailResponse
  Measurement: MeasurementDetailResponse
  Client: ClientDetailResponse
  CatalogItem: CatalogItemDetailResponse
  MemberCatalogItem: MemberCatalogItemResponse
  TenantMember: TenantMemberResponse
  Tenant: CurrentTenantResponse
  ActivityEvent: ActivityEventResponse
}

export type RealtimeEntityName = keyof RealtimeEntityPayloadMap

export type RealtimeCrudEvent = {
  [K in RealtimeEntityName]:
    | (CrudEventEnvelope<K, RealtimeEntityPayloadMap[K]> & {
        action: "created" | "updated"
      })
    | (CrudEventEnvelope<K, DeletedEntityPayload> & {
        action: "deleted"
      })
}[RealtimeEntityName]

export interface NotificationEventPayload {
  id: string
  userId: string
  tenantId: string | null
  title: string
  message: string
  type: NotificationType
  referenceId: string | null
  referenceEntity: RealtimeEntityName | string | null
  createdAt: string
}

export type RealtimeNotificationEvent = NotificationEventPayload

export type RealtimeConnectionState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting"

export function toProjectListItem(
  detail: ProjectDetailResponse
): ProjectListItemResponse {
  const scopeItems = detail.scopeItems ?? []
  return {
    id: detail.id,
    code: detail.code,
    clientId: detail.client.id,
    clientName: detail.client.name,
    clientCompanyName: detail.client.companyName,
    folderId: detail.folder?.id ?? null,
    folderName: detail.folder?.name ?? null,
    folderColor: detail.folder?.color ?? null,
    originBudgetId: detail.originBudgetId,
    createdByMembershipId: detail.createdByMembershipId ?? null,
    title: detail.title,
    address: detail.address,
    status: detail.status,
    startDate: detail.startDate,
    expectedEndDate: detail.expectedEndDate,
    actualEndDate: detail.actualEndDate,
    approvedBudgetTotal: detail.approvedBudgetTotal,
    laborCostCap: detail.laborCostCap,
    measuredFinancialTotal: detail.measuredFinancialTotal,
    physicalProgressPercentage: detail.physicalProgressPercentage,
    scopeItemsCount: scopeItems.length,
    activeMembersCount: detail.activeMembersCount,
    maxMembers: detail.maxMembers,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  }
}

export function toBudgetListItem(
  detail: BudgetDetailResponse
): BudgetListItemResponse {
  const items = detail.items ?? []
  const activePublicLinks = detail.activePublicLinks ?? []
  return {
    id: detail.id,
    code: detail.code,
    clientId: detail.client.id,
    clientName: detail.client.name,
    clientCompanyName: detail.client.companyName,
    projectId: detail.projectId,
    projectTitle: detail.projectTitle,
    createdByMembershipId: detail.createdByMembershipId ?? null,
    budgetType: detail.budgetType,
    status: detail.status,
    title: detail.title,
    validUntil: detail.validUntil,
    laborTotal: detail.laborTotal,
    materialTotal: detail.materialTotal,
    subcontractTotal: detail.subcontractTotal,
    subtotal: detail.subtotal,
    discountAmount: detail.discountAmount,
    bdiPercentage: detail.bdiPercentage,
    bdiAmount: detail.bdiAmount,
    surchargeAmount: detail.surchargeAmount,
    totalAmount: detail.totalAmount,
    estimatedCostTotal: detail.estimatedCostTotal,
    estimatedMarginAmount: detail.estimatedMarginAmount,
    estimatedMarginPercentage: detail.estimatedMarginPercentage,
    itemsCount: items.length,
    hasActivePublicLink: activePublicLinks.some((link) => link.isActive),
    sentAt: detail.sentAt,
    approvedAt: detail.approvedAt,
    rejectedAt: detail.rejectedAt,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  }
}

export function toClientListItem(
  detail: ClientDetailResponse
): ClientListItemResponse {
  const addresses = detail.addresses ?? []
  return {
    id: detail.id,
    name: detail.name,
    companyName: detail.companyName,
    clientType: detail.clientType,
    documentNumber: detail.documentNumber,
    email: detail.email,
    phone: detail.phone,
    whatsapp: detail.whatsapp,
    notes: detail.notes,
    status: detail.status,
    primaryAddress:
      addresses.find((address) => address.isPrimary) ?? addresses[0] ?? null,
    totalMeasurementsCount: detail.totalMeasurementsCount,
    totalBilledAmount: detail.totalBilledAmount,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  }
}

export function toCatalogListItem(
  detail: CatalogItemDetailResponse
): CatalogItemListItemResponse {
  return {
    id: detail.id,
    itemType: detail.itemType,
    name: detail.name,
    description: detail.description,
    category: detail.category,
    unit: detail.unit,
    defaultUnitPrice: detail.defaultUnitPrice,
    complexityTags: detail.complexityTags ?? [],
    isActive: detail.isActive,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  }
}

export function toMeasurementListItem(
  detail: MeasurementDetailResponse
): MeasurementListItemResponse {
  const items = detail.items ?? []
  const costs = detail.costs ?? []
  return {
    id: detail.id,
    code: detail.code,
    projectId: detail.projectId,
    projectCode: detail.projectCode,
    projectTitle: detail.projectTitle,
    clientId: detail.clientId,
    clientName: detail.clientName,
    createdByMembershipId: detail.createdByMembershipId,
    createdByName: detail.createdByName,
    leaderMembershipId: detail.leaderMembershipId,
    leaderName: detail.leaderName,
    title: detail.title,
    referenceDate: detail.referenceDate,
    location: detail.location,
    isTeamContext: detail.isTeamContext,
    status: detail.status,
    servicesTotal: detail.servicesTotal,
    laborTotal: detail.laborTotal,
    materialsTotal: detail.materialsTotal,
    subcontractTotal: detail.subcontractTotal,
    operationalCostsTotal: detail.operationalCostsTotal,
    grandTotal: detail.grandTotal,
    payoutServicesTotal: detail.payoutServicesTotal,
    payoutGrandTotal: detail.payoutGrandTotal,
    itemsCount: items.length,
    evidencesCount: items.reduce(
      (sum, item) => sum + (item.evidences?.length ?? 0),
      0
    ),
    costsCount: costs.length,
    hasExceededItems: items.some((item) => item.isExceeded),
    hasPendingAuditItems: items.some((item) => item.auditStatus === "pending"),
    isLockedInPayout: detail.isLockedInPayout,
    submittedAt: detail.submittedAt,
    approvedAt: detail.approvedAt,
    rejectedAt: detail.rejectedAt,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  }
}
