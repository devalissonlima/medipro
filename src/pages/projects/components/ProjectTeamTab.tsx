import React, { useState } from "react"
import {
  Mail,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { AssignProjectMemberRequest } from "@/types/api"
import type { ProjectMemberView } from "@/utils/projectMappers"
import { AddProjectMemberModal } from "./AddProjectMemberModal"

interface ProjectTeamTabProps {
  members: ProjectMemberView[]
  maxMembers: number
  canManageTeam: boolean
  isMutating?: boolean
  onAddMember: (
    payload: AssignProjectMemberRequest
  ) => Promise<{ success: boolean; error?: string }>
  onToggleStatus: (member: ProjectMemberView) => Promise<boolean>
  onRemoveMember: (projectMemberId: string) => Promise<boolean>
}

export const ProjectTeamTab: React.FC<ProjectTeamTabProps> = ({
  members,
  maxMembers,
  canManageTeam,
  isMutating = false,
  onAddMember,
  onToggleStatus,
  onRemoveMember,
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [removingMember, setRemovingMember] =
    useState<ProjectMemberView | null>(null)

  const activeCount = members.filter((m) => m.status === "active").length
  const isAtLimit = activeCount >= maxMembers

  const handleConfirmRemove = async () => {
    if (!removingMember) return
    const ok = await onRemoveMember(removingMember.id)
    if (ok) {
      setRemovingMember(null)
    }
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="h-4 w-4 text-amber-600" />
            <span>Equipe Alocada na Obra</span>
          </h3>
          <p className="text-xs text-slate-500">
            {activeCount} de {maxMembers} vagas ativas utilizadas neste projeto.
          </p>
        </div>

        {canManageTeam && (
          <Button
            type="button"
            size="sm"
            disabled={isAtLimit || isMutating}
            onClick={() => setIsAddModalOpen(true)}
            className="h-8 gap-1.5 bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <UserPlus className="h-3.5 w-3.5 text-amber-400" />
            <span>
              {isAtLimit ? "Limite de Vagas Atingido" : "Adicionar Membro"}
            </span>
          </Button>
        )}
      </div>

      {members.length === 0 ? (
        <Card className="border-dashed border-slate-300 bg-slate-50/60">
          <CardContent className="py-12 text-center space-y-2.5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-200/70 text-slate-500">
              <Users className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Nenhum profissional alocado neste projeto ainda
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Aloque encarregados e instaladores para habilitar o lançamento de
              medições vinculadas a esta obra.
            </p>
            {canManageTeam && (
              <Button
                type="button"
                size="sm"
                onClick={() => setIsAddModalOpen(true)}
                className="text-xs mt-2 bg-slate-900 text-white hover:bg-slate-800 gap-1.5"
              >
                <UserPlus className="h-3.5 w-3.5 text-amber-400" />
                Alocar Primeiro Membro
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {members.map((member) => {
            const initials = member.userName
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()
            const isActive = member.status === "active"
            const isSupervisor = member.projectRole === "PROJECT_SUPERVISOR"

            return (
              <Card
                key={member.id}
                className={`border-slate-200/90 bg-white shadow-2xs transition-opacity ${
                  isActive ? "" : "opacity-65 bg-slate-50/70"
                }`}
              >
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-amber-400">
                      {initials}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {member.userName}
                        </p>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold ${
                            isSupervisor
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          {isSupervisor ? "Encarregado" : "Instalador"}
                        </Badge>
                        {!isActive && (
                          <Badge
                            variant="outline"
                            className="text-[10px] bg-slate-100 text-slate-600 border-slate-300"
                          >
                            Inativo
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500">
                        {member.userEmail && (
                          <span className="flex items-center gap-1 truncate">
                            <Mail className="h-3 w-3 text-slate-400" />
                            {member.userEmail}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap pt-0.5">
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          <ShieldCheck className="h-3 w-3 text-amber-600" />
                          {member.specialtyTag}
                        </span>
                      </div>
                    </div>
                  </div>

                  {canManageTeam && (
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isMutating}
                        onClick={() => onToggleStatus(member)}
                        title={
                          isActive ? "Inativar na obra" : "Reativar na obra"
                        }
                        aria-label={
                          isActive ? "Inativar na obra" : "Reativar na obra"
                        }
                        className="h-8 w-8 border-slate-200"
                      >
                        {isActive ? (
                          <UserX className="h-3.5 w-3.5 text-amber-600" />
                        ) : (
                          <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isMutating}
                        onClick={() => setRemovingMember(member)}
                        title="Remover da obra"
                        aria-label="Remover da obra"
                        className="h-8 w-8 border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <AddProjectMemberModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={onAddMember}
        existingMembershipIds={members.map((m) => m.membershipId)}
      />

      <Dialog
        open={Boolean(removingMember)}
        onOpenChange={(open) => !open && setRemovingMember(null)}
      >
        <DialogContent
          onClose={() => setRemovingMember(null)}
          className="max-w-md bg-white"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-rose-700">
              Remover Membro da Obra
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja remover{" "}
              <strong>{removingMember?.userName}</strong> da equipe deste
              projeto?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isMutating}
              onClick={() => setRemovingMember(null)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isMutating}
              onClick={handleConfirmRemove}
              className="text-xs"
            >
              {isMutating ? "Removendo..." : "Remover da Obra"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
