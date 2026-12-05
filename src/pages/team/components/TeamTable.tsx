import {
  Mail,
  MoreHorizontal,
  Pencil,
  Power,
  Send,
  ShieldAlert,
  UserCheck,
} from "lucide-react"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ApiTeamMemberStatus } from "@/types/api"
import {
  TEAM_ACCOUNT_TYPE_CONFIG,
  TEAM_MEMBER_STATUS_CONFIG,
  type TeamMember,
} from "@/types/team"
import { formatShortDatePtBr } from "@/utils/dateGrouping"
import { TeamMemberRow } from "./TeamMemberRow"

interface TeamTableProps {
  members: TeamMember[]
  pendingStatusMemberId: string | null
  resendingInviteMemberId: string | null
  onEdit: (member: TeamMember) => void
  onChangeStatus: (member: TeamMember, nextStatus: ApiTeamMemberStatus) => void
  onResendInvitation: (member: TeamMember) => void
}

export function TeamTable({
  members,
  pendingStatusMemberId,
  resendingInviteMemberId,
  onEdit,
  onChangeStatus,
  onResendInvitation,
}: TeamTableProps) {
  return (
    <>
      {/* Cards Mobile (< 768px) */}
      <div className="md:hidden space-y-2.5">
        {members.map((member) => {
          const initials = member.name
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()
          const accountConfig =
            TEAM_ACCOUNT_TYPE_CONFIG[member.accountType] ||
            TEAM_ACCOUNT_TYPE_CONFIG.MEMBER
          const statusConfig =
            TEAM_MEMBER_STATUS_CONFIG[member.status] ||
            TEAM_MEMBER_STATUS_CONFIG.invite_sent
          const isInviteSent = member.status === "invite_sent"
          const isPendingStatus = pendingStatusMemberId === member.id
          const isResendingInvite = resendingInviteMemberId === member.id

          return (
            <div
              key={member.id}
              className="rounded-xl border border-border bg-card p-3.5 shadow-card space-y-3"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Avatar
                    size="md"
                    className="border border-border bg-muted font-bold text-foreground shrink-0"
                  >
                    <AvatarImage src={member.avatarUrl} alt={member.name} />
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-foreground text-sm block truncate">
                      {member.name}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                      <Mail className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                      <span className="truncate">{member.email}</span>
                    </span>
                    {member.specialty && (
                      <span className="text-[11px] text-muted-foreground/80 block truncate">
                        {member.specialty}
                      </span>
                    )}
                  </div>
                </div>

                <StatusBadge status={member.status} label={statusConfig.label} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <StatusBadge
                  status={member.accountType}
                  label={accountConfig.label}
                  showDot={false}
                />
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {isInviteSent
                    ? `Convite: ${formatShortDatePtBr(member.invitedAt || member.createdAt)}`
                    : member.activatedAt
                      ? `Ativo desde ${formatShortDatePtBr(member.activatedAt)}`
                      : formatShortDatePtBr(member.createdAt)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-border/70">
                {isInviteSent && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPendingStatus || isResendingInvite}
                    onClick={() => onResendInvitation(member)}
                    className="min-h-11 flex-1 text-xs text-primary border-primary/35 bg-primary/10 hover:bg-primary/15 gap-1.5 px-3"
                  >
                    <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{isResendingInvite ? "Enviando..." : "Reenviar"}</span>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPendingStatus || isResendingInvite}
                  onClick={() => onEdit(member)}
                  className="min-h-11 flex-1 text-xs gap-1.5 px-3"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Editar</span>
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled={isPendingStatus}
                      className="h-11 w-11 shrink-0"
                      aria-label="Alterar status de acesso"
                    >
                      <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {member.status !== "active" && (
                      <DropdownMenuItem
                        onClick={() => onChangeStatus(member, "active")}
                        className="min-h-10 text-emerald-700 dark:text-emerald-300"
                      >
                        <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Ativar Acesso</span>
                      </DropdownMenuItem>
                    )}
                    {member.status !== "inactive" && (
                      <DropdownMenuItem
                        onClick={() => onChangeStatus(member, "inactive")}
                        className="min-h-10 text-amber-700 dark:text-amber-300"
                      >
                        <Power className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Inativar (Libera Vaga)</span>
                      </DropdownMenuItem>
                    )}
                    {member.status !== "revoked" && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => onChangeStatus(member, "revoked")}
                          className="min-h-10 text-rose-600 dark:text-rose-400"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Revogar Acesso</span>
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          )
        })}
      </div>

      {/* Tabela Desktop/Tablet (md:+) */}
      <div className="hidden md:block rounded-xl border border-border bg-card overflow-x-auto shadow-card">
        <Table className="min-w-[680px]">
          <TableHeader>
            <TableRow>
              <TableHead>Usuário</TableHead>
              <TableHead className="w-40">Tipo de Conta</TableHead>
              <TableHead className="w-44 text-center">Status do Acesso</TableHead>
              <TableHead className="w-40">Data</TableHead>
              <TableHead className="w-36 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {members.map((member) => (
              <TeamMemberRow
                key={member.id}
                member={member}
                isPendingStatus={pendingStatusMemberId === member.id}
                isResendingInvite={resendingInviteMemberId === member.id}
                onEdit={onEdit}
                onChangeStatus={onChangeStatus}
                onResendInvitation={onResendInvitation}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  )
}
