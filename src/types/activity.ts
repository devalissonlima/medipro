export type ActivityTab = "all" | "measurements" | "team"

export interface ActivityEvent {
  id: string
  eventType: string
  actorName: string
  targetTitle: string
  amount: number | null
  reason: string | null
  targetRoute: string
  timestamp: string
  isRead: boolean
}

export interface DailyPulseSummary {
  createdCount24h: number
  createdAmount24h: number | null
  approvedCount24h: number
  approvedAmount24h: number | null
  attentionCount: number
  amountLabel: string
}
