import { useEffect, useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import {
  useCreateTenantMember,
  useUpdateTenantMember,
} from "@/hooks/api/useTenancy"
import { getApiErrorMessage } from "@/lib/fetchApi"
import type { TeamAccountType, TeamMember, TeamRole } from "@/types/team"
import { isValidPhoneDigits, maskPhone, onlyDigits } from "@/utils/masks"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface UseMemberFormParams {
  open: boolean
  editingMember: TeamMember | null
  onClose: () => void
}

export function useMemberForm({
  open,
  editingMember,
  onClose,
}: UseMemberFormParams) {
  const { toast } = useToast()
  const createMutation = useCreateTenantMember()
  const updateMutation = useUpdateTenantMember()

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [accountType, setAccountType] = useState<TeamRole>("MEMBER")
  const [phone, setPhone] = useState("")
  const [specialty, setSpecialty] = useState("")
  const [baseRate, setBaseRate] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return

    if (editingMember) {
      setName(editingMember.name)
      setEmail(editingMember.email)
      setAccountType(editingMember.accountType)
      setPhone(maskPhone(editingMember.phone || ""))
      setSpecialty(editingMember.specialty || "")
      setBaseRate(
        editingMember.baseRate !== null && editingMember.baseRate !== undefined
          ? String(editingMember.baseRate)
          : ""
      )
    } else {
      setName("")
      setEmail("")
      setAccountType("MEMBER")
      setPhone("")
      setSpecialty("")
      setBaseRate("")
    }
    setErrors({})
  }, [open, editingMember])

  const handlePhoneChange = (value: string) => {
    setPhone(maskPhone(value))
    if (errors.phone) {
      setErrors((prev) => ({ ...prev, phone: "" }))
    }
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (name.trim().length < 2) {
      newErrors.name = "Informe o nome completo do usuário."
    }

    if (!email.trim()) {
      newErrors.email = "O e-mail corporativo ou de acesso é obrigatório."
    } else if (!EMAIL_REGEX.test(email.trim())) {
      newErrors.email = "Informe um e-mail válido (ex: usuario@empresa.com.br)."
    }

    if (phone.trim() && !isValidPhoneDigits(phone)) {
      newErrors.phone = "Informe DDD + telefone válido (10 ou 11 dígitos)."
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const parsedRate = baseRate.trim()
      ? parseFloat(baseRate.replace(",", "."))
      : null

    try {
      if (editingMember) {
        await updateMutation.mutateAsync({
          membershipId: editingMember.id,
          data: {
            role: accountType,
            displayName: name.trim(),
            email: email.trim().toLowerCase(),
            phone: onlyDigits(phone) || null,
            specialty: specialty.trim() || null,
            baseRate:
              parsedRate !== null && !Number.isNaN(parsedRate)
                ? parsedRate
                : null,
          },
        })
        toast({
          title: "Membro atualizado",
          description: `${name.trim()} foi atualizado com sucesso.`,
        })
      } else {
        const inviteRole =
          accountType === "PROJECT_SUPERVISOR" || accountType === "MANAGER"
            ? accountType
            : ("MEMBER" as TeamAccountType)

        await createMutation.mutateAsync({
          role: inviteRole,
          status: "invite_sent",
          displayName: name.trim(),
          email: email.trim().toLowerCase(),
          phone: onlyDigits(phone) || null,
          specialty: specialty.trim() || null,
          baseRate:
            parsedRate !== null && !Number.isNaN(parsedRate)
              ? parsedRate
              : null,
        })
        toast({
          title: "Membro cadastrado",
          description: `${name.trim()} foi adicionado com status Convite Enviado.`,
        })
      }

      onClose()
    } catch (error) {
      const msg = getApiErrorMessage(error, "Erro ao salvar membro.")
      setErrors((prev) => ({ ...prev, form: msg }))
      toast({
        variant: "destructive",
        title: "Erro ao salvar membro",
        description: msg,
      })
    }
  }

  return {
    isEditing: Boolean(editingMember),
    isSubmitting: createMutation.isPending || updateMutation.isPending,
    name,
    setName,
    email,
    setEmail,
    accountType,
    setAccountType,
    phone,
    setPhone: handlePhoneChange,
    specialty,
    setSpecialty,
    baseRate,
    setBaseRate,
    errors,
    setErrors,
    handleSubmit,
  }
}
