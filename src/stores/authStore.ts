import { create } from "zustand"
import {
  fetchApi,
  registerAccessTokenRefreshedHandler,
  registerSessionExpiredHandler,
} from "@/lib/fetchApi"
import { queryClient } from "@/lib/queryClient"
import {
  clearAllSessionData,
  getSessionData,
  hydrateSecureStorage,
  removeSessionData,
  setSessionData,
} from "@/lib/secureStorage"
import type { User } from "@/types/auth"
import type {
  CurrentTenantResponse,
  UserProfileResponse,
  WorkspaceSummaryResponse,
} from "@/types/api"

interface AuthTokensPayload {
  accessToken: string
  refreshToken: string
}

interface AuthStoreState {
  isHydrated: boolean
  isBootstrapping: boolean
  isAuthenticated: boolean
  accessToken: string | null
  authProfile: UserProfileResponse | null
  workspaces: WorkspaceSummaryResponse[]
  activeWorkspace: WorkspaceSummaryResponse | null
  activeTenantId: string | null
  user: User | null

  bootstrapSession: () => Promise<void>
  completeAuthentication: (
    tokens: AuthTokensPayload
  ) => Promise<WorkspaceSummaryResponse | null>
  selectWorkspace: (
    tenantId: string
  ) => Promise<WorkspaceSummaryResponse | null>
  refreshWorkspaces: () => Promise<WorkspaceSummaryResponse[]>
  refreshCurrentWorkspaceDetails: () => Promise<void>
  syncAccessToken: (accessToken: string | null) => void
  syncUserPatch: (patch: Partial<User>) => void
  clearSession: () => void
  logout: () => Promise<void>
}

let bootstrapPromise: Promise<void> | null = null

function mapUserFromContext(
  profile: UserProfileResponse,
  workspace: WorkspaceSummaryResponse,
  tenantDetail?: CurrentTenantResponse | null
): User {
  const effectiveRole = profile.isMaster ? "MASTER" : workspace.effectiveRole
  return {
    id: profile.id,
    membershipId: workspace.membershipId,
    name: profile.fullName,
    email: profile.email,
    phone: profile.phone ?? undefined,
    role: effectiveRole,
    tenantId: workspace.tenantId,
    tenantType: tenantDetail?.tenantType ?? workspace.tenantType,
    companyName:
      tenantDetail?.settings?.companyName ||
      workspace.companyName ||
      workspace.name,
    plano:
      tenantDetail?.entitlement?.planName ||
      workspace.planName ||
      undefined,
    signatureUrl: tenantDetail?.settings?.signatureUrl || undefined,
    signatureName: tenantDetail?.settings?.signerName || undefined,
    mfaEnabled: profile.mfaEnabled,
    emailVerified: profile.emailVerified,
    isMaster: profile.isMaster,
  }
}

async function fetchAuthAndWorkspaces(): Promise<{
  profile: UserProfileResponse
  workspaces: WorkspaceSummaryResponse[]
}> {
  const [profile, workspaces] = await Promise.all([
    fetchApi<UserProfileResponse>({
      endpoint: "/api/auth/me",
      isAuthApi: true,
    }),
    fetchApi<WorkspaceSummaryResponse[]>({
      endpoint: "/api/tenancy/workspaces",
    }),
  ])

  await setSessionData("userProfile", profile)
  return { profile, workspaces }
}

async function loadTenantDetailSafe(
  tenantId: string
): Promise<CurrentTenantResponse | null> {
  try {
    return await fetchApi<CurrentTenantResponse>({
      endpoint: "/api/tenancy/current",
      tenantIdOverride: tenantId,
    })
  } catch {
    return null
  }
}

export const useAuthStore = create<AuthStoreState>()((set, get) => ({
  isHydrated: false,
  isBootstrapping: false,
  isAuthenticated: false,
  accessToken: null,
  authProfile: null,
  workspaces: [],
  activeWorkspace: null,
  activeTenantId: null,
  user: null,

  bootstrapSession: async () => {
    if (bootstrapPromise) {
      return bootstrapPromise
    }

    bootstrapPromise = (async () => {
      try {
        await hydrateSecureStorage()
        const accessToken = getSessionData<string>("accessToken")
        const refreshToken = getSessionData<string>("refreshToken")

        if (!accessToken && !refreshToken) {
          set({
            isHydrated: true,
            isBootstrapping: false,
            isAuthenticated: false,
            accessToken: null,
            authProfile: null,
            workspaces: [],
            activeWorkspace: null,
            activeTenantId: null,
            user: null,
          })
          return
        }

        set({ isBootstrapping: true })

        const { profile, workspaces } = await fetchAuthAndWorkspaces()
        const resolvedAccessToken =
          getSessionData<string>("accessToken") ?? accessToken ?? null
        const savedTenantId = getSessionData<string>("activeTenantId")

        let resolvedWorkspace: WorkspaceSummaryResponse | null = null
        if (savedTenantId) {
          resolvedWorkspace =
            workspaces.find((ws) => ws.tenantId === savedTenantId) ?? null
        }

        if (!resolvedWorkspace && workspaces.length === 1) {
          resolvedWorkspace = workspaces[0]
        }

        if (resolvedWorkspace) {
          await setSessionData("activeTenantId", resolvedWorkspace.tenantId)
          const tenantDetail = await loadTenantDetailSafe(
            resolvedWorkspace.tenantId
          )
          const mappedUser = mapUserFromContext(
            profile,
            resolvedWorkspace,
            tenantDetail
          )

          set({
            isHydrated: true,
            isBootstrapping: false,
            isAuthenticated: true,
            accessToken: resolvedAccessToken,
            authProfile: profile,
            workspaces,
            activeWorkspace: resolvedWorkspace,
            activeTenantId: resolvedWorkspace.tenantId,
            user: mappedUser,
          })
          return
        }

        removeSessionData("activeTenantId")
        set({
          isHydrated: true,
          isBootstrapping: false,
          isAuthenticated: true,
          accessToken: resolvedAccessToken,
          authProfile: profile,
          workspaces,
          activeWorkspace: null,
          activeTenantId: null,
          user: null,
        })
      } catch {
        get().clearSession()
      } finally {
        set({ isHydrated: true, isBootstrapping: false })
        bootstrapPromise = null
      }
    })()

    return bootstrapPromise
  },

  completeAuthentication: async ({ accessToken, refreshToken }) => {
    await Promise.all([
      setSessionData("accessToken", accessToken),
      setSessionData("refreshToken", refreshToken),
    ])
    removeSessionData("mfaChallenge")
    removeSessionData("activeTenantId")
    queryClient.clear()

    const { profile, workspaces } = await fetchAuthAndWorkspaces()
    const resolvedAccessToken =
      getSessionData<string>("accessToken") ?? accessToken

    if (workspaces.length === 1) {
      const singleWorkspace = workspaces[0]
      await setSessionData("activeTenantId", singleWorkspace.tenantId)
      const tenantDetail = await loadTenantDetailSafe(singleWorkspace.tenantId)
      const mappedUser = mapUserFromContext(
        profile,
        singleWorkspace,
        tenantDetail
      )

      set({
        isHydrated: true,
        isBootstrapping: false,
        isAuthenticated: true,
        accessToken: resolvedAccessToken,
        authProfile: profile,
        workspaces,
        activeWorkspace: singleWorkspace,
        activeTenantId: singleWorkspace.tenantId,
        user: mappedUser,
      })
      return singleWorkspace
    }

    set({
      isHydrated: true,
      isBootstrapping: false,
      isAuthenticated: true,
      accessToken: resolvedAccessToken,
      authProfile: profile,
      workspaces,
      activeWorkspace: null,
      activeTenantId: null,
      user: null,
    })
    return null
  },

  selectWorkspace: async (tenantId: string) => {
    const { authProfile, workspaces } = get()
    const targetWorkspace =
      workspaces.find((ws) => ws.tenantId === tenantId) ?? null
    if (!targetWorkspace || !authProfile) {
      return null
    }

    await setSessionData("activeTenantId", targetWorkspace.tenantId)
    const tenantDetail = await loadTenantDetailSafe(targetWorkspace.tenantId)
    const mappedUser = mapUserFromContext(
      authProfile,
      targetWorkspace,
      tenantDetail
    )

    set({
      activeWorkspace: targetWorkspace,
      activeTenantId: targetWorkspace.tenantId,
      user: mappedUser,
    })

    await queryClient.invalidateQueries()
    return targetWorkspace
  },

  refreshWorkspaces: async () => {
    const workspaces = await fetchApi<WorkspaceSummaryResponse[]>({
      endpoint: "/api/tenancy/workspaces",
    })
    const { activeTenantId, authProfile } = get()
    const updatedActive = activeTenantId
      ? workspaces.find((ws) => ws.tenantId === activeTenantId) ?? null
      : null

    if (updatedActive && authProfile) {
      const currentUser = get().user
      set({
        workspaces,
        activeWorkspace: updatedActive,
        user: currentUser
          ? {
              ...currentUser,
              companyName:
                updatedActive.companyName ||
                updatedActive.name ||
                currentUser.companyName,
              plano: updatedActive.planName || currentUser.plano,
            }
          : null,
      })
    } else {
      set({ workspaces })
    }

    return workspaces
  },

  refreshCurrentWorkspaceDetails: async () => {
    const { activeTenantId, activeWorkspace, authProfile } = get()
    if (!activeTenantId || !activeWorkspace || !authProfile) return

    const tenantDetail = await loadTenantDetailSafe(activeTenantId)
    if (!tenantDetail) return

    const currentUser = get().user
    set({
      user: {
        ...mapUserFromContext(authProfile, activeWorkspace, tenantDetail),
        avatarUrl: currentUser?.avatarUrl,
      },
    })
  },

  syncAccessToken: (accessToken) => {
    set({ accessToken })
  },

  syncUserPatch: (patch) => {
    set((state) => ({
      user: state.user ? { ...state.user, ...patch } : null,
    }))
  },

  clearSession: () => {
    clearAllSessionData()
    queryClient.clear()
    set({
      isHydrated: true,
      isBootstrapping: false,
      isAuthenticated: false,
      accessToken: null,
      authProfile: null,
      workspaces: [],
      activeWorkspace: null,
      activeTenantId: null,
      user: null,
    })
  },

  logout: async () => {
    const refreshToken = getSessionData<string>("refreshToken")
    try {
      if (getSessionData<string>("accessToken")) {
        await fetchApi({
          endpoint: "/api/auth/logout",
          method: "POST",
          bodyData: {
            refreshToken,
            revokeAllSessions: false,
          },
          isAuthApi: true,
        })
      }
    } catch {
      // Falha de rede no logout não deve impedir limpeza local da sessão
    } finally {
      get().clearSession()
    }
  },
}))

registerSessionExpiredHandler(() => {
  useAuthStore.getState().clearSession()
})

registerAccessTokenRefreshedHandler((newAccessToken) => {
  useAuthStore.getState().syncAccessToken(newAccessToken)
})
