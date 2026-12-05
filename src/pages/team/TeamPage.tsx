import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Skeleton } from "@/components/ui/skeleton"
import { InviteMemberModal } from "./components/InviteMemberModal"
import { LimitReachedDialog } from "./components/LimitReachedDialog"
import { TeamEmptyState } from "./components/TeamEmptyState"
import { TeamFilters } from "./components/TeamFilters"
import { TeamTable } from "./components/TeamTable"
import { TeamUsageBanner } from "./components/TeamUsageBanner"
import { useTeamMembers } from "./hooks/useTeamMembers"

export function TeamPage() {
  const {
    members,
    allMembers,
    planUsage,
    isSoloTenant,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    statusCounts,
    isLoading,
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
  } = useTeamMembers()

  return (
    <PageContainer className="space-y-6 pb-24">
      <PageHeader
        title="Minha Equipe"
        description="Gerencie acessos, papéis e status de Supervisores e Membros conforme a capacidade de licenças do plano."
        badge={
          <StatusBadge
            status="in_progress"
            label="Gestão de Acessos & Plano"
            size="sm"
          />
        }
      />

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <TeamUsageBanner usage={planUsage} />

          <TeamFilters
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            statusCounts={statusCounts}
            isAtLimit={planUsage.isAtLimit}
            isSoloTenant={isSoloTenant}
            onSearchChange={setSearchQuery}
            onStatusChange={setStatusFilter}
            onOpenInvite={openInviteModal}
            onClearFilters={clearFilters}
          />

          {members.length === 0 ? (
            <TeamEmptyState
              onClearFilters={clearFilters}
              onOpenInvite={openInviteModal}
              isFiltered={searchQuery !== "" || statusFilter !== "all"}
            />
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                  Usuários Listados ({members.length})
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  Total no workspace: {allMembers.length}
                </span>
              </div>

              <TeamTable
                members={members}
                pendingStatusMemberId={pendingStatusMemberId}
                resendingInviteMemberId={resendingInviteMemberId}
                onEdit={openEditModal}
                onChangeStatus={changeMemberStatus}
                onResendInvitation={resendInvitation}
              />
            </div>
          )}
        </>
      )}

      <InviteMemberModal
        open={isInviteModalOpen}
        editingMember={editingMember}
        onClose={closeModals}
      />

      <LimitReachedDialog
        open={isLimitDialogOpen}
        planName={planUsage.planName}
        maxLicenses={planUsage.maxLicenses}
        onClose={closeModals}
      />
    </PageContainer>
  )
}
