import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from "@microsoft/signalr"
import { ENV } from "@/config/env"
import { refreshAccessToken } from "@/lib/fetchApi"
import { getSessionData, hydrateSecureStorage } from "@/lib/secureStorage"
import { useAuthStore } from "@/stores/authStore"
import type {
  NotificationEventPayload,
  RealtimeConnectionState,
  RealtimeCrudEvent,
} from "@/types/realtime"

export const RECONNECT_DELAYS_MS = [0, 2000, 5000, 10000, 30000] as const

const INITIAL_RETRY_DELAYS_MS = [2000, 5000, 10000, 15000, 30000] as const
const STRICT_MODE_RELEASE_DELAY_MS = 100
const JWT_EXPIRY_SKEW_SECONDS = 15
const MAX_AUTH_RETRY_ATTEMPTS = 2

function isUnauthorizedError(error: unknown): boolean {
  if (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    (error as { statusCode?: unknown }).statusCode === 401
  ) {
    return true
  }

  return (
    error instanceof Error &&
    /\b401\b|Unauthorized/i.test(error.message)
  )
}

function isJwtExpiringSoon(
  token: string,
  skewSeconds = JWT_EXPIRY_SKEW_SECONDS
): boolean {
  try {
    const parts = token.split(".")
    if (parts.length !== 3) {
      return false
    }

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/")
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    )
    const decoded = atob(padded)
    const payload = JSON.parse(decoded) as { exp?: unknown }

    if (typeof payload.exp !== "number") {
      return false
    }

    return payload.exp * 1000 <= Date.now() + skewSeconds * 1000
  } catch {
    return false
  }
}

async function resolveAccessToken(): Promise<string> {
  await hydrateSecureStorage()

  const token =
    useAuthStore.getState().accessToken ??
    getSessionData<string>("accessToken") ??
    ""

  if (!token) {
    return ""
  }

  if (isJwtExpiringSoon(token)) {
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      return refreshed
    }
  }

  return token
}

type CrudListener = (event: RealtimeCrudEvent) => void
type NotificationListener = (notification: NotificationEventPayload) => void
type ReconnectedListener = () => void
type StateListener = (state: RealtimeConnectionState) => void

class RealtimeConnectionManager {
  private connection: HubConnection | null = null
  private activeKey: string | null = null
  private refCount = 0
  private stopTimer: ReturnType<typeof setTimeout> | null = null
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private retryAttempt = 0
  private authRetryCount = 0
  private attemptedRefreshForToken: string | null = null
  private hasAttemptedRefreshInStreak = false
  private isAttemptingSilentRefresh = false
  private hadStartFailure = false
  private lastParams: { tenantId: string; userId: string } | null = null
  private connectionState: RealtimeConnectionState = "disconnected"

  private readonly crudListeners = new Set<CrudListener>()
  private readonly notificationListeners = new Set<NotificationListener>()
  private readonly reconnectedListeners = new Set<ReconnectedListener>()
  private readonly stateListeners = new Set<StateListener>()

  getState(): RealtimeConnectionState {
    return this.connectionState
  }

  onCrudEvent(listener: CrudListener): () => void {
    this.crudListeners.add(listener)
    return () => {
      this.crudListeners.delete(listener)
    }
  }

  onNotification(listener: NotificationListener): () => void {
    this.notificationListeners.add(listener)
    return () => {
      this.notificationListeners.delete(listener)
    }
  }

  onReconnected(listener: ReconnectedListener): () => void {
    this.reconnectedListeners.add(listener)
    return () => {
      this.reconnectedListeners.delete(listener)
    }
  }

  onStateChange(listener: StateListener): () => void {
    this.stateListeners.add(listener)
    return () => {
      this.stateListeners.delete(listener)
    }
  }

  connect(params: { tenantId: string; userId: string }): void {
    const { tenantId, userId } = params

    if (!ENV.realtimeHubUrl || !tenantId || !userId) {
      return
    }

    const currentToken =
      useAuthStore.getState().accessToken ??
      getSessionData<string>("accessToken")
    if (!currentToken) {
      return
    }

    this.refCount += 1
    this.lastParams = { tenantId, userId }

    if (this.stopTimer !== null) {
      clearTimeout(this.stopTimer)
      this.stopTimer = null
    }

    this.startConnection(params)
  }

  private startConnection(params: { tenantId: string; userId: string }): void {
    const { tenantId, userId } = params
    const key = `${tenantId}:${userId}`

    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }

    if (
      this.connection &&
      this.activeKey === key &&
      this.connection.state !== HubConnectionState.Disconnected
    ) {
      return
    }

    if (this.connection) {
      void this.teardownConnection()
    }

    const currentToken =
      useAuthStore.getState().accessToken ??
      getSessionData<string>("accessToken")
    const failedToken = currentToken ?? null
    const connection = this.buildConnection()
    this.connection = connection
    this.activeKey = key
    this.setState("connecting")

    void connection
      .start()
      .then(() => {
        if (this.connection !== connection) {
          return
        }
        this.setState("connected")
        this.retryAttempt = 0
        this.authRetryCount = 0
        this.attemptedRefreshForToken = null
        this.hasAttemptedRefreshInStreak = false
        if (this.hadStartFailure) {
          this.hadStartFailure = false
          this.notifyReconnected()
        }
      })
      .catch((error: unknown) => {
        if (this.connection !== connection) {
          return
        }
        this.connection = null
        this.activeKey = null
        this.setState("disconnected")
        if (ENV.env === "development") {
          console.warn(
            "[RealtimeGateway] Falha ao iniciar conexão SignalR:",
            error instanceof Error ? error.message : "Erro desconhecido"
          )
        }

        if (isUnauthorizedError(error)) {
          if (
            !this.hasAttemptedRefreshInStreak &&
            failedToken &&
            this.attemptedRefreshForToken !== failedToken
          ) {
            this.attemptedRefreshForToken = failedToken
            this.hasAttemptedRefreshInStreak = true
            void this.handleUnauthorizedStartFailure(params, failedToken)
            return
          }

          this.recordUnauthorizedFailureAndMaybeRetry(params)
          return
        }

        this.scheduleInitialRetry(params)
      })
  }

  private async handleUnauthorizedStartFailure(
    params: { tenantId: string; userId: string },
    failedToken: string
  ): Promise<void> {
    this.isAttemptingSilentRefresh = true
    let refreshed: string | null = null
    try {
      refreshed = await refreshAccessToken()
    } finally {
      this.isAttemptingSilentRefresh = false
    }

    if (
      this.refCount <= 0 ||
      this.lastParams?.tenantId !== params.tenantId ||
      this.lastParams?.userId !== params.userId
    ) {
      return
    }

    const latestAuth = useAuthStore.getState()
    if (
      !latestAuth.isAuthenticated ||
      latestAuth.activeTenantId !== params.tenantId ||
      latestAuth.user?.id !== params.userId ||
      !latestAuth.accessToken
    ) {
      return
    }

    if (refreshed && refreshed !== failedToken) {
      this.authRetryCount = 0
      if (!this.connection) {
        this.startConnection(params)
      }
      return
    }

    this.recordUnauthorizedFailureAndMaybeRetry(params)
  }

  private recordUnauthorizedFailureAndMaybeRetry(params: {
    tenantId: string
    userId: string
  }): void {
    this.authRetryCount += 1
    if (this.authRetryCount >= MAX_AUTH_RETRY_ATTEMPTS) {
      if (ENV.env === "development") {
        console.warn(
          "[RealtimeGateway] Reconexão pausada após respostas 401 Unauthorized consecutivas. Aguardando atualização de token."
        )
      }
      return
    }

    this.scheduleInitialRetry(params)
  }

  handleAccessTokenUpdated(): void {
    if (this.isAttemptingSilentRefresh) {
      return
    }

    this.authRetryCount = 0
    this.attemptedRefreshForToken = null
    this.hasAttemptedRefreshInStreak = false

    if (this.refCount > 0 && !this.connection && this.lastParams) {
      const latestAuth = useAuthStore.getState()
      if (
        latestAuth.isAuthenticated &&
        latestAuth.activeTenantId === this.lastParams.tenantId &&
        latestAuth.user?.id === this.lastParams.userId &&
        latestAuth.accessToken
      ) {
        this.startConnection(this.lastParams)
      }
    }
  }

  private scheduleInitialRetry(params: {
    tenantId: string
    userId: string
  }): void {
    if (this.refCount <= 0 || this.retryTimer !== null) {
      return
    }

    const auth = useAuthStore.getState()
    if (
      !auth.isAuthenticated ||
      auth.activeTenantId !== params.tenantId ||
      auth.user?.id !== params.userId ||
      !auth.accessToken
    ) {
      return
    }

    this.hadStartFailure = true
    const delay =
      INITIAL_RETRY_DELAYS_MS[
        Math.min(this.retryAttempt, INITIAL_RETRY_DELAYS_MS.length - 1)
      ]
    this.retryAttempt += 1

    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      if (this.refCount <= 0) {
        return
      }
      const latestAuth = useAuthStore.getState()
      if (
        !latestAuth.isAuthenticated ||
        latestAuth.activeTenantId !== params.tenantId ||
        latestAuth.user?.id !== params.userId ||
        !latestAuth.accessToken
      ) {
        return
      }
      this.startConnection(this.lastParams ?? params)
    }, delay)
  }

  release(): void {
    this.refCount = Math.max(0, this.refCount - 1)
    if (this.refCount > 0) {
      return
    }

    const auth = useAuthStore.getState()
    if (!auth.isAuthenticated || !auth.activeTenantId || !auth.accessToken) {
      void this.disconnect()
      return
    }

    // Short delay prevents premature disconnect/negotiation abort under React.StrictMode double-mount.
    if (this.stopTimer === null) {
      this.stopTimer = setTimeout(() => {
        this.stopTimer = null
        if (this.refCount === 0) {
          void this.disconnect()
        }
      }, STRICT_MODE_RELEASE_DELAY_MS)
    }
  }

  async disconnect(): Promise<void> {
    if (this.stopTimer !== null) {
      clearTimeout(this.stopTimer)
      this.stopTimer = null
    }

    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }

    this.retryAttempt = 0
    this.authRetryCount = 0
    this.attemptedRefreshForToken = null
    this.hasAttemptedRefreshInStreak = false
    this.isAttemptingSilentRefresh = false
    this.hadStartFailure = false
    this.lastParams = null
    this.refCount = 0
    await this.teardownConnection()
  }

  private async teardownConnection(): Promise<void> {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }

    const connToStop = this.connection
    this.connection = null
    this.activeKey = null
    this.setState("disconnected")

    if (!connToStop) {
      return
    }

    connToStop.off("ReceiveCrudEvent")
    connToStop.off("ReceiveNotification")

    try {
      await connToStop.stop()
    } catch {
      // Ignore errors when stopping an already closed or negotiating connection
    }
  }

  private buildConnection(): HubConnection {
    const connection = new HubConnectionBuilder()
      .withUrl(ENV.realtimeHubUrl, {
        accessTokenFactory: resolveAccessToken,
      })
      .withAutomaticReconnect([...RECONNECT_DELAYS_MS])
      .configureLogging(
        ENV.env === "development" ? LogLevel.Warning : LogLevel.Error
      )
      .build()

    connection.onreconnecting(() => {
      if (this.connection === connection) {
        this.setState("reconnecting")
      }
    })

    connection.onreconnected(() => {
      if (this.connection !== connection) {
        return
      }
      this.setState("connected")
      this.notifyReconnected()
    })

    connection.onclose(() => {
      if (this.connection === connection) {
        this.setState("disconnected")
      }
    })

    connection.on("ReceiveCrudEvent", (event: RealtimeCrudEvent) => {
      if (this.connection !== connection) {
        return
      }
      for (const listener of this.crudListeners) {
        try {
          listener(event)
        } catch (err) {
          console.error(
            "[RealtimeGateway] Erro ao processar ReceiveCrudEvent:",
            err
          )
        }
      }
    })

    connection.on(
      "ReceiveNotification",
      (notification: NotificationEventPayload) => {
        if (this.connection !== connection) {
          return
        }
        for (const listener of this.notificationListeners) {
          try {
            listener(notification)
          } catch (err) {
            console.error(
              "[RealtimeGateway] Erro ao processar ReceiveNotification:",
              err
            )
          }
        }
      }
    )

    return connection
  }

  private notifyReconnected(): void {
    for (const listener of this.reconnectedListeners) {
      try {
        listener()
      } catch (err) {
        console.error("[RealtimeGateway] Erro em listener de reconexão:", err)
      }
    }
  }

  private setState(nextState: RealtimeConnectionState): void {
    if (this.connectionState === nextState) {
      return
    }
    this.connectionState = nextState
    for (const listener of this.stateListeners) {
      try {
        listener(nextState)
      } catch {
        // ignore listener failure
      }
    }
  }
}

export const realtimeConnectionManager = new RealtimeConnectionManager()

useAuthStore.subscribe((state, prevState) => {
  if (!state.isAuthenticated || !state.activeTenantId || !state.accessToken) {
    void realtimeConnectionManager.disconnect()
    return
  }

  if (
    prevState.activeTenantId &&
    state.activeTenantId !== prevState.activeTenantId
  ) {
    void realtimeConnectionManager.disconnect()
    return
  }

  if (state.accessToken && state.accessToken !== prevState.accessToken) {
    realtimeConnectionManager.handleAccessTokenUpdated()
  }
})
