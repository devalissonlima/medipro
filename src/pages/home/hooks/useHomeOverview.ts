import { useMemo, useState } from "react"
import { useMeasurementsList } from "@/hooks/api/useMeasurements"
import { useActivityEvents } from "@/hooks/api/useTenancy"
import { useAuthStore } from "@/stores/authStore"
import type {
  ActivityEvent,
  ActivityTab,
  DailyPulseSummary,
} from "@/types/activity"
import {
  formatFullDate,
  getGreetingByHour,
  isWithinLast24Hours,
} from "@/utils/dateUtils"

export function useHomeOverview() {
  const user = useAuthStore((state) => state.user)
  const [activeTab, setActiveTab] = useState<ActivityTab>("all")

  const canViewActivityEvents =
    user?.role === "MASTER" ||
    user?.role === "MANAGER" ||
    user?.role === "SOLO"

  const { data: measurementsData, isLoading: isLoadingMeasurements } =
    useMeasurementsList({ page: 1, pageSize: 100 })

  const { data: activityData, isLoading: isLoadingEvents } =
    useActivityEvents({ page: 1, pageSize: 50 }, canViewActivityEvents)

  const measurements = useMemo(
    () => measurementsData?.items ?? [],
    [measurementsData?.items]
  )

  const firstName = useMemo(() => {
    if (!user?.name) return "Profissional"
    return user.name.trim().split(" ")[0]
  }, [user?.name])

  const greeting = useMemo(() => {
    return `${getGreetingByHour()}, ${firstName}!`
  }, [firstName])

  const formattedDate = useMemo(() => formatFullDate(), [])

  const totalPendingCount = useMemo(() => {
    return measurements.filter(
      (m) => m.status === "submitted" || m.status === "pending"
    ).length
  }, [measurements])

  const mappedEvents = useMemo<ActivityEvent[]>(() => {
    const items = activityData?.items ?? []
    return items
      .filter((e) => isWithinLast24Hours(e.occurredAt))
      .map((e) => ({
        id: e.id,
        eventType: e.eventType,
        actorName: e.actorName,
        targetTitle: e.targetTitle,
        amount: e.amount,
        reason: e.reason,
        targetRoute: e.targetRoute,
        timestamp: e.occurredAt,
        isRead: e.isRead,
      }))
  }, [activityData?.items])

  const dailyPulse = useMemo<DailyPulseSummary>(() => {
    let createdCount24h = 0
    let createdAmountSum = 0
    let approvedCount24h = 0
    let approvedAmountSum = 0

    for (const m of measurements) {
      const value =
        m.grandTotal !== null ? m.grandTotal : m.payoutGrandTotal || 0

      if (isWithinLast24Hours(m.createdAt)) {
        createdCount24h += 1
        createdAmountSum += value
      }

      if (
        m.status === "approved" &&
        isWithinLast24Hours(m.approvedAt || m.updatedAt)
      ) {
        approvedCount24h += 1
        approvedAmountSum += value
      }
    }

    const attentionCount = measurements.filter(
      (m) =>
        m.status === "revision_requested" ||
        m.status === "rework" ||
        m.status === "rejected"
    ).length

    const hasAmountVisibility = Boolean(user)

    return {
      createdCount24h,
      createdAmount24h: hasAmountVisibility
        ? Math.round(createdAmountSum * 100) / 100
        : null,
      approvedCount24h,
      approvedAmount24h: hasAmountVisibility
        ? Math.round(approvedAmountSum * 100) / 100
        : null,
      attentionCount,
      amountLabel: "acumulados",
    }
  }, [measurements, user])

  const contextualSubtitle = useMemo(() => {
    if (isLoadingMeasurements) {
      return "Sincronizando medições e indicadores operacionais..."
    }
    if (totalPendingCount === 0 && dailyPulse.attentionCount === 0) {
      return "Tudo em dia! Nenhuma pendência urgente aguardando sua revisão."
    }
    if (totalPendingCount > 0) {
      return `Você tem ${totalPendingCount} ${
        totalPendingCount === 1 ? "medição pendente" : "medições pendentes"
      } para conferência e liquidação.`
    }
    return `Você tem ${dailyPulse.attentionCount} apontamentos que exigem sua atenção.`
  }, [isLoadingMeasurements, totalPendingCount, dailyPulse.attentionCount])

  const isMeasurementEvent = (eventType: string) =>
    eventType.startsWith("measurement_")
  const isTeamEvent = (eventType: string) => eventType.startsWith("team_")

  const filteredEvents = useMemo(() => {
    return mappedEvents.filter((event) => {
      if (activeTab === "all") return true
      if (activeTab === "measurements") return isMeasurementEvent(event.eventType)
      if (activeTab === "team") return isTeamEvent(event.eventType)
      return true
    })
  }, [mappedEvents, activeTab])

  const tabCounts = useMemo(
    () => ({
      all: mappedEvents.length,
      measurements: mappedEvents.filter((e) =>
        isMeasurementEvent(e.eventType)
      ).length,
      team: mappedEvents.filter((e) => isTeamEvent(e.eventType)).length,
    }),
    [mappedEvents]
  )

  return {
    user,
    greeting,
    formattedDate,
    contextualSubtitle,
    totalPendingCount,
    dailyPulse,
    events: filteredEvents,
    activeTab,
    tabCounts,
    setActiveTab,
    canViewActivityEvents,
    isLoadingMeasurements,
    isLoadingEvents,
  }
}
