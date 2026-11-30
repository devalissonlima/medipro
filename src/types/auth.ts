export type UserRole =
  | "MASTER"
  | "MANAGER"
  | "PROJECT_SUPERVISOR"
  | "MEMBER"
  | "SOLO"

export type UserPlan = "Plano Pro" | "Plano Básico" | "Plano Enterprise" | string

export interface User {
  id: string
  membershipId?: string | null
  name: string
  email: string
  role: UserRole
  tenantId: string
  tenantType?: "company" | "solo"
  companyName?: string
  avatarUrl?: string
  specialty?: string
  phone?: string
  plano?: UserPlan
  signatureUrl?: string
  signatureName?: string
  mfaEnabled?: boolean
  emailVerified?: boolean
  isMaster?: boolean
}
