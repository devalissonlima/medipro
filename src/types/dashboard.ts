import type { MeasurementStatus } from "./measurement"

export interface DashboardMetricsData {
  totalPendingAmount: number
  totalApprovedAmount: number
  pendingCount: number
  activeMembersCount: number
}

export type DashboardPeriod = "today" | "week" | "month" | "all"

export interface DashboardFilterState {
  period: DashboardPeriod
  memberId: string | "all"
  searchQuery: string
  statusFilter: MeasurementStatus | "all"
}
