import type {
  MeasurementDetailResponse,
  MeasurementListItemResponse,
} from "@/types/api"
import type { Measurement, MeasurementServiceItem, OperationalCosts } from "@/types/measurement"

export function isMeasurementPendingStatus(status: string): boolean {
  return status === "submitted" || status === "pending"
}

export function isMeasurementEditableStatus(status: string): boolean {
  return (
    status === "draft" ||
    status === "revision_requested" ||
    status === "rework"
  )
}

export function isMeasurementRevisionStatus(status: string): boolean {
  return status === "revision_requested" || status === "rework"
}

export function mapMeasurementListItemToView(
  item: MeasurementListItemResponse
): Measurement {
  const displayServices =
    item.servicesTotal !== null ? item.servicesTotal : item.payoutServicesTotal
  const displayGrandTotal =
    item.grandTotal !== null ? item.grandTotal : item.payoutGrandTotal

  return {
    id: item.id,
    code: item.code,
    title: item.title,
    date: item.referenceDate,
    location: item.location ?? undefined,
    clientId: item.clientId ?? undefined,
    clientName: item.clientName ?? undefined,
    projectId: item.projectId ?? undefined,
    projectTitle: item.projectTitle ?? undefined,
    isTeamContext: item.isTeamContext,
    leaderId: item.leaderMembershipId ?? undefined,
    leaderMembershipId: item.leaderMembershipId,
    collaboratorId: item.createdByMembershipId ?? undefined,
    createdByMembershipId: item.createdByMembershipId,
    collaboratorName:
      item.createdByName || item.leaderName || "Profissional",
    items: [],
    itemsCount: item.itemsCount,
    evidencesCount: item.evidencesCount,
    costsCount: item.costsCount,
    servicesTotal: displayServices,
    costsTotal: item.operationalCostsTotal,
    grandTotal: displayGrandTotal,
    payoutServicesTotal: item.payoutServicesTotal,
    payoutGrandTotal: item.payoutGrandTotal,
    hasExceededItems: item.hasExceededItems,
    hasPendingAuditItems: item.hasPendingAuditItems,
    isLockedInPayout: item.isLockedInPayout,
    status: item.status,
    shareableUrlToken: item.id,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }
}

export function mapMeasurementDetailToView(
  detail: MeasurementDetailResponse
): Measurement {
  const items: MeasurementServiceItem[] = detail.items.map((item) => ({
    id: item.id,
    masterServiceId: item.catalogItemId ?? undefined,
    serviceId: item.catalogItemId || item.id,
    projectScopeItemId: item.projectScopeItemId,
    unitId: item.unitId,
    itemType: item.itemType,
    serviceName: item.itemName,
    environment: item.environment ?? undefined,
    materialName: item.materialName ?? undefined,
    unit: item.unitSymbol || item.unitCode,
    quantity: item.quantity,
    unitPrice:
      item.unitPrice !== null ? item.unitPrice : item.payoutUnitPrice,
    payoutUnitPrice: item.payoutUnitPrice,
    subtotal: item.subtotal !== null ? item.subtotal : item.payoutSubtotal,
    payoutSubtotal: item.payoutSubtotal,
    plannedQuantity: item.plannedQuantity,
    previouslyMeasuredQuantity: item.previouslyMeasuredQuantity,
    remainingPlannedQuantity: item.remainingPlannedQuantity,
    elasticMaxQuantity: item.elasticMaxQuantity,
    isOutOfScope: item.isOutOfScope,
    isExceeded: item.isExceeded,
    exceededQuantity: item.exceededQuantity,
    exceededReason: item.exceededReason ?? undefined,
    justificationNotes: item.justificationNotes ?? undefined,
    evidencePhotoUrl: item.evidences[0]?.fileUrl,
    evidences: item.evidences,
    auditStatus: item.auditStatus,
  }))

  const operationalCosts: OperationalCosts = {
    transport: detail.costs
      .filter((c) => c.costType === "transport")
      .reduce((acc, c) => acc + c.amount, 0),
    lodging: detail.costs
      .filter((c) => c.costType === "lodging")
      .reduce((acc, c) => acc + c.amount, 0),
    food: detail.costs
      .filter((c) => c.costType === "food")
      .reduce((acc, c) => acc + c.amount, 0),
    extraSetup: detail.costs
      .filter((c) => c.costType === "extra_setup" || c.costType === "other")
      .reduce((acc, c) => acc + c.amount, 0),
    notes: detail.costs
      .map((c) => c.description)
      .filter(Boolean)
      .join(" | "),
    rawCosts: detail.costs,
  }

  return {
    id: detail.id,
    code: detail.code,
    title: detail.title,
    date: detail.referenceDate,
    location: detail.location ?? undefined,
    clientId: detail.clientId ?? undefined,
    clientName: detail.clientName ?? undefined,
    projectId: detail.projectId ?? undefined,
    projectTitle: detail.projectTitle ?? undefined,
    projectStatus: detail.projectStatus,
    isTeamContext: detail.isTeamContext,
    leaderId: detail.leaderMembershipId ?? undefined,
    leaderMembershipId: detail.leaderMembershipId,
    collaboratorId: detail.createdByMembershipId ?? undefined,
    createdByMembershipId: detail.createdByMembershipId,
    collaboratorName:
      detail.createdByName || detail.leaderName || "Profissional",
    items,
    itemsCount: items.length,
    evidencesCount: items.reduce(
      (acc, i) => acc + (i.evidences?.length ?? 0),
      0
    ),
    costsCount: detail.costs.length,
    operationalCosts,
    servicesTotal:
      detail.servicesTotal !== null
        ? detail.servicesTotal
        : detail.payoutServicesTotal,
    costsTotal: detail.operationalCostsTotal,
    grandTotal:
      detail.grandTotal !== null ? detail.grandTotal : detail.payoutGrandTotal,
    payoutServicesTotal: detail.payoutServicesTotal,
    payoutGrandTotal: detail.payoutGrandTotal,
    hasExceededItems: items.some((i) => i.isExceeded || i.isOutOfScope),
    hasPendingAuditItems: items.some((i) => i.auditStatus === "pending"),
    isLockedInPayout: detail.isLockedInPayout,
    elasticLockTolerancePercentage: detail.elasticLockTolerancePercentage,
    requireMeasurementEvidence: detail.requireMeasurementEvidence,
    status: detail.status,
    reworkNote: detail.reworkNote ?? undefined,
    shareableUrlToken: detail.shareableUrlToken,
    signatureUrl: detail.signatureUrl ?? undefined,
    signatureName: detail.signatureName ?? undefined,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  }
}
