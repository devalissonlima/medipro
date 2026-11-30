import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ApiTeamMemberStatus } from "@/types/api"
import type { TeamMember } from "@/types/team"
import { TeamMemberRow } from "./TeamMemberRow"

interface TeamTableProps {
  members: TeamMember[]
  pendingStatusMemberId: string | null
  onEdit: (member: TeamMember) => void
  onChangeStatus: (member: TeamMember, nextStatus: ApiTeamMemberStatus) => void
}

export function TeamTable({
  members,
  pendingStatusMemberId,
  onEdit,
  onChangeStatus,
}: TeamTableProps) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white overflow-x-auto shadow-2xs">
      <Table className="min-w-[680px]">
        <TableHeader className="bg-slate-50/80">
          <TableRow className="border-b border-slate-200">
            <TableHead className="font-semibold text-slate-700 text-xs">
              Usuário
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs w-40">
              Tipo de Conta
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs w-44 text-center">
              Status do Acesso
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs w-40">
              Data
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs w-36 text-right">
              Ações
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {members.map((member) => (
            <TeamMemberRow
              key={member.id}
              member={member}
              isPendingStatus={pendingStatusMemberId === member.id}
              onEdit={onEdit}
              onChangeStatus={onChangeStatus}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
