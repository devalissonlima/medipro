import {
  CheckCircle2,
  HardHat,
  Mail,
  MoreHorizontal,
  Pencil,
  Power,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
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

  const isSupervisor = member.accountType === "PROJECT_SUPERVISOR"
  const isInviteSent = member.status === "invite_sent"

  return (
    <TableRow className="hover:bg-slate-50/70 transition-colors border-b border-slate-100">
      <TableCell className="py-3.5">
        <div className="flex items-center gap-3">
          <Avatar
            size="md"
            className="border border-slate-200 bg-slate-100 font-bold text-slate-700"
          >
            <AvatarImage src={member.avatarUrl} alt={member.name} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <span className="font-bold text-slate-900 text-sm block truncate">
              {member.name}
            </span>
            <span className="text-xs text-slate-500 flex items-center gap-1 truncate">
              <Mail className="h-3 w-3 text-slate-400 shrink-0" />
              <span className="truncate">{member.email}</span>
            </span>
            {member.specialty && (
              <span className="text-[11px] text-slate-400 block truncate">
                {member.specialty}
              </span>
            )}
          </div>
        </div>
      </TableCell>

      <TableCell className="py-3.5">
        <Badge
          variant="outline"
          className={`text-xs font-semibold gap-1.5 px-2.5 py-0.5 ${accountConfig.badgeClass}`}
        >
          {isSupervisor ? (
            <ShieldCheck className="h-3.5 w-3.5" />
          ) : (
            <HardHat className="h-3.5 w-3.5" />
          )}
          <span>{accountConfig.label}</span>
        </Badge>
      </TableCell>

      <TableCell className="py-3.5 text-center">
        <Badge
          variant="outline"
          className={`text-xs font-semibold gap-1 px-2.5 py-0.5 rounded-full ${statusConfig.badgeClass}`}
        >
          {isInviteSent ? (
            <Mail className="h-3 w-3" />
          ) : (
            <CheckCircle2 className="h-3 w-3" />
          )}
          <span>{statusConfig.label}</span>
        </Badge>
      </TableCell>

      <TableCell className="py-3.5 text-xs text-slate-500 whitespace-nowrap">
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
              className="h-8 text-xs text-amber-800 border-amber-200 bg-amber-50/70 hover:bg-amber-100 gap-1 px-2.5"
              title="Reenviar link de convite por e-mail"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{isResendingInvite ? "Enviando..." : "Reenviar convite"}</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPendingStatus || isResendingInvite}
            onClick={() => onEdit(member)}
            className="h-8 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 gap-1 px-2.5"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Editar</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPendingStatus}
                className="h-8 px-2 text-xs text-slate-700"
                title="Alterar status de acesso"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {member.status !== "active" && (
                <DropdownMenuItem
                  onClick={() => onChangeStatus(member, "active")}
                  className="text-emerald-700"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Ativar Acesso</span>
                </DropdownMenuItem>
              )}
              {member.status !== "inactive" && (
                <DropdownMenuItem
                  onClick={() => onChangeStatus(member, "inactive")}
                  className="text-amber-700"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>Inativar (Libera Vaga)</span>
                </DropdownMenuItem>
              )}
              {member.status !== "revoked" && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onChangeStatus(member, "revoked")}
                    className="text-rose-600"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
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
