import type { QueryClient, QueryKey } from "@tanstack/react-query"
import { apiQueryKeys } from "@/hooks/api/queryKeys"
import type { CircularIdBuffer } from "@/lib/realtime/deduplicator"
import type {
  ActivityEventResponse,
  BudgetDetailResponse,
  BudgetListItemResponse,
  CatalogItemDetailResponse,
  CatalogItemListItemResponse,
  ClientDetailResponse,
  CurrentTenantResponse,
  MeasurementDetailResponse,
  MeasurementListItemResponse,
  MemberCatalogItemResponse,
  PagedResult,
  ProjectDetailResponse,
  ProjectFolderResponse,
  ProjectListItemResponse,
  TenantMemberResponse,
} from "@/types/api"
import type { User, UserRole } from "@/types/auth"
import {
  toBudgetListItem,
  toCatalogListItem,
  toClientListItem,
  toMeasurementListItem,
  toProjectListItem,
  type CrudOperation,
  type DeletedEntityPayload,
  type RealtimeCrudEvent,
} from "@/types/realtime"

export interface RealtimeSyncContext {
  queryClient: QueryClient
  activeTenantId: string
  user: User | null
  recentFullSnapshots: CircularIdBuffer
  syncUserPatch: (patch: Partial<User>) => void
  refreshWorkspaces: () => Promise<unknown>
}

export function isManagerRole(role?: UserRole | null): boolean {
  return role === "MASTER" || role === "MANAGER" || role === "SOLO"
}

function isSanitizedProject(data: ProjectDetailResponse): boolean {
  return (
    data.approvedBudgetTotal === null &&
    data.laborCostCap === null &&
    data.measuredFinancialTotal === null
  )
}

function isSanitizedBudget(data: BudgetDetailResponse): boolean {
  return (
    data.estimatedCostTotal === null &&
    data.estimatedMarginAmount === null &&
    data.estimatedMarginPercentage === null
  )
}

function isSanitizedMeasurement(data: MeasurementDetailResponse): boolean {
  return data.grandTotal === null && data.servicesTotal === null
}

function isSanitizedCatalogItem(data: CatalogItemDetailResponse): boolean {
  return data.defaultUnitPrice === null
}

function isSanitizedTenantMember(data: TenantMemberResponse): boolean {
  return data.baseRate === null
}

function isSanitizedTenant(data: CurrentTenantResponse): boolean {
  return data.entitlement === null && data.usage === null
}

function mergeProjectDetail(
  existing: ProjectDetailResponse | undefined,
  incoming: ProjectDetailResponse,
  isManager: boolean
): ProjectDetailResponse {
  if (!existing || !isManager || !isSanitizedProject(incoming)) {
    return incoming
  }

  const existingScopeById = new Map(
    (existing.scopeItems ?? []).map((item) => [item.id, item])
  )

  return {
    ...incoming,
    approvedBudgetTotal:
      incoming.approvedBudgetTotal ?? existing.approvedBudgetTotal,
    laborCostCap: incoming.laborCostCap ?? existing.laborCostCap,
    measuredFinancialTotal:
      incoming.measuredFinancialTotal ?? existing.measuredFinancialTotal,
    scopeItems: (incoming.scopeItems ?? []).map((item) => {
      const prev = existingScopeById.get(item.id)
      if (!prev) return item
      return {
        ...item,
        unitSalePrice: item.unitSalePrice ?? prev.unitSalePrice,
        unitCostPrice: item.unitCostPrice ?? prev.unitCostPrice,
        contractedTotal: item.contractedTotal ?? prev.contractedTotal,
        measuredValue: item.measuredValue ?? prev.measuredValue,
      }
    }),
  }
}

function mergeProjectListItem(
  existing: ProjectListItemResponse,
  incoming: ProjectListItemResponse,
  isManager: boolean
): ProjectListItemResponse {
  if (
    !isManager ||
    !(
      incoming.approvedBudgetTotal === null &&
      incoming.laborCostCap === null &&
      incoming.measuredFinancialTotal === null
    )
  ) {
    return incoming
  }

  return {
    ...incoming,
    approvedBudgetTotal:
      incoming.approvedBudgetTotal ?? existing.approvedBudgetTotal,
    laborCostCap: incoming.laborCostCap ?? existing.laborCostCap,
    measuredFinancialTotal:
      incoming.measuredFinancialTotal ?? existing.measuredFinancialTotal,
  }
}

function mergeBudgetDetail(
  existing: BudgetDetailResponse | undefined,
  incoming: BudgetDetailResponse,
  isManager: boolean
): BudgetDetailResponse {
  if (!existing || !isManager || !isSanitizedBudget(incoming)) {
    return incoming
  }

  const existingItemById = new Map(
    (existing.items ?? []).map((item) => [item.id, item])
  )

  return {
    ...incoming,
    estimatedCostTotal:
      incoming.estimatedCostTotal ?? existing.estimatedCostTotal,
    estimatedMarginAmount:
      incoming.estimatedMarginAmount ?? existing.estimatedMarginAmount,
    estimatedMarginPercentage:
      incoming.estimatedMarginPercentage ?? existing.estimatedMarginPercentage,
    internalNotes: incoming.internalNotes ?? existing.internalNotes,
    items: (incoming.items ?? []).map((item) => {
      const prev = existingItemById.get(item.id)
      if (!prev) return item
      return {
        ...item,
        unitCostPrice: item.unitCostPrice ?? prev.unitCostPrice,
        costSubtotal: item.costSubtotal ?? prev.costSubtotal,
      }
    }),
  }
}

function mergeBudgetListItem(
  existing: BudgetListItemResponse,
  incoming: BudgetListItemResponse,
  isManager: boolean
): BudgetListItemResponse {
  if (
    !isManager ||
    !(
      incoming.estimatedCostTotal === null &&
      incoming.estimatedMarginAmount === null &&
      incoming.estimatedMarginPercentage === null
    )
  ) {
    return incoming
  }

  return {
    ...incoming,
    estimatedCostTotal:
      incoming.estimatedCostTotal ?? existing.estimatedCostTotal,
    estimatedMarginAmount:
      incoming.estimatedMarginAmount ?? existing.estimatedMarginAmount,
    estimatedMarginPercentage:
      incoming.estimatedMarginPercentage ?? existing.estimatedMarginPercentage,
  }
}

function mergeMeasurementDetail(
  existing: MeasurementDetailResponse | undefined,
  incoming: MeasurementDetailResponse,
  isManager: boolean
): MeasurementDetailResponse {
  if (!existing || !isManager || !isSanitizedMeasurement(incoming)) {
    return incoming
  }

  const existingItemById = new Map(
    (existing.items ?? []).map((item) => [item.id, item])
  )

  return {
    ...incoming,
    servicesTotal: incoming.servicesTotal ?? existing.servicesTotal,
    laborTotal: incoming.laborTotal ?? existing.laborTotal,
    materialsTotal: incoming.materialsTotal ?? existing.materialsTotal,
    subcontractTotal: incoming.subcontractTotal ?? existing.subcontractTotal,
    grandTotal: incoming.grandTotal ?? existing.grandTotal,
    shareableUrlToken:
      incoming.shareableUrlToken || existing.shareableUrlToken,
    items: (incoming.items ?? []).map((item) => {
      const prev = existingItemById.get(item.id)
      if (!prev) return item
      return {
        ...item,
        unitPrice: item.unitPrice ?? prev.unitPrice,
        subtotal: item.subtotal ?? prev.subtotal,
      }
    }),
  }
}

function mergeMeasurementListItem(
  existing: MeasurementListItemResponse,
  incoming: MeasurementListItemResponse,
  isManager: boolean
): MeasurementListItemResponse {
  if (
    !isManager ||
    !(incoming.grandTotal === null && incoming.servicesTotal === null)
  ) {
    return incoming
  }

  return {
    ...incoming,
    servicesTotal: incoming.servicesTotal ?? existing.servicesTotal,
    laborTotal: incoming.laborTotal ?? existing.laborTotal,
    materialsTotal: incoming.materialsTotal ?? existing.materialsTotal,
    subcontractTotal: incoming.subcontractTotal ?? existing.subcontractTotal,
    grandTotal: incoming.grandTotal ?? existing.grandTotal,
  }
}

function mergeCatalogItemDetail(
  existing: CatalogItemDetailResponse | undefined,
  incoming: CatalogItemDetailResponse,
  isManager: boolean
): CatalogItemDetailResponse {
  if (!existing || !isManager || !isSanitizedCatalogItem(incoming)) {
    return incoming
  }

  const existingMemberPrices = existing.memberPrices ?? []
  const incomingMemberPrices = incoming.memberPrices ?? []

  return {
    ...incoming,
    defaultUnitPrice: incoming.defaultUnitPrice ?? existing.defaultUnitPrice,
    memberPrices:
      incomingMemberPrices.length > 0
        ? incomingMemberPrices
        : existingMemberPrices,
  }
}

function mergeCatalogListItem(
  existing: CatalogItemListItemResponse,
  incoming: CatalogItemListItemResponse,
  isManager: boolean
): CatalogItemListItemResponse {
  if (!isManager || incoming.defaultUnitPrice !== null) {
    return incoming
  }

  return {
    ...incoming,
    defaultUnitPrice: incoming.defaultUnitPrice ?? existing.defaultUnitPrice,
  }
}

function mergeTenantMember(
  existing: TenantMemberResponse,
  incoming: TenantMemberResponse,
  isManager: boolean
): TenantMemberResponse {
  if (!isManager || !isSanitizedTenantMember(incoming)) {
    return incoming
  }

  return {
    ...incoming,
    baseRate: incoming.baseRate ?? existing.baseRate,
  }
}

function mergeCurrentTenant(
  existing: CurrentTenantResponse | undefined,
  incoming: CurrentTenantResponse,
  isManager: boolean
): CurrentTenantResponse {
  if (!existing || !isManager || !isSanitizedTenant(incoming)) {
    return incoming
  }

  return {
    ...incoming,
    entitlement: incoming.entitlement ?? existing.entitlement,
    usage: incoming.usage ?? existing.usage,
  }
}

function getQueryParamsObject(queryKey: QueryKey): Record<string, unknown> {
  if (
    Array.isArray(queryKey) &&
    queryKey.length > 3 &&
    typeof queryKey[3] === "object" &&
    queryKey[3] !== null
  ) {
    return queryKey[3] as Record<string, unknown>
  }
  return {}
}

function hasActiveFilters(params: Record<string, unknown>): boolean {
  for (const [key, value] of Object.entries(params)) {
    if (key === "page" || key === "pageSize") continue
    if (value !== undefined && value !== null && value !== "") {
      return true
    }
  }
  return false
}

function removePagedItem<TItem extends { id: string }>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  current: PagedResult<TItem>,
  id: string
): void {
  const nextItems = current.items.filter((x) => x.id !== id)
  const nextTotalCount = Math.max(0, current.totalCount - 1)
  const pageSize = Math.max(1, current.pageSize || 1)
  const nextTotalPages = Math.max(1, Math.ceil(nextTotalCount / pageSize))

  queryClient.setQueryData<PagedResult<TItem>>(queryKey, {
    ...current,
    items: nextItems,
    totalCount: nextTotalCount,
    totalPages: nextTotalPages,
    hasNextPage: current.page < nextTotalPages,
  })

  if (nextItems.length === 0 && current.page > 1 && nextTotalCount > 0) {
    void queryClient.invalidateQueries({
      queryKey,
      exact: true,
      refetchType: "active",
    })
  }
}

function prependPagedItem<TItem extends { id: string }>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  current: PagedResult<TItem>,
  fullItem: TItem
): void {
  const pageSize = Math.max(1, current.pageSize || 100)
  const nextItems = [fullItem, ...current.items].slice(0, pageSize)
  const nextTotalCount = current.totalCount + 1
  const nextTotalPages = Math.max(1, Math.ceil(nextTotalCount / pageSize))

  queryClient.setQueryData<PagedResult<TItem>>(queryKey, {
    ...current,
    items: nextItems,
    totalCount: nextTotalCount,
    totalPages: nextTotalPages,
    hasNextPage: current.page < nextTotalPages,
  })
}

function matchesProjectScopedParams<
  TItem extends { projectId: string | null },
>(item: TItem, params: Record<string, unknown>): "match" | "mismatch" | "unknown" {
  for (const [key, value] of Object.entries(params)) {
    if (key === "page" || key === "pageSize" || key === "projectId") continue
    if (value !== undefined && value !== null && value !== "") {
      return "unknown"
    }
  }

  const projectIdFilter = params.projectId
  if (typeof projectIdFilter === "string" && projectIdFilter !== "") {
    return item.projectId === projectIdFilter ? "match" : "mismatch"
  }

  return "match"
}

function matchesCatalogParams(
  item: CatalogItemListItemResponse,
  params: Record<string, unknown>
): "match" | "mismatch" | "unknown" {
  for (const [key, value] of Object.entries(params)) {
    if (key === "page" || key === "pageSize" || key === "isActive") continue
    if (value !== undefined && value !== null && value !== "") {
      return "unknown"
    }
  }

  if (typeof params.isActive === "boolean") {
    return item.isActive === params.isActive ? "match" : "mismatch"
  }

  return "match"
}

function syncPagedListCache<TItem extends { id: string }>(options: {
  queryClient: QueryClient
  prefixKey: QueryKey
  action: CrudOperation
  item: TItem | DeletedEntityPayload
  mergeItem?: (existing: TItem, incoming: TItem) => TItem
  upsertOnUpdate?: boolean
  matchesQueryParams?: (
    item: TItem,
    params: Record<string, unknown>
  ) => "match" | "mismatch" | "unknown"
}): void {
  const {
    queryClient,
    prefixKey,
    action,
    item,
    mergeItem,
    upsertOnUpdate = false,
    matchesQueryParams,
  } = options
  const entries = queryClient.getQueriesData<PagedResult<TItem>>({
    queryKey: prefixKey,
  })

  for (const [queryKey, current] of entries) {
    if (!current || !Array.isArray(current.items)) {
      continue
    }

    const params = getQueryParamsObject(queryKey)
    const page = typeof params.page === "number" ? params.page : 1
    const filtered = hasActiveFilters(params)

    if (action === "deleted") {
      const exists = current.items.some((x) => x.id === item.id)
      if (!exists) {
        if (filtered || page > 1) {
          void queryClient.invalidateQueries({
            queryKey,
            exact: true,
            refetchType: "active",
          })
        }
        continue
      }

      removePagedItem(queryClient, queryKey, current, item.id)
      continue
    }

    const fullItem = item as TItem
    const existing = current.items.find((x) => x.id === fullItem.id)
    const matchStatus = matchesQueryParams
      ? matchesQueryParams(fullItem, params)
      : filtered
        ? "unknown"
        : "match"

    if (matchStatus === "mismatch") {
      if (existing) {
        removePagedItem(queryClient, queryKey, current, fullItem.id)
      }
      continue
    }

    if (existing) {
      const nextItem = mergeItem ? mergeItem(existing, fullItem) : fullItem
      queryClient.setQueryData<PagedResult<TItem>>(queryKey, {
        ...current,
        items: current.items.map((x) => (x.id === fullItem.id ? nextItem : x)),
      })
      if (matchStatus === "unknown") {
        void queryClient.invalidateQueries({
          queryKey,
          exact: true,
          refetchType: "active",
        })
      }
      continue
    }

    if (matchStatus === "unknown") {
      if (action === "created" || filtered || page > 1) {
        void queryClient.invalidateQueries({
          queryKey,
          exact: true,
          refetchType: "active",
        })
      }
      continue
    }

    if (action === "created" || upsertOnUpdate) {
      if (page <= 1) {
        prependPagedItem(queryClient, queryKey, current, fullItem)
      } else {
        void queryClient.invalidateQueries({
          queryKey,
          exact: true,
          refetchType: "active",
        })
      }
      continue
    }

    if (page > 1) {
      void queryClient.invalidateQueries({
        queryKey,
        exact: true,
        refetchType: "active",
      })
    }
  }
}

function recordOrSkipManagerTwin(
  context: RealtimeSyncContext,
  event: RealtimeCrudEvent,
  isManager: boolean
): boolean {
  if (!isManager || event.action === "deleted") {
    return false
  }

  let isSanitized = false
  let entityId = ""
  let updatedAt = ""

  switch (event.entity) {
    case "Project":
      isSanitized = isSanitizedProject(event.data)
      entityId = event.data.id
      updatedAt = event.data.updatedAt
      break
    case "Budget":
      isSanitized = isSanitizedBudget(event.data)
      entityId = event.data.id
      updatedAt = event.data.updatedAt
      break
    case "Measurement":
      isSanitized = isSanitizedMeasurement(event.data)
      entityId = event.data.id
      updatedAt = event.data.updatedAt
      break
    case "CatalogItem":
      isSanitized = isSanitizedCatalogItem(event.data)
      entityId = event.data.id
      updatedAt = event.data.updatedAt
      break
    case "TenantMember":
      isSanitized = isSanitizedTenantMember(event.data)
      entityId = event.data.id
      updatedAt = event.data.updatedAt
      break
    case "Tenant":
      isSanitized = isSanitizedTenant(event.data)
      entityId = event.data.id
      updatedAt = event.data.updatedAt
      break
    default:
      return false
  }

  const snapshotKey = `${event.entity}:${entityId}:${updatedAt}`
  if (isSanitized) {
    return context.recentFullSnapshots.has(snapshotKey)
  }

  context.recentFullSnapshots.add(snapshotKey)
  return false
}

function upsertArrayItem<T extends { id: string }>(
  list: T[] | undefined,
  item: T
): T[] {
  if (!list) return [item]
  const exists = list.some((x) => x.id === item.id)
  return exists ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list]
}

export function applyRealtimeCrudEvent(
  context: RealtimeSyncContext,
  event: RealtimeCrudEvent
): void {
  const { queryClient, activeTenantId, user, syncUserPatch, refreshWorkspaces } =
    context

  if (!event || event.tenantId !== activeTenantId) {
    return
  }

  const isManager = isManagerRole(user?.role)

  if (recordOrSkipManagerTwin(context, event, isManager)) {
    return
  }

  switch (event.entity) {
    case "Project": {
      const isRestrictedProjectRole =
        user?.role === "MEMBER" || user?.role === "PROJECT_SUPERVISOR"
      const detailKey = apiQueryKeys.projects.detail(
        event.tenantId,
        event.data.id
      )

      if (event.action === "deleted") {
        queryClient.removeQueries({ queryKey: detailKey })
        syncPagedListCache<ProjectListItemResponse>({
          queryClient,
          prefixKey: ["projects", event.tenantId, "list"],
          action: "deleted",
          item: event.data,
        })
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.tenancy.current(event.tenantId),
          refetchType: "active",
        })
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.projects.folders(event.tenantId),
          refetchType: "active",
        })
        break
      }

      if (isRestrictedProjectRole) {
        const hasProjectAccess = Boolean(
          user?.membershipId &&
            (event.data.createdByMembershipId === user.membershipId ||
              (event.data.members ?? []).some(
                (m) =>
                  m.membershipId === user.membershipId && m.status === "active"
              ))
        )

        if (!hasProjectAccess) {
          queryClient.removeQueries({ queryKey: detailKey })
          syncPagedListCache<ProjectListItemResponse>({
            queryClient,
            prefixKey: ["projects", event.tenantId, "list"],
            action: "deleted",
            item: { id: event.data.id },
          })
          void queryClient.invalidateQueries({
            queryKey: apiQueryKeys.projects.folders(event.tenantId),
            refetchType: "active",
          })
          break
        }
      }

      const previousDetail =
        queryClient.getQueryData<ProjectDetailResponse>(detailKey)
      const nextDetail = mergeProjectDetail(
        previousDetail,
        event.data,
        isManager
      )

      queryClient.setQueryData<ProjectDetailResponse>(detailKey, nextDetail)
      syncPagedListCache<ProjectListItemResponse>({
        queryClient,
        prefixKey: ["projects", event.tenantId, "list"],
        action: event.action,
        item: toProjectListItem(nextDetail),
        mergeItem: (existing, incoming) =>
          mergeProjectListItem(existing, incoming, isManager),
        upsertOnUpdate: true,
      })

      if (
        event.action === "created" ||
        previousDetail?.status !== nextDetail.status ||
        previousDetail?.folder?.id !== nextDetail.folder?.id
      ) {
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.tenancy.current(event.tenantId),
          refetchType: "active",
        })
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.projects.folders(event.tenantId),
          refetchType: "active",
        })
      }
      break
    }

    case "ProjectFolder": {
      const foldersKey = apiQueryKeys.projects.folders(event.tenantId)
      if (event.action === "deleted") {
        const deletedId = event.data.id
        queryClient.setQueryData<ProjectFolderResponse[]>(
          foldersKey,
          (current) =>
            current ? current.filter((folder) => folder.id !== deletedId) : current
        )
        void queryClient.invalidateQueries({
          queryKey: ["projects", event.tenantId, "list"],
          refetchType: "active",
        })
        void queryClient.invalidateQueries({
          queryKey: ["projects", event.tenantId, "detail"],
          refetchType: "active",
        })
        break
      }

      const folder = event.data
      queryClient.setQueryData<ProjectFolderResponse[]>(foldersKey, (current) =>
        upsertArrayItem(current, folder)
      )

      if (event.action === "updated") {
        queryClient.setQueriesData<PagedResult<ProjectListItemResponse>>(
          { queryKey: ["projects", event.tenantId, "list"] },
          (current) => {
            if (!current) return current
            let changed = false
            const items = current.items.map((proj) => {
              if (proj.folderId !== folder.id) return proj
              changed = true
              return {
                ...proj,
                folderName: folder.name,
                folderColor: folder.color,
              }
            })
            return changed ? { ...current, items } : current
          }
        )

        queryClient.setQueriesData<ProjectDetailResponse>(
          { queryKey: ["projects", event.tenantId, "detail"] },
          (current) => {
            if (!current || current.folder?.id !== folder.id) return current
            return {
              ...current,
              folder: {
                id: folder.id,
                name: folder.name,
                color: folder.color,
              },
            }
          }
        )
      }
      break
    }

    case "Budget": {
      if (user?.role === "MEMBER") {
        break
      }

      if (event.action === "deleted") {
        queryClient.removeQueries({
          queryKey: apiQueryKeys.budgets.detail(event.tenantId, event.data.id),
        })
        syncPagedListCache<BudgetListItemResponse>({
          queryClient,
          prefixKey: ["budgets", event.tenantId, "list"],
          action: "deleted",
          item: event.data,
        })
        break
      }

      const isForeignDraftBudget =
        event.data.status === "draft" &&
        event.data.createdByMembershipId !== (user?.membershipId ?? null)

      if (isForeignDraftBudget) {
        queryClient.removeQueries({
          queryKey: apiQueryKeys.budgets.detail(event.tenantId, event.data.id),
        })
        syncPagedListCache<BudgetListItemResponse>({
          queryClient,
          prefixKey: ["budgets", event.tenantId, "list"],
          action: "deleted",
          item: { id: event.data.id },
        })
        break
      }

      const detailKey = apiQueryKeys.budgets.detail(
        event.tenantId,
        event.data.id
      )
      const previousDetail =
        queryClient.getQueryData<BudgetDetailResponse>(detailKey)
      const nextDetail = mergeBudgetDetail(
        previousDetail,
        event.data,
        isManager
      )

      queryClient.setQueryData<BudgetDetailResponse>(detailKey, nextDetail)
      syncPagedListCache<BudgetListItemResponse>({
        queryClient,
        prefixKey: ["budgets", event.tenantId, "list"],
        action: event.action,
        item: toBudgetListItem(nextDetail),
        mergeItem: (existing, incoming) =>
          mergeBudgetListItem(existing, incoming, isManager),
        upsertOnUpdate: true,
        matchesQueryParams: matchesProjectScopedParams,
      })

      if (
        nextDetail.projectId &&
        (event.action === "created" ||
          previousDetail?.status !== nextDetail.status)
      ) {
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.projects.detail(
            event.tenantId,
            nextDetail.projectId
          ),
          refetchType: "active",
        })
      }
      break
    }

    case "Measurement": {
      if (event.action === "deleted") {
        queryClient.removeQueries({
          queryKey: apiQueryKeys.measurements.detail(
            event.tenantId,
            event.data.id
          ),
        })
        syncPagedListCache<MeasurementListItemResponse>({
          queryClient,
          prefixKey: ["measurements", event.tenantId, "list"],
          action: "deleted",
          item: event.data,
        })
        void queryClient.invalidateQueries({
          queryKey: ["projects", event.tenantId, "detail"],
          refetchType: "active",
        })
        if (user?.role !== "MEMBER") {
          void queryClient.invalidateQueries({
            queryKey: ["projects", event.tenantId, "list"],
            refetchType: "active",
          })
        }
        break
      }

      const isForeignDraftMeasurement =
        event.data.status === "draft" &&
        event.data.createdByMembershipId !== (user?.membershipId ?? null)

      if (isForeignDraftMeasurement) {
        queryClient.removeQueries({
          queryKey: apiQueryKeys.measurements.detail(
            event.tenantId,
            event.data.id
          ),
        })
        syncPagedListCache<MeasurementListItemResponse>({
          queryClient,
          prefixKey: ["measurements", event.tenantId, "list"],
          action: "deleted",
          item: { id: event.data.id },
        })
        break
      }

      if (user?.role === "MEMBER") {
        const isOwnMeasurement = Boolean(
          user.membershipId &&
            (event.data.createdByMembershipId === user.membershipId ||
              event.data.leaderMembershipId === user.membershipId)
        )

        if (!isOwnMeasurement) {
          queryClient.removeQueries({
            queryKey: apiQueryKeys.measurements.detail(
              event.tenantId,
              event.data.id
            ),
          })
          syncPagedListCache<MeasurementListItemResponse>({
            queryClient,
            prefixKey: ["measurements", event.tenantId, "list"],
            action: "deleted",
            item: { id: event.data.id },
          })
          break
        }
      }

      const detailKey = apiQueryKeys.measurements.detail(
        event.tenantId,
        event.data.id
      )
      const previousDetail =
        queryClient.getQueryData<MeasurementDetailResponse>(detailKey)
      const nextDetail = mergeMeasurementDetail(
        previousDetail,
        event.data,
        isManager
      )

      queryClient.setQueryData<MeasurementDetailResponse>(detailKey, nextDetail)
      syncPagedListCache<MeasurementListItemResponse>({
        queryClient,
        prefixKey: ["measurements", event.tenantId, "list"],
        action: event.action,
        item: toMeasurementListItem(nextDetail),
        mergeItem: (existing, incoming) =>
          mergeMeasurementListItem(existing, incoming, isManager),
        upsertOnUpdate: true,
        matchesQueryParams: matchesProjectScopedParams,
      })

      if (nextDetail.projectId) {
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.projects.detail(
            event.tenantId,
            nextDetail.projectId
          ),
          refetchType: "active",
        })
      }
      break
    }

    case "Client": {
      if (user?.role === "MEMBER") {
        break
      }

      if (event.action === "deleted") {
        queryClient.removeQueries({
          queryKey: apiQueryKeys.clients.detail(event.tenantId, event.data.id),
        })
        syncPagedListCache({
          queryClient,
          prefixKey: ["clients", event.tenantId, "list"],
          action: "deleted",
          item: event.data,
        })
        break
      }

      queryClient.setQueryData<ClientDetailResponse>(
        apiQueryKeys.clients.detail(event.tenantId, event.data.id),
        event.data
      )
      syncPagedListCache({
        queryClient,
        prefixKey: ["clients", event.tenantId, "list"],
        action: event.action,
        item: toClientListItem(event.data),
      })
      break
    }

    case "CatalogItem": {
      if (event.action === "deleted") {
        queryClient.removeQueries({
          queryKey: apiQueryKeys.catalog.detail(event.tenantId, event.data.id),
        })
        syncPagedListCache<CatalogItemListItemResponse>({
          queryClient,
          prefixKey: ["catalog", event.tenantId, "items"],
          action: "deleted",
          item: event.data,
        })
        break
      }

      const detailKey = apiQueryKeys.catalog.detail(
        event.tenantId,
        event.data.id
      )
      const previousDetail =
        queryClient.getQueryData<CatalogItemDetailResponse>(detailKey)
      const nextDetail = mergeCatalogItemDetail(
        previousDetail,
        event.data,
        isManager
      )

      queryClient.setQueryData<CatalogItemDetailResponse>(detailKey, nextDetail)
      syncPagedListCache<CatalogItemListItemResponse>({
        queryClient,
        prefixKey: ["catalog", event.tenantId, "items"],
        action: event.action,
        item: toCatalogListItem(nextDetail),
        mergeItem: (existing, incoming) =>
          mergeCatalogListItem(existing, incoming, isManager),
        upsertOnUpdate: true,
        matchesQueryParams: matchesCatalogParams,
      })
      break
    }

    case "MemberCatalogItem": {
      if (event.action === "deleted") {
        const deletedId = event.data.id
        queryClient.setQueriesData<MemberCatalogItemResponse[]>(
          { queryKey: ["catalog", event.tenantId, "members"] },
          (current) =>
            current ? current.filter((x) => x.id !== deletedId) : current
        )
        queryClient.setQueriesData<CatalogItemDetailResponse>(
          { queryKey: ["catalog", event.tenantId, "detail"] },
          (current) => {
            if (!current) return current
            const nextMemberPrices = (current.memberPrices ?? []).filter(
              (mp) => mp.id !== deletedId
            )
            if (nextMemberPrices.length === (current.memberPrices ?? []).length) {
              return current
            }
            return { ...current, memberPrices: nextMemberPrices }
          }
        )
        break
      }

      const item = event.data
      queryClient.setQueryData<MemberCatalogItemResponse[]>(
        apiQueryKeys.catalog.memberItems(event.tenantId, item.membershipId),
        (current) => (current ? upsertArrayItem(current, item) : current)
      )

      if (user?.membershipId && item.membershipId === user.membershipId) {
        queryClient.setQueryData<MemberCatalogItemResponse[]>(
          apiQueryKeys.catalog.myItems(event.tenantId),
          (current) => (current ? upsertArrayItem(current, item) : current)
        )
      }

      if (item.catalogItemId) {
        queryClient.setQueryData<CatalogItemDetailResponse>(
          apiQueryKeys.catalog.detail(event.tenantId, item.catalogItemId),
          (current) =>
            current
              ? {
                  ...current,
                  memberPrices: upsertArrayItem(current.memberPrices, item),
                }
              : current
        )
      }
      break
    }

    case "TenantMember": {
      if (event.action === "deleted") {
        syncPagedListCache<TenantMemberResponse>({
          queryClient,
          prefixKey: ["tenancy", event.tenantId, "members"],
          action: "deleted",
          item: event.data,
        })
        void queryClient.invalidateQueries({
          queryKey: apiQueryKeys.tenancy.current(event.tenantId),
          refetchType: "active",
        })
        break
      }

      const member = event.data
      syncPagedListCache<TenantMemberResponse>({
        queryClient,
        prefixKey: ["tenancy", event.tenantId, "members"],
        action: event.action,
        item: member,
        mergeItem: (existing, incoming) =>
          mergeTenantMember(existing, incoming, isManager),
      })

      void queryClient.invalidateQueries({
        queryKey: apiQueryKeys.tenancy.current(event.tenantId),
        refetchType: "active",
      })

      const isSelf =
        Boolean(user) &&
        (member.id === user?.membershipId ||
          (Boolean(member.identityUserId) && member.identityUserId === user?.id))

      if (isSelf && user) {
        if (member.status === "revoked" || member.status === "inactive") {
          void refreshWorkspaces()
        } else {
          const patch: Partial<User> = {
            name: member.displayName,
            phone: member.phone ?? undefined,
            avatarUrl: member.avatarUrl ?? undefined,
            specialty: member.specialty ?? undefined,
          }
          if (!user.isMaster && member.role !== user.role) {
            patch.role = member.role
            void refreshWorkspaces()
          }
          syncUserPatch(patch)
        }
      }
      break
    }

    case "Tenant": {
      if (event.action === "deleted") {
        break
      }

      const currentKey = apiQueryKeys.tenancy.current(event.tenantId)
      const previousTenant =
        queryClient.getQueryData<CurrentTenantResponse>(currentKey)
      const nextTenant = mergeCurrentTenant(
        previousTenant,
        event.data,
        isManager
      )

      queryClient.setQueryData<CurrentTenantResponse>(currentKey, nextTenant)

      syncUserPatch({
        tenantType: nextTenant.tenantType,
        companyName:
          nextTenant.settings?.companyName ||
          nextTenant.name ||
          user?.companyName,
        plano: nextTenant.entitlement?.planName || user?.plano,
        signatureUrl: nextTenant.settings?.signatureUrl || undefined,
        signatureName: nextTenant.settings?.signerName || undefined,
      })

      void queryClient.invalidateQueries({
        queryKey: apiQueryKeys.tenancy.workspaces,
        refetchType: "active",
      })
      void refreshWorkspaces()
      break
    }

    case "ActivityEvent": {
      if (event.action === "deleted") {
        syncPagedListCache<ActivityEventResponse>({
          queryClient,
          prefixKey: ["tenancy", event.tenantId, "activity-events"],
          action: "deleted",
          item: event.data,
        })
        break
      }

      syncPagedListCache<ActivityEventResponse>({
        queryClient,
        prefixKey: ["tenancy", event.tenantId, "activity-events"],
        action: event.action,
        item: event.data,
      })
      break
    }
  }
}
