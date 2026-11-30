import * as React from "react"
import { useNavigate } from "react-router-dom"
import {
  useForgotPasswordMutation,
  useLoginMutation,
  useResendMfaMutation,
  useResetPasswordMutation,
  useVerifyMfaMutation,
} from "@/hooks/api/useAuth"
import { getApiErrorMessage } from "@/lib/fetchApi"
import {
  getSessionData,
  hydrateSecureStorage,
  removeSessionData,
  setSessionData,
} from "@/lib/secureStorage"
import { useAuthStore } from "@/stores/authStore"
import { useNavigationHistoryStore } from "@/stores/navigationHistoryStore"
import type { MfaChallengeSession } from "@/types/api"

export type AuthFlowStep = "credentials" | "mfa" | "forgot" | "reset"

const RESEND_COOLDOWN_SECONDS = 60

export function useAuthLogic() {
  const navigate = useNavigate()
  const { isAuthenticated, activeWorkspace, completeAuthentication } =
    useAuthStore()

  const loginMutation = useLoginMutation()
  const verifyMfaMutation = useVerifyMfaMutation()
  const resendMfaMutation = useResendMfaMutation()
  const forgotPasswordMutation = useForgotPasswordMutation()
  const resetPasswordMutation = useResetPasswordMutation()

  const [step, setStep] = React.useState<AuthFlowStep>("credentials")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [mfaCode, setMfaCode] = React.useState("")
  const [resetCode, setResetCode] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")

  const [mfaChallengeToken, setMfaChallengeToken] = React.useState<
    string | null
  >(null)
  const [mfaExpiresIn, setMfaExpiresIn] = React.useState(0)
  const [resendCooldown, setResendCooldown] = React.useState(0)

  const [validationError, setValidationError] = React.useState<string | null>(
    null
  )
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null)
  const [isCompletingAuth, setIsCompletingAuth] = React.useState(false)

  React.useEffect(() => {
    if (isAuthenticated) {
      useNavigationHistoryStore.getState().clearOnLogin()
      navigate(activeWorkspace ? "/" : "/selecionar-workspace", {
        replace: true,
      })
    }
  }, [isAuthenticated, activeWorkspace, navigate])

  React.useEffect(() => {
    let mounted = true
    void hydrateSecureStorage().then(() => {
      if (!mounted) return
      const saved = getSessionData<MfaChallengeSession>("mfaChallenge")
      if (!saved?.mfaChallengeToken || !saved?.expiresAtIso) return

      const diffSec = Math.floor(
        (new Date(saved.expiresAtIso).getTime() - Date.now()) / 1000
      )
      if (diffSec > 0) {
        setEmail(saved.email)
        setMfaChallengeToken(saved.mfaChallengeToken)
        setMfaExpiresIn(diffSec)
        setStep("mfa")
      } else {
        removeSessionData("mfaChallenge")
      }
    })
    return () => {
      mounted = false
    }
  }, [])

  React.useEffect(() => {
    if (step !== "mfa") return
    const timer = window.setInterval(() => {
      setMfaExpiresIn((prev) => (prev > 0 ? prev - 1 : 0))
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [step])

  const finalizeTokens = async (tokens: {
    accessToken: string
    refreshToken: string
  }) => {
    setIsCompletingAuth(true)
    try {
      const workspace = await completeAuthentication(tokens)
      useNavigationHistoryStore.getState().clearOnLogin()
      navigate(workspace ? "/" : "/selecionar-workspace", { replace: true })
    } finally {
      setIsCompletingAuth(false)
    }
  }

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError(null)
    setInfoMessage(null)

    const cleanEmail = email.trim()
    if (!cleanEmail) {
      setValidationError("Por favor, preencha o e-mail corporativo.")
      return
    }
    if (!password) {
      setValidationError("Por favor, informe sua senha de acesso.")
      return
    }

    try {
      const res = await loginMutation.mutateAsync({
        email: cleanEmail,
        password,
      })

      if (res.requiresMfa && res.mfaChallengeToken) {
        const ttl = res.expiresInSeconds > 0 ? res.expiresInSeconds : 300
        const expiresAtIso = new Date(Date.now() + ttl * 1000).toISOString()
        await setSessionData<MfaChallengeSession>("mfaChallenge", {
          email: cleanEmail,
          mfaChallengeToken: res.mfaChallengeToken,
          expiresAtIso,
        })
        setMfaChallengeToken(res.mfaChallengeToken)
        setMfaExpiresIn(ttl)
        setResendCooldown(RESEND_COOLDOWN_SECONDS)
        setMfaCode("")
        setStep("mfa")
        setInfoMessage(
          `Enviamos um código de verificação de 6 dígitos para ${cleanEmail}.`
        )
        return
      }

      if (res.accessToken && res.refreshToken) {
        await finalizeTokens({
          accessToken: res.accessToken,
          refreshToken: res.refreshToken,
        })
        return
      }

      setValidationError(
        "Resposta inesperada do servidor de autenticação. Tente novamente."
      )
    } catch (error) {
      setValidationError(
        getApiErrorMessage(error, "E-mail ou senha inválidos.")
      )
    }
  }

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError(null)
    setInfoMessage(null)

    if (!mfaChallengeToken) {
      setValidationError(
        "Desafio MFA expirado. Por favor, faça login novamente."
      )
      setStep("credentials")
      return
    }

    if (mfaExpiresIn <= 0) {
      setValidationError(
        "O código de verificação expirou. Clique em Reenviar código ou refaça o login."
      )
      return
    }

    const cleanCode = mfaCode.trim()
    if (cleanCode.length < 4) {
      setValidationError("Informe o código de verificação enviado ao seu e-mail.")
      return
    }

    try {
      const tokens = await verifyMfaMutation.mutateAsync({
        mfaChallengeToken,
        code: cleanCode,
      })
      await finalizeTokens({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      })
    } catch (error) {
      setValidationError(
        getApiErrorMessage(error, "Código de verificação inválido ou expirado.")
      )
    }
  }

  const handleResendMfa = async () => {
    if (!mfaChallengeToken || resendCooldown > 0) return
    setValidationError(null)
    setInfoMessage(null)

    try {
      const res = await resendMfaMutation.mutateAsync({ mfaChallengeToken })
      const nextToken = res.mfaChallengeToken || mfaChallengeToken
      const ttl = res.expiresInSeconds > 0 ? res.expiresInSeconds : 300
      const expiresAtIso = new Date(Date.now() + ttl * 1000).toISOString()

      await setSessionData<MfaChallengeSession>("mfaChallenge", {
        email: email.trim(),
        mfaChallengeToken: nextToken,
        expiresAtIso,
      })

      setMfaChallengeToken(nextToken)
      setMfaExpiresIn(ttl)
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
      setInfoMessage("Um novo código MFA foi enviado para o seu e-mail.")
    } catch (error) {
      setValidationError(
        getApiErrorMessage(error, "Não foi possível reenviar o código MFA.")
      )
    }
  }

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError(null)
    setInfoMessage(null)

    const cleanEmail = email.trim()
    if (!cleanEmail) {
      setValidationError("Informe o e-mail da conta para recuperação.")
      return
    }

    try {
      const res = await forgotPasswordMutation.mutateAsync({ email: cleanEmail })
      setResetCode("")
      setNewPassword("")
      setConfirmPassword("")
      setStep("reset")
      setInfoMessage(
        res?.message ||
          "Se o e-mail estiver cadastrado, enviaremos um código para redefinir sua senha."
      )
    } catch (error) {
      setValidationError(
        getApiErrorMessage(
          error,
          "Erro ao solicitar código de recuperação de senha."
        )
      )
    }
  }

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError(null)
    setInfoMessage(null)

    const cleanEmail = email.trim()
    if (!cleanEmail) {
      setValidationError("Informe o e-mail cadastrado.")
      return
    }
    if (!resetCode.trim()) {
      setValidationError("Informe o código recebido por e-mail.")
      return
    }
    if (newPassword.length < 8) {
      setValidationError("A nova senha deve ter pelo menos 8 caracteres.")
      return
    }
    if (newPassword !== confirmPassword) {
      setValidationError("A confirmação da nova senha não confere.")
      return
    }

    try {
      const res = await resetPasswordMutation.mutateAsync({
        email: cleanEmail,
        code: resetCode.trim(),
        newPassword,
      })
      setPassword("")
      setResetCode("")
      setNewPassword("")
      setConfirmPassword("")
      setStep("credentials")
      setInfoMessage(
        res?.message || "Senha redefinida com sucesso! Entre com sua nova senha."
      )
    } catch (error) {
      setValidationError(
        getApiErrorMessage(
          error,
          "Não foi possível redefinir a senha. Verifique o código informado."
        )
      )
    }
  }

  const goToStep = (nextStep: AuthFlowStep) => {
    setValidationError(null)
    setInfoMessage(null)
    if (nextStep === "credentials") {
      removeSessionData("mfaChallenge")
      setMfaChallengeToken(null)
      setMfaCode("")
    }
    setStep(nextStep)
  }

  const isLoading =
    loginMutation.isPending ||
    verifyMfaMutation.isPending ||
    forgotPasswordMutation.isPending ||
    resetPasswordMutation.isPending ||
    isCompletingAuth

  return {
    step,
    goToStep,
    email,
    setEmail,
    password,
    setPassword,
    mfaCode,
    setMfaCode,
    mfaExpiresIn,
    resendCooldown,
    isResendingMfa: resendMfaMutation.isPending,
    resetCode,
    setResetCode,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    isLoading,
    errorMessage: validationError,
    infoMessage,
    handleCredentialsSubmit,
    handleMfaSubmit,
    handleResendMfa,
    handleForgotSubmit,
    handleResetSubmit,
  }
}
