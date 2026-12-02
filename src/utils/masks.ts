export type DocumentMaskType = "cpf" | "cnpj"

export function onlyDigits(value?: string | null): string {
  return (value || "").replace(/\D/g, "")
}

export function maskPhone(value?: string | null): string {
  const digits = onlyDigits(value).slice(0, 11)
  if (!digits) return ""
  if (digits.length <= 2) return `(${digits}`
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`
}

export function formatPhoneDisplay(value?: string | null): string {
  const digits = onlyDigits(value)
  if (!digits) return value?.trim() || ""
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
    return `+55 ${maskPhone(digits.slice(2))}`
  }
  if (digits.length >= 10 && digits.length <= 11) {
    return maskPhone(digits)
  }
  return value?.trim() || digits
}

export function maskCpf(value?: string | null): string {
  const digits = onlyDigits(value).slice(0, 11)
  if (!digits) return ""
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`
}

export function maskCnpj(value?: string | null): string {
  const digits = onlyDigits(value).slice(0, 14)
  if (!digits) return ""
  if (digits.length <= 2) return digits
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`
  if (digits.length <= 8) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`
  }
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`
}

export function detectDocumentType(
  value?: string | null,
  defaultType: DocumentMaskType = "cpf"
): DocumentMaskType {
  const digits = onlyDigits(value)
  if (!digits) return defaultType
  return digits.length > 11 ? "cnpj" : "cpf"
}

export function maskDocument(
  value?: string | null,
  type?: DocumentMaskType
): string {
  const digits = onlyDigits(value)
  if (!digits) return ""
  const resolvedType = type ?? (digits.length > 11 ? "cnpj" : "cpf")
  return resolvedType === "cnpj" ? maskCnpj(digits) : maskCpf(digits)
}

export function formatDocumentDisplay(value?: string | null): string {
  const digits = onlyDigits(value)
  if (!digits) return value?.trim() || ""
  if (digits.length === 11) return maskCpf(digits)
  if (digits.length === 14) return maskCnpj(digits)
  return value?.trim() || digits
}

export function maskCep(value?: string | null): string {
  const digits = onlyDigits(value).slice(0, 8)
  if (!digits) return ""
  if (digits.length <= 5) return digits
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`
}

export function isValidPhoneDigits(value?: string | null): boolean {
  const len = onlyDigits(value).length
  return len >= 10 && len <= 15
}

export function isValidDocumentDigits(
  value?: string | null,
  type?: DocumentMaskType
): boolean {
  const len = onlyDigits(value).length
  if (type === "cpf") return len === 11
  if (type === "cnpj") return len === 14
  return len === 11 || len === 14
}
