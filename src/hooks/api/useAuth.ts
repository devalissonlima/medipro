import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ENV } from "@/config/env"
import { fetchApi } from "@/lib/fetchApi"
import { getSessionData } from "@/lib/secureStorage"
import { apiQueryKeys } from "./queryKeys"
import type {
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  LogoutRequest,
  LogoutResponse,
  MessageResponse,
  MfaResendRequest,
  MfaVerifyRequest,
  RegisterRequest,
  RegisterResponse,
  ResetPasswordRequest,
  TokenResponse,
  UpdateMfaRequest,
  UpdateMfaResponse,
  UserProfileResponse,
} from "@/types/api"

export function useAuthMe(enabled = true) {
  return useQuery({
    queryKey: apiQueryKeys.auth.me,
    queryFn: ({ signal }) =>
      fetchApi<UserProfileResponse>({
        endpoint: "/api/auth/me",
        isAuthApi: true,
        signal,
      }),
    enabled: enabled && Boolean(getSessionData<string>("accessToken")),
  })
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: (payload: Omit<RegisterRequest, "appCode">) =>
      fetchApi<RegisterResponse, RegisterRequest>({
        endpoint: "/api/auth/register",
        method: "POST",
        bodyData: {
          appCode: ENV.authAppCode,
          email: payload.email.trim(),
          fullName: payload.fullName.trim(),
          phone: payload.phone?.trim() || null,
          password: payload.password,
        },
        isAuthApi: true,
        isPublic: true,
      }),
  })
}

export function useLoginMutation() {
  return useMutation({
    mutationFn: (payload: Omit<LoginRequest, "appCode">) =>
      fetchApi<LoginResponse, LoginRequest>({
        endpoint: "/api/auth/login",
        method: "POST",
        bodyData: {
          appCode: ENV.authAppCode,
          email: payload.email.trim(),
          password: payload.password,
        },
        isAuthApi: true,
        isPublic: true,
      }),
  })
}

export function useVerifyMfaMutation() {
  return useMutation({
    mutationFn: (payload: MfaVerifyRequest) =>
      fetchApi<TokenResponse, MfaVerifyRequest>({
        endpoint: "/api/auth/mfa/verify",
        method: "POST",
        bodyData: payload,
        isAuthApi: true,
        isPublic: true,
      }),
  })
}

export function useResendMfaMutation() {
  return useMutation({
    mutationFn: (payload: MfaResendRequest) =>
      fetchApi<LoginResponse, MfaResendRequest>({
        endpoint: "/api/auth/mfa/resend",
        method: "POST",
        bodyData: payload,
        isAuthApi: true,
        isPublic: true,
      }),
  })
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: (payload: Omit<ForgotPasswordRequest, "appCode">) =>
      fetchApi<MessageResponse, ForgotPasswordRequest>({
        endpoint: "/api/auth/password/forgot",
        method: "POST",
        bodyData: {
          appCode: ENV.authAppCode,
          email: payload.email.trim(),
        },
        isAuthApi: true,
        isPublic: true,
      }),
  })
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: (payload: Omit<ResetPasswordRequest, "appCode">) =>
      fetchApi<MessageResponse, ResetPasswordRequest>({
        endpoint: "/api/auth/password/reset",
        method: "POST",
        bodyData: {
          appCode: ENV.authAppCode,
          email: payload.email.trim(),
          code: payload.code.trim(),
          newPassword: payload.newPassword,
        },
        isAuthApi: true,
        isPublic: true,
      }),
  })
}

export function useRequestMfaDisableCodeMutation() {
  return useMutation({
    mutationFn: () =>
      fetchApi<MessageResponse>({
        endpoint: "/api/auth/me/mfa/disable-code",
        method: "POST",
        isAuthApi: true,
      }),
  })
}

export function useUpdateMfaMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateMfaRequest) =>
      fetchApi<UpdateMfaResponse, UpdateMfaRequest>({
        endpoint: "/api/auth/me/mfa",
        method: "PATCH",
        bodyData: payload,
        isAuthApi: true,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.auth.me })
    },
  })
}

export function useLogoutMutation() {
  return useMutation({
    mutationFn: (payload?: LogoutRequest) =>
      fetchApi<LogoutResponse, LogoutRequest>({
        endpoint: "/api/auth/logout",
        method: "POST",
        bodyData: {
          refreshToken:
            payload?.refreshToken ?? getSessionData<string>("refreshToken"),
          revokeAllSessions: payload?.revokeAllSessions ?? false,
        },
        isAuthApi: true,
      }),
  })
}
