import React, { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { AlertCircle, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useTenantMembers } from "@/hooks/api/useTenancy"
import type { AssignProjectMemberRequest } from "@/types/api"

interface AddProjectMemberModalProps {
  isOpen: boolean
  onClose: () => void
  onAdd: (
    payload: AssignProjectMemberRequest
  ) => Promise<{ success: boolean; error?: string }>
  existingMembershipIds: string[]
}

export const AddProjectMemberModal: React.FC<AddProjectMemberModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  existingMembershipIds,
}) => {
  const { data: membersPage, isLoading } = useTenantMembers(
    { page: 1, pageSize: 100 },
    isOpen
  )

  const [selectedMembershipId, setSelectedMembershipId] = useState("")
  const [projectRole, setProjectRole] = useState<"MEMBER" | "PROJECT_SUPERVISOR">(
    "MEMBER"
  )
  const [specialtyTag, setSpecialtyTag] = useState("")
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const availableMembers = useMemo(() => {
    const items = membersPage?.items ?? []
    return items.filter(
      (m) =>
        (m.status === "active" || m.status === "invite_sent") &&
        (m.role === "MEMBER" || m.role === "PROJECT_SUPERVISOR") &&
        !existingMembershipIds.includes(m.id)
    )
  }, [membersPage?.items, existingMembershipIds])

  const resetForm = () => {
    setSelectedMembershipId("")
    setProjectRole("MEMBER")
    setSpecialtyTag("")
    setError("")
    setIsSubmitting(false)
  }

  const handleSelectMember = (membershipId: string) => {
    setSelectedMembershipId(membershipId)
    const found = availableMembers.find((m) => m.id === membershipId)
    if (found) {
      setProjectRole(
        found.role === "PROJECT_SUPERVISOR" ? "PROJECT_SUPERVISOR" : "MEMBER"
      )
      if (!specialtyTag.trim() && found.specialty) {
        setSpecialtyTag(found.specialty)
      }
    }
    setError("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!selectedMembershipId) {
      setError("Selecione um colaborador da equipe.")
      return
    }
    if (!specialtyTag.trim()) {
      setError(
        "Informe a tag de cargo/especialidade na obra (ex: Marceneiro, Pintor)."
      )
      return
    }

    setIsSubmitting(true)
    const res = await onAdd({
      membershipId: selectedMembershipId,
      projectRole,
      specialtyTag: specialtyTag.trim(),
    })
    setIsSubmitting(false)

    if (!res.success) {
      setError(res.error || "Não foi possível adicionar o colaborador.")
      return
    }

    resetForm()
    onClose()
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          resetForm()
          onClose()
        }
      }}
    >
      <DialogContent className="sm:max-w-md bg-white">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle>Adicionar Membro na Obra</DialogTitle>
              <DialogDescription>
                Aloque um colaborador da empresa para este projeto.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isLoading ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Colaborador da Empresa{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <Select
                  value={selectedMembershipId}
                  onChange={(e) => handleSelectMember(e.target.value)}
                  className="bg-white"
                >
                  <option value="">
                    {availableMembers.length === 0
                      ? "Nenhum colaborador disponível para alocar"
                      : "Selecione um membro da equipe..."}
                  </option>
                  {availableMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.displayName} (
                      {member.role === "PROJECT_SUPERVISOR"
                        ? "Encarregado"
                        : "Instalador"}
                      )
                    </option>
                  ))}
                </Select>
                <p className="text-[11px] text-slate-500">
                  Não encontrou quem procura?{" "}
                  <Link
                    to="/equipe"
                    className="font-semibold text-amber-700 hover:underline"
                    onClick={onClose}
                  >
                    Cadastre em Minha Equipe
                  </Link>
                  .
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Papel na Obra
                  </label>
                  <Select
                    value={projectRole}
                    onChange={(e) =>
                      setProjectRole(
                        e.target.value as "MEMBER" | "PROJECT_SUPERVISOR"
                      )
                    }
                  >
                    <option value="MEMBER">Membro / Instalador</option>
                    <option value="PROJECT_SUPERVISOR">
                      Encarregado / Supervisor
                    </option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Especialidade <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={specialtyTag}
                    onChange={(e) => setSpecialtyTag(e.target.value)}
                    placeholder="Ex: Azulejista, Pintor"
                    required
                  />
                </div>
              </div>
            </>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoading || availableMembers.length === 0}
              className="bg-slate-900 text-white hover:bg-slate-800 text-xs"
            >
              {isSubmitting ? "Alocando..." : "Alocar na Obra"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
