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
import { TableCell, TableRow } from "@/components/ui/table"
import type { ApiTeamMemberStatus } from "@/types/api"
import {
  TEAM_ACCOUNT_TYPE_CONFIG,
  TEAM_MEMBER_STATUS_CONFIG,
  type TeamMember,
} from "@/types/team"
import { formatShortDatePtBr } from "@/utils/dateGrouping"

interface TeamMemberRowProps {
  member: TeamMember
  isPendingStatus: boolean
  isResendingInvite: boolean
  onEdit: (member: TeamMember) => void
  onChangeStatus: (member: TeamMember, nextStatus: ApiTeamMemberStatus) => void
  onResendInvitation: (member: TeamMember) => void
}

export function TeamMemberRow({
  member,
  isPendingStatus,
  isResendingInvite,
  onEdit,
  onChangeStatus,
  onResendInvitation,
}: TeamMemberRowProps) {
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

  return (
    <TableRow>
      <TableCell className="py-3.5">
        <div className="flex items-center gap-3">
          <Avatar
            size="md"
            className="border border-border bg-muted font-bold text-foreground"
          >
            <AvatarImage src={member.avatarUrl} alt={member.name} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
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
      </TableCell>

      <TableCell className="py-3.5">
        <StatusBadge
          status={member.accountType}
          label={accountConfig.label}
          showDot={false}
        />
      </TableCell>

      <TableCell className="py-3.5 text-center">
        <StatusBadge status={member.status} label={statusConfig.label} />
      </TableCell>

      <TableCell className="py-3.5 font-mono text-xs text-muted-foreground whitespace-nowrap tabular-nums">
        {isInviteSent
          ? `Convite: ${formatShortDatePtBr(member.invitedAt || member.createdAt)}`
          : member.activatedAt
            ? `Ativo desde ${formatShortDatePtBr(member.activatedAt)}`
            : formatShortDatePtBr(member.createdAt)}
      </TableCell>

      <TableCell className="py-3.5 text-right">
        <div className="flex items-center justify-end gap-1">
          {isInviteSent && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPendingStatus || isResendingInvite}
              onClick={() => onResendInvitation(member)}
              className="h-8 text-xs text-primary border-primary/35 bg-primary/10 hover:bg-primary/15 gap-1 px-2.5"
              title="Reenviar link de convite por e-mail"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{isResendingInvite ? "Enviando..." : "Reenviar convite"}</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPendingStatus || isResendingInvite}
            onClick={() => onEdit(member)}
            className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1 px-2.5"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Editar</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPendingStatus}
                className="h-8 px-2 text-xs"
                title="Alterar status de acesso"
              >
                <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {member.status !== "active" && (
                <DropdownMenuItem
                  onClick={() => onChangeStatus(member, "active")}
                  className="text-emerald-700 dark:text-emerald-300"
                >
                  <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Ativar Acesso</span>
                </DropdownMenuItem>
              )}
              {member.status !== "inactive" && (
                <DropdownMenuItem
                  onClick={() => onChangeStatus(member, "inactive")}
                  className="text-amber-700 dark:text-amber-300"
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
                    className="text-rose-600 dark:text-rose-400"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Revogar Acesso</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}
