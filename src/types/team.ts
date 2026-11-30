import type { UserPlan } from "./auth"

export type TeamAccountType = "PROJECT_SUPERVISOR" | "MEMBER"
export type TeamRole = "MANAGER" | "PROJECT_SUPERVISOR" | "MEMBER" | "SOLO"
export type TeamMemberStatus = "invite_sent" | "active" | "inactive" | "revoked"

export interface TeamMember {
  id: string
  tenantId?: string
  name: string
  email: string
  accountType: TeamRole
  status: TeamMemberStatus
  avatarUrl?: string
  phone?: string | null
  specialty?: string | null
  baseRate?: number | null
  signatureUrl?: string | null
  signatureName?: string | null
  hasValidSignature?: boolean
  invitedAt?: string | null
  activatedAt?: string | null
  createdAt: string
}

export interface TeamMemberCreateInput {
  name: string
  email: string
  accountType: TeamAccountType
}

export interface TeamPlanUsage {
  usedLicenses: number
  maxLicenses: number
  planName: UserPlan
}

export const TEAM_ACCOUNT_TYPE_OPTIONS: TeamAccountType[] = [
  "PROJECT_SUPERVISOR",
  "MEMBER",
]

export const TEAM_ACCOUNT_TYPE_CONFIG: Record<
  TeamRole,
  { label: string; shortDescription: string; badgeClass: string }
> = {
  MANAGER: {
    label: "Gestor",
    shortDescription:
      "Acesso administrativo completo ao workspace, configurações e aprovações.",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
  },
  PROJECT_SUPERVISOR: {
    label: "Supervisor",
    shortDescription:
      "Gerencia obras alocadas, cria rascunhos de orçamento e fiscaliza medições da equipe.",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  MEMBER: {
    label: "Membro",
    shortDescription:
      "Acessa os projetos vinculados e realiza apontamentos de medições em campo.",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  SOLO: {
    label: "Autônomo",
    shortDescription: "Conta individual autônoma.",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
}

export const TEAM_MEMBER_STATUS_CONFIG: Record<
  TeamMemberStatus,
  { label: string; badgeClass: string }
> = {
  invite_sent: {
    label: "Convite Enviado",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
  },
  active: {
    label: "Ativo",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-300",
  },
  inactive: {
    label: "Inativo",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
  revoked: {
    label: "Revogado",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-300",
  },
}
