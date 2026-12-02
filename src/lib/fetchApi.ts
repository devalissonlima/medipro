import { ENV } from "@/config/env"
import {
  encryptJsonPayload,
  isPayloadEncryptionEnabled,
} from "@/lib/payloadCrypto"
import {
  clearAllSessionData,
  getSessionData,
  hydrateSecureStorage,
  setSessionData,
} from "@/lib/secureStorage"

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

export interface FetchApiOptions<TBody = unknown> {
  endpoint: string
  method?: HttpMethod
  bodyData?: TBody
  queryParams?: Record<string, string | number | boolean | undefined | null>
  isAuthApi?: boolean
  isPublic?: boolean
  encryptPayload?: boolean
  tenantIdOverride?: string
  accessTokenOverride?: string
  skipTenantHeader?: boolean
  signal?: AbortSignal
}

interface ProblemDetailsPayload {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  code?: string
  traceId?: string
  errors?: Record<string, string[]>
}

interface RefreshResponsePayload {
  accessToken: string
  expiresInSeconds: number
  refreshToken: string
  tokenType: string
}

export class ApiError extends Error {
  public readonly status: number
  public readonly code: string
  public readonly title: string
  public readonly detail: string
  public readonly errors?: Record<string, string[]>
  public readonly traceId?: string

  constructor(params: {
    status: number
    code?: string
    title?: string
    detail?: string
    errors?: Record<string, string[]>
    traceId?: string
  }) {
    const message =
      params.detail || params.title || `Erro na requisição HTTP (${params.status})`
    super(message)
    this.name = "ApiError"
    this.status = params.status
    this.code = params.code || `http_${params.status}`
    this.title = params.title || "Erro"
    this.detail = params.detail || message
    this.errors = params.errors
    this.traceId = params.traceId
  }
}

const API_ERROR_MESSAGES: Record<string, string> = {
  signature_required:
    "É necessário configurar uma assinatura digital oficial válida (PNG ou SVG + nome do signatário) antes de concluir esta ação.",
  elastic_limit_exceeded:
    "A quantidade informada ultrapassa o limite máximo permitido pela Trava Elástica do escopo da obra.",
  exceeded_justification_required:
    "Informe o motivo e a justificativa detalhada para itens que excedem o escopo contratado.",
  evidence_required:
    "Esta empresa exige o envio de ao menos uma foto/evidência por item antes de enviar a medição para conferência.",
  measurement_locked_in_payout:
    "Esta medição já está vinculada a um fechamento financeiro e não pode ser alterada ou excluída.",
  measurement_not_editable:
    "Esta medição não está em um status editável (rascunho ou devolvida para revisão).",
  measurement_not_deletable:
    "Medições já aprovadas não podem ser excluídas.",
  project_not_active:
    "A obra selecionada precisa estar com status Em Andamento (Ativa) para receber apontamentos.",
  cannot_approve_with_rejected_items:
    "Não é possível aprovar a medição enquanto houver itens com auditoria rejeitada.",
  insufficient_role:
    "Seu perfil de acesso atual não possui permissão para executar esta operação.",
  membership_required:
    "Você não possui vínculo ativo nesta empresa/workspace.",
  project_access_denied:
    "Você não está alocado neste projeto para acessar estas informações.",
  plan_limit_exceeded:
    "Limite máximo contratado do plano atingido. Libere vagas ou faça upgrade para continuar.",
  solo_tenant_single_member:
    "Contas autônomas (SOLO) permitem apenas o próprio titular.",
  last_manager_required:
    "A empresa deve manter pelo menos um Gestor (MANAGER) ativo.",
  duplicate_tenant_member:
    "Já existe um usuário cadastrado ou convidado com este e-mail neste workspace.",
  duplicate_catalog_item:
    "Já existe um item ativo no catálogo com este nome.",
  duplicate_project_folder:
    "Já existe uma pasta com este nome neste workspace.",
  duplicate_project_member:
    "Este colaborador já está alocado com status ativo nesta obra.",
  budget_already_converted:
    "Este orçamento já foi convertido em obra e não pode ser alterado ou convertido novamente.",
  budget_must_be_approved:
    "Somente orçamentos aprovados podem ser convertidos em projeto/obra.",
  budget_additive_cannot_create_project:
    "Orçamentos aditivos não podem originar um novo projeto; eles complementam uma obra existente.",
  budget_not_editable:
    "Este orçamento não pode mais ser editado no status atual.",
  budget_not_deletable:
    "Apenas orçamentos em rascunho podem ser excluídos.",
  public_link_revoked:
    "Este link público de proposta foi revogado pela empresa.",
  public_link_expired:
    "Este link público de proposta expirou.",
  primary_address_required:
    "O cliente precisa manter ao menos um endereço principal ativo.",
  primary_address_delete_blocked:
    "Defina outro endereço como principal antes de excluir o endereço principal atual.",
  scope_quantity_below_measured:
    "A quantidade contratada não pode ser menor que o volume já apontado em medições.",
  scope_item_has_measurements:
    "Este item de escopo já possui medições vinculadas e não pode ser removido.",
  project_has_measurements:
    "Esta obra já possui medições registradas e não pode ser excluída.",
  tenant_required:
    "Selecione uma empresa/workspace ativo antes de executar esta operação.",
  inactive_membership:
    "Não é possível atribuir este recurso a um colaborador inativo no workspace.",
  project_member_limit_exceeded:
    "Esta obra atingiu o limite máximo de colaboradores ativos configurados.",
  project_member_limit_below_active:
    "O novo limite não pode ser inferior à quantidade de membros ativos na obra.",
  token_revoked: "Sua sessão foi encerrada. Faça login novamente.",
  token_expired: "Sua sessão expirou. Faça login novamente.",
  token_reuse_detected:
    "Sessão invalidada por segurança. Faça login novamente.",
  invalid_credentials: "E-mail ou senha inválidos.",
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Ocorreu um erro inesperado ao comunicar com o servidor."
): string {
  if (error instanceof ApiError) {
    if (error.errors) {
      const firstFieldErrors = Object.values(error.errors).find(
        (msgs) => Array.isArray(msgs) && msgs.length > 0
      )
      if (firstFieldErrors?.[0]) {
        return firstFieldErrors[0]
      }
    }
    if (error.detail && error.detail.trim()) {
      return error.detail
    }
    if (error.code && API_ERROR_MESSAGES[error.code]) {
      return API_ERROR_MESSAGES[error.code]
    }
    if (error.title && error.title.trim()) {
      return error.title
    }
    return fallback
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return fallback
}

const SKIP_REFRESH_ENDPOINTS = new Set([
  "/api/auth/login",
  "/api/auth/refresh",
  "/api/auth/logout",
  "/api/auth/mfa/verify",
  "/api/auth/mfa/resend",
  "/api/auth/password/forgot",
  "/api/auth/password/reset",
])

let onSessionExpiredHandler: (() => void) | null = null
let onAccessTokenRefreshedHandler: ((accessToken: string) => void) | null = null
let inFlightRefreshPromise: Promise<string | null> | null = null

export function registerSessionExpiredHandler(handler: () => void): void {
  onSessionExpiredHandler = handler
}

export function registerAccessTokenRefreshedHandler(
  handler: (accessToken: string) => void
): void {
  onAccessTokenRefreshedHandler = handler
}

function triggerAutoLogoff(): void {
  clearAllSessionData()
  if (onSessionExpiredHandler) {
    onSessionExpiredHandler()
    return
  }
  if (typeof window !== "undefined" && !window.location.hash.includes("/login")) {
    window.location.hash = "#/login"
  }
}

function buildUrl(
  baseUrl: string,
  endpoint: string,
  queryParams?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`
  const url = new URL(`${baseUrl}${normalizedEndpoint}`)

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value === undefined || value === null || value === "") continue
      url.searchParams.set(key, String(value))
    }
  }

  return url.toString()
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let payload: ProblemDetailsPayload | null = null
  const contentType = response.headers.get("content-type") || ""

  try {
    if (
      contentType.includes("application/json") ||
      contentType.includes("application/problem+json")
    ) {
      payload = (await response.json()) as ProblemDetailsPayload
    } else {
      const text = await response.text()
      if (text) {
        payload = { detail: text }
      }
    }
  } catch {
    payload = null
  }

  return new ApiError({
    status: payload?.status || response.status,
    code: payload?.code,
    title: payload?.title || response.statusText || "Erro na requisição",
    detail: payload?.detail,
    errors: payload?.errors,
    traceId: payload?.traceId,
  })
}

const SENSITIVE_WRITE_PREFIXES = [
  "/api/clients",
  "/api/tenancy/members",
  "/api/tenancy/current",
]

function shouldEncryptRequest(
  endpoint: string,
  method: HttpMethod,
  isAuthApi: boolean,
  explicitFlag?: boolean
): boolean {
  if (method === "GET" || method === "DELETE") {
    return false
  }
  if (!isPayloadEncryptionEnabled()) {
    return false
  }
  if (explicitFlag !== undefined) {
    return explicitFlag
  }
  if (isAuthApi) {
    return true
  }
  const normalizedPath = endpoint.split("?")[0].toLowerCase()
  return SENSITIVE_WRITE_PREFIXES.some((prefix) =>
    normalizedPath.startsWith(prefix)
  )
}

async function performSilentRefresh(): Promise<string | null> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise
  }

  inFlightRefreshPromise = (async () => {
    try {
      await hydrateSecureStorage()
      const refreshToken = getSessionData<string>("refreshToken")
      if (!refreshToken) {
        return null
      }

      const url = buildUrl(ENV.authApiUrl, "/api/auth/refresh")
      const refreshPayload = {
        appCode: ENV.authAppCode,
        refreshToken,
      }
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json, application/problem+json",
      }
      const bodyPayload = isPayloadEncryptionEnabled()
        ? ((headers["X-Payload-Encrypted"] = "1"),
          JSON.stringify(await encryptJsonPayload(refreshPayload)))
        : JSON.stringify(refreshPayload)

      const response = await fetch(url, {
        method: "POST",
        headers,
        body: bodyPayload,
      })

      if (!response.ok) {
        return null
      }

      const tokens = (await response.json()) as RefreshResponsePayload
      if (!tokens?.accessToken || !tokens?.refreshToken) {
        return null
      }

      await Promise.all([
        setSessionData("accessToken", tokens.accessToken),
        setSessionData("refreshToken", tokens.refreshToken),
      ])

      onAccessTokenRefreshedHandler?.(tokens.accessToken)

      return tokens.accessToken
    } catch {
      return null
    } finally {
      inFlightRefreshPromise = null
    }
  })()

  return inFlightRefreshPromise
}

export function refreshAccessToken(): Promise<string | null> {
  return performSilentRefresh()
}

export async function fetchApi<TResponse, TBody = unknown>(
  options: FetchApiOptions<TBody>
): Promise<TResponse> {
  return executeFetch<TResponse, TBody>(options, false)
}

async function executeFetch<TResponse, TBody = unknown>(
  options: FetchApiOptions<TBody>,
  isRetryAfterRefresh: boolean
): Promise<TResponse> {
  const {
    endpoint,
    method = "GET",
    bodyData,
    queryParams,
    isAuthApi = false,
    isPublic = false,
    encryptPayload,
    tenantIdOverride,
    signal,
  } = options

  await hydrateSecureStorage()

  const baseUrl = isAuthApi ? ENV.authApiUrl : ENV.mediproApiUrl
  const url = buildUrl(baseUrl, endpoint, queryParams)

  const headers = new Headers()
  headers.set("Accept", "application/json, application/problem+json")

  if (!isPublic) {
    const accessToken =
      options.accessTokenOverride ?? getSessionData<string>("accessToken")
    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`)
    }

    if (!isAuthApi && !options.skipTenantHeader) {
      const tenantId =
        tenantIdOverride ?? getSessionData<string>("activeTenantId")
      if (tenantId) {
        headers.set("X-Tenant-Id", tenantId)
      }
    }
  }

  let body: BodyInit | undefined
  if (bodyData !== undefined && bodyData !== null && method !== "GET") {
    if (bodyData instanceof FormData) {
      body = bodyData
    } else {
      headers.set("Content-Type", "application/json")
      if (shouldEncryptRequest(endpoint, method, isAuthApi, encryptPayload)) {
        const envelope = await encryptJsonPayload(bodyData)
        headers.set("X-Payload-Encrypted", "1")
        body = JSON.stringify(envelope)
      } else {
        body = JSON.stringify(bodyData)
      }
    }
  }

  let response: Response
  try {
    response = await fetch(url, {
      method,
      headers,
      body,
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err
    }
    throw new ApiError({
      status: 0,
      code: "network_error",
      title: "Falha de conexão",
      detail:
        "Não foi possível conectar ao servidor. Verifique se a API está em execução e o certificado local foi aceito no navegador.",
    })
  }

  const normalizedPath = endpoint.split("?")[0]
  const canAttemptRefresh =
    response.status === 401 &&
    !isPublic &&
    !options.accessTokenOverride &&
    !isRetryAfterRefresh &&
    !SKIP_REFRESH_ENDPOINTS.has(normalizedPath)

  if (canAttemptRefresh) {
    const newAccessToken = await performSilentRefresh()
    if (newAccessToken) {
      return executeFetch<TResponse, TBody>(options, true)
    }

    triggerAutoLogoff()
    throw await parseErrorResponse(response)
  }

  if (!response.ok) {
    const apiError = await parseErrorResponse(response)
    if (response.status === 401 && !isPublic && isRetryAfterRefresh) {
      triggerAutoLogoff()
    }
    throw apiError
  }

  if (response.status === 204 || response.status === 205) {
    return undefined as TResponse
  }

  const text = await response.text()
  if (!text) {
    return undefined as TResponse
  }

  return JSON.parse(text) as TResponse
}
