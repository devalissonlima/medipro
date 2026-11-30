import { useEffect, useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import {
  useAddClientAddress,
  useCreateClient,
  useUpdateClient,
  useUpdateClientAddress,
} from "@/hooks/api/useClients"
import { getApiErrorMessage } from "@/lib/fetchApi"
import type { Client, ClientType } from "@/types/client"

interface UseClientFormParams {
  open: boolean
  editingClient: Client | null
  onClose: () => void
}

function normalizePhoneDigits(raw: string): string {
  return raw.replace(/\D/g, "")
}

export function useClientForm({
  open,
  editingClient,
  onClose,
}: UseClientFormParams) {
  const { toast } = useToast()
  const createClientMutation = useCreateClient()
  const updateClientMutation = useUpdateClient()
  const addAddressMutation = useAddClientAddress()
  const updateAddressMutation = useUpdateClientAddress()

  const [name, setName] = useState("")
  const [companyName, setCompanyName] = useState("")
  const [type, setType] = useState<ClientType>("residential")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [document, setDocument] = useState("")
  const [street, setStreet] = useState("")
  const [number, setNumber] = useState("")
  const [neighborhood, setNeighborhood] = useState("")
  const [city, setCity] = useState("São Paulo")
  const [state, setState] = useState("SP")
  const [notes, setNotes] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return

    if (editingClient) {
      setName(editingClient.name)
      setCompanyName(editingClient.companyName || "")
      setType(editingClient.type || "residential")
      setPhone(editingClient.phone || editingClient.whatsapp || "")
      setEmail(editingClient.email || "")
      setDocument(editingClient.document || "")
      setStreet(editingClient.address?.street || "")
      setNumber(editingClient.address?.number || "")
      setNeighborhood(editingClient.address?.neighborhood || "")
      setCity(editingClient.address?.city || "São Paulo")
      setState(editingClient.address?.state || "SP")
      setNotes(editingClient.notes || "")
    } else {
      setName("")
      setCompanyName("")
      setType("residential")
      setPhone("")
      setEmail("")
      setDocument("")
      setStreet("")
      setNumber("")
      setNeighborhood("")
      setCity("São Paulo")
      setState("SP")
      setNotes("")
    }
    setErrors({})
  }, [open, editingClient])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!name.trim()) {
      newErrors.name = "O nome ou contato principal é obrigatório."
    }

    const phoneDigits = normalizePhoneDigits(phone)
    if (!phone.trim()) {
      newErrors.phone = "O telefone / WhatsApp é obrigatório."
    } else if (phoneDigits.length < 10) {
      newErrors.phone = "Informe DDD + número de telefone válido."
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Formato de e-mail inválido."
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const cleanPhone = normalizePhoneDigits(phone) || phone.trim()
    const cleanDoc = document.trim() ? document.replace(/\D/g, "") : null
    const cleanCity = city.trim()
    const hasAddressInput = Boolean(
      cleanCity || street.trim() || number.trim() || neighborhood.trim()
    )

    try {
      if (editingClient) {
        await updateClientMutation.mutateAsync({
          id: editingClient.id,
          data: {
            name: name.trim(),
            companyName: companyName.trim() || null,
            clientType: type,
            documentNumber: cleanDoc,
            email: email.trim().toLowerCase() || null,
            phone: cleanPhone,
            whatsapp: cleanPhone,
            notes: notes.trim() || null,
          },
        })

        if (hasAddressInput && cleanCity) {
          const addressPayload = {
            label: "Endereço principal",
            street: street.trim() || null,
            number: number.trim() || null,
            neighborhood: neighborhood.trim() || null,
            city: cleanCity,
            state: state.trim().toUpperCase() || null,
            isPrimary: true,
          }

          if (editingClient.address?.id) {
            await updateAddressMutation.mutateAsync({
              clientId: editingClient.id,
              addressId: editingClient.address.id,
              data: addressPayload,
            })
          } else {
            await addAddressMutation.mutateAsync({
              clientId: editingClient.id,
              data: addressPayload,
            })
          }
        }

        toast({
          title: "Cliente atualizado",
          description: `${name.trim()} foi salvo com sucesso.`,
        })
      } else {
        await createClientMutation.mutateAsync({
          name: name.trim(),
          companyName: companyName.trim() || null,
          clientType: type,
          documentNumber: cleanDoc,
          email: email.trim().toLowerCase() || null,
          phone: cleanPhone,
          whatsapp: cleanPhone,
          notes: notes.trim() || null,
          initialAddress:
            hasAddressInput && cleanCity
              ? {
                  label: "Principal",
                  street: street.trim() || null,
                  number: number.trim() || null,
                  neighborhood: neighborhood.trim() || null,
                  city: cleanCity,
                  state: state.trim().toUpperCase() || null,
                  isPrimary: true,
                }
              : null,
        })

        toast({
          title: "Cliente cadastrado",
          description: `${name.trim()} foi adicionado à sua carteira.`,
        })
      }

      onClose()
    } catch (error) {
      const msg = getApiErrorMessage(error, "Não foi possível salvar o cliente.")
      setErrors((prev) => ({ ...prev, form: msg }))
      toast({
        variant: "destructive",
        title: "Erro ao salvar cliente",
        description: msg,
      })
    }
  }

  const isSubmitting =
    createClientMutation.isPending ||
    updateClientMutation.isPending ||
    addAddressMutation.isPending ||
    updateAddressMutation.isPending

  return {
    isEditing: Boolean(editingClient),
    isSubmitting,
    name,
    setName,
    companyName,
    setCompanyName,
    type,
    setType,
    phone,
    setPhone,
    email,
    setEmail,
    document,
    setDocument,
    street,
    setStreet,
    number,
    setNumber,
    neighborhood,
    setNeighborhood,
    city,
    setCity,
    state,
    setState,
    notes,
    setNotes,
    errors,
    handleSubmit,
  }
}
