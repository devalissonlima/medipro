import * as React from "react"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuthLogic } from "../hooks/useAuthLogic"

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export function LoginForm() {
  const {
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
    isResendingMfa,
    resetCode,
    setResetCode,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    isLoading,
    errorMessage,
    infoMessage,
    handleCredentialsSubmit,
    handleMfaSubmit,
    handleResendMfa,
    handleForgotSubmit,
    handleResetSubmit,
  } = useAuthLogic()

  const [showPassword, setShowPassword] = React.useState(false)

  const headerConfig = {
    credentials: {
      title: "Acesse o MediPro",
      description: "Plataforma B2B de medições, obras e controle operacional.",
    },
    mfa: {
      title: "Verificação em 2 Etapas",
      description: `Digite o código enviado para ${email || "seu e-mail"}.`,
    },
    forgot: {
      title: "Recuperar Senha",
      description: "Informe seu e-mail corporativo para receber o código.",
    },
    reset: {
      title: "Definir Nova Senha",
      description: "Informe o código recebido e crie uma nova senha segura.",
    },
  }[step]

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2 text-center md:text-left">
        {step !== "credentials" && (
          <div className="mx-auto md:mx-0 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/25 mb-2">
            {step === "mfa" ? (
              <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
            ) : (
              <KeyRound className="h-5 w-5" strokeWidth={1.75} />
            )}
          </div>
        )}

        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            {headerConfig.title}
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {headerConfig.description}
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {infoMessage && (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5"
              strokeWidth={1.75}
            />
            <span>{infoMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle
              className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5"
              strokeWidth={1.75}
            />
            <span>{errorMessage}</span>
          </div>
        )}

        {step === "credentials" && (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
              >
                <Mail
                  className="h-3.5 w-3.5 text-muted-foreground"
                  strokeWidth={1.75}
                />
                E-mail corporativo
              </label>
              <Input
                id="login-email"
                type="email"
                inputMode="email"
                placeholder="seu.email@empresa.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                autoComplete="email"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="login-password"
                  className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                >
                  <Lock
                    className="h-3.5 w-3.5 text-muted-foreground"
                    strokeWidth={1.75}
                  />
                  Senha de acesso
                </label>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => goToStep("forgot")}
                  className="min-h-10 md:min-h-0 h-auto p-0 text-xs font-medium text-primary"
                >
                  Esqueci minha senha
                </Button>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="pr-11 md:pr-10"
                  autoComplete="current-password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 md:h-8 md:w-8 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                  aria-label="Mostrar ou ocultar senha"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </Button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full min-h-11 h-11 md:h-10 gap-2"
            >
              {isLoading ? (
                <span>Autenticando...</span>
              ) : (
                <>
                  <span>Entrar na plataforma</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </>
              )}
            </Button>
          </form>
        )}

        {step === "mfa" && (
          <form onSubmit={handleMfaSubmit} className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              <span>Validade do desafio MFA</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  mfaExpiresIn > 30
                    ? "text-foreground"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {formatCountdown(mfaExpiresIn)}
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mfa-code"
                className="text-xs font-semibold text-foreground"
              >
                Código de verificação
              </label>
              <Input
                id="mfa-code"
                type="text"
                inputMode="numeric"
                maxLength={12}
                placeholder="000000"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                disabled={isLoading}
                className="text-center font-mono text-lg tracking-widest tabular-nums"
                autoComplete="one-time-code"
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading || mfaExpiresIn <= 0}
              className="w-full min-h-11 h-11 md:h-10 gap-2"
            >
              {isLoading ? (
                <span>Validando código...</span>
              ) : (
                <>
                  <span>Verificar e acessar</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </>
              )}
            </Button>

            <div className="flex items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => goToStep("credentials")}
                disabled={isLoading}
                className="min-h-10 md:min-h-0 text-xs text-muted-foreground gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                Voltar ao login
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResendMfa}
                disabled={resendCooldown > 0 || isResendingMfa || isLoading}
                className="min-h-10 md:min-h-0 text-xs gap-1.5"
              >
                <RefreshCw
                  strokeWidth={1.75}
                  className={`h-3.5 w-3.5 ${isResendingMfa ? "animate-spin" : ""}`}
                />
                {resendCooldown > 0
                  ? `Reenviar (${resendCooldown}s)`
                  : isResendingMfa
                    ? "Reenviando..."
                    : "Reenviar código"}
              </Button>
            </div>
          </form>
        )}

        {step === "forgot" && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="forgot-email"
                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
              >
                <Mail
                  className="h-3.5 w-3.5 text-muted-foreground"
                  strokeWidth={1.75}
                />
                E-mail da conta
              </label>
              <Input
                id="forgot-email"
                type="email"
                inputMode="email"
                placeholder="seu.email@empresa.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                autoComplete="email"
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full min-h-11 h-11 md:h-10 gap-2"
            >
              {isLoading ? (
                <span>Enviando código...</span>
              ) : (
                <>
                  <span>Enviar código de recuperação</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </>
              )}
            </Button>

            <div className="flex items-center justify-between pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => goToStep("credentials")}
                disabled={isLoading}
                className="min-h-10 md:min-h-0 text-xs text-muted-foreground gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                Voltar
              </Button>
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => goToStep("reset")}
                disabled={isLoading}
                className="min-h-10 md:min-h-0 text-xs text-primary"
              >
                Já tenho o código
              </Button>
            </div>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reset-email"
                className="text-xs font-semibold text-foreground"
              >
                E-mail corporativo
              </label>
              <Input
                id="reset-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-code"
                className="text-xs font-semibold text-foreground"
              >
                Código de recuperação
              </label>
              <Input
                id="reset-code"
                type="text"
                placeholder="Digite o código recebido"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                disabled={isLoading}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-new-password"
                className="text-xs font-semibold text-foreground"
              >
                Nova senha (mínimo 8 caracteres)
              </label>
              <Input
                id="reset-new-password"
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isLoading}
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-confirm-password"
                className="text-xs font-semibold text-foreground"
              >
                Confirmar nova senha
              </label>
              <Input
                id="reset-confirm-password"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isLoading}
                autoComplete="new-password"
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full min-h-11 h-11 md:h-10 gap-2"
            >
              {isLoading ? (
                <span>Redefinindo senha...</span>
              ) : (
                <>
                  <span>Salvar nova senha</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => goToStep("credentials")}
              disabled={isLoading}
              className="min-h-10 md:min-h-0 text-xs text-muted-foreground gap-1.5 w-full"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Voltar para o login
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
