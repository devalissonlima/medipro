import { useMemo, useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import {
  useCurrentTenant,
  useResendMemberInvitation,
  useTenantMembers,
  useUpdateTenantMemberStatus,
} from "@/hooks/api/useTenancy"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type { ApiTeamMemberStatus, TenantMemberResponse } from "@/types/api"
import {
  TEAM_ACCOUNT_TYPE_CONFIG,
  type TeamMember,
  type TeamMemberStatus,
  type TeamRole,
} from "@/types/team"

function mapApiMember(item: TenantMemberResponse): TeamMember {
  return {
    id: item.id,
    name: item.displayName,
    email: item.email,
    accountType: item.role as TeamRole,
    status: item.status,
    avatarUrl: item.avatarUrl ?? undefined,
    phone: item.phone,
    specialty: item.specialty,
    baseRate: item.baseRate,
    signatureUrl: item.signatureUrl,
    signatureName: item.signatureName,
    hasValidSignature: item.hasValidSignature,
    invitedAt: item.invitedAt,
    activatedAt: item.joinedAt,
    createdAt: item.createdAt,
  }
}

export function useTeamMembers() {
  const { toast } = useToast()
  const user = useAuthStore((state) => state.user)

  const { data: currentTenant, isLoading: isLoadingTenant } =
    useCurrentTenant()
  const { data: membersPage, isLoading: isLoadingMembers } = useTenantMembers({
    page: 1,
    pageSize: 100,
  })
  const updateStatusMutation = useUpdateTenantMemberStatus()
  const resendInvitationMutation = useResendMemberInvitation()

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<TeamMemberStatus | "all">(
    "all"
  )
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null)
  const [isLimitDialogOpen, setIsLimitDialogOpen] = useState(false)
  const [pendingStatusMemberId, setPendingStatusMemberId] = useState<
    string | null
  >(null)
  const [resendingInviteMemberId, setResendingInviteMemberId] = useState<
    string | null
  >(null)

  const tenantMembers = useMemo<TeamMember[]>(() => {
    return (membersPage?.items ?? []).map(mapApiMember)
  }, [membersPage?.items])

  const planUsage = useMemo(() => {
    const entitlement = currentTenant?.entitlement
    const usage = currentTenant?.usage
    const maxLicenses = entitlement?.maxTeamLicenses ?? 5
    const usedLicenses =
      usage?.occupiedTeamSeatsCount ??
      tenantMembers.filter(
        (m) => m.status === "active" || m.status === "invite_sent"
      ).length
    const availableLicenses =
      usage?.availableTeamSeats ?? Math.max(0, maxLicenses - usedLicenses)
    const planName = entitlement?.planName || user?.plano || "Plano Atual"
    const percentage =
      maxLicenses > 0
        ? Math.min(100, Math.round((usedLicenses / maxLicenses) * 100))
        : 100
    const isAtLimit = usedLicenses >= maxLicenses
    const isNearLimit = !isAtLimit && percentage >= 80

    return {
      usedLicenses,
      maxLicenses,
      availableLicenses,
      planName,
      percentage,
      isAtLimit,
      isNearLimit,
    }
  }, [currentTenant, tenantMembers, user?.plano])

  const filteredMembers = useMemo(() => {
    return tenantMembers.filter((member) => {
      if (statusFilter !== "all" && member.status !== statusFilter) {
        return false
      }

      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase()
        const accountLabel =
          TEAM_ACCOUNT_TYPE_CONFIG[member.accountType]?.label.toLowerCase() ||
          ""
        const matchesName = member.name.toLowerCase().includes(query)
        const matchesEmail = member.email.toLowerCase().includes(query)
        const matchesRole = accountLabel.includes(query)
        const matchesSpecialty =
          member.specialty?.toLowerCase().includes(query) || false

        if (
          !matchesName &&
          !matchesEmail &&
          !matchesRole &&
          !matchesSpecialty
        ) {
          return false
        }
      }

      return true
    })
  }, [tenantMembers, statusFilter, searchQuery])

  const statusCounts = useMemo(
    () => ({
      all: tenantMembers.length,
      invite_sent: tenantMembers.filter((m) => m.status === "invite_sent")
        .length,
      active: tenantMembers.filter((m) => m.status === "active").length,
      inactive: tenantMembers.filter((m) => m.status === "inactive").length,
      revoked: tenantMembers.filter((m) => m.status === "revoked").length,
    }),
    [tenantMembers]
  )

  const openInviteModal = () => {
    if (planUsage.isAtLimit) {
      setIsLimitDialogOpen(true)
      return
    }
    setEditingMember(null)
    setIsInviteModalOpen(true)
  }

  const openEditModal = (member: TeamMember) => {
    setEditingMember(member)
    setIsInviteModalOpen(true)
  }

  const closeModals = () => {
    setIsInviteModalOpen(false)
    setEditingMember(null)
    setIsLimitDialogOpen(false)
  }

  const changeMemberStatus = async (
    member: TeamMember,
    nextStatus: ApiTeamMemberStatus
  ) => {
    setPendingStatusMemberId(member.id)
    try {
      await updateStatusMutation.mutateAsync({
        membershipId: member.id,
        data: { status: nextStatus },
      })
      toast({
        title: "Status do membro atualizado",
        description: `${member.name} agora está com status "${nextStatus}".`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Não foi possível alterar o status",
        description: getApiErrorMessage(error),
      })
    } finally {
      setPendingStatusMemberId(null)
    }
  }

  const resendInvitation = async (member: TeamMember) => {
    setResendingInviteMemberId(member.id)
    try {
      await resendInvitationMutation.mutateAsync(member.id)
      toast({
        title: "Convite reenviado",
        description: `Um novo link de aceite foi enviado para ${member.email}.`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao reenviar convite",
        description: getApiErrorMessage(error),
      })
    } finally {
      setResendingInviteMemberId(null)
    }
  }

  const clearFilters = () => {
    setSearchQuery("")
    setStatusFilter("all")
  }

  return {
    members: filteredMembers,
    allMembers: tenantMembers,
    planUsage,
    isSoloTenant: currentTenant?.tenantType === "solo",
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    statusCounts,
    isLoading: (isLoadingMembers || isLoadingTenant) && !membersPage,
    isInviteModalOpen,
    editingMember,
    isLimitDialogOpen,
    pendingStatusMemberId,
    resendingInviteMemberId,
    openInviteModal,
    openEditModal,
    closeModals,
    changeMemberStatus,
    resendInvitation,
    clearFilters,
  }
}
