import {
  AlertCircle,
  HardHat,
  KeyRound,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react"
import { ResponsiveModal } from "@/components/shared/ResponsiveModal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  TEAM_ACCOUNT_TYPE_CONFIG,
  TEAM_ACCOUNT_TYPE_OPTIONS,
  type TeamMember,
  type TeamRole,
} from "@/types/team"
import { useMemberForm } from "../hooks/useMemberForm"

interface InviteMemberModalProps {
  open: boolean
  editingMember: TeamMember | null
  onClose: () => void
}

export function InviteMemberModal({
  open,
  editingMember,
  onClose,
}: InviteMemberModalProps) {
  const {
    isEditing,
    isSubmitting,
    name,
    setName,
    email,
    setEmail,
    accountType,
    setAccountType,
    phone,
    setPhone,
    specialty,
    setSpecialty,
    baseRate,
    setBaseRate,
    errors,
    setErrors,
    handleSubmit,
  } = useMemberForm({ open, editingMember, onClose })

  const roleOptions: TeamRole[] = isEditing
    ? ["MANAGER", "PROJECT_SUPERVISOR", "MEMBER"]
    : TEAM_ACCOUNT_TYPE_OPTIONS

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(next) => (!next ? onClose() : undefined)}
      maxWidthClassName="md:max-w-xl"
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
          <UserPlus className="h-5 w-5" />
        </div>
      }
      title={isEditing ? "Editar Membro da Equipe" : "Cadastrar Novo Membro"}
      description={
        isEditing
          ? "Atualize os dados cadastrais, especialidade ou papel do membro."
          : "Crie o vínculo de um Supervisor ou Membro conforme as licenças do plano."
      }
      asForm
      onSubmit={handleSubmit}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-xs md:h-10"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="text-xs font-semibold md:h-10 px-5 gap-1.5"
          >
            <UserPlus className="h-4 w-4" />
            <span>
              {isSubmitting
                ? "Salvando..."
                : isEditing
                  ? "Salvar Alterações"
                  : "Cadastrar Membro"}
            </span>
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {errors.form && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errors.form}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="member-name"
            className="text-xs font-semibold text-slate-700"
          >
            Nome Completo <span className="text-rose-500">*</span>
          </label>
          <Input
            id="member-name"
            autoComplete="name"
            placeholder="Ex: Carlos Eduardo da Silva"
            value={name}
            disabled={isSubmitting}
            onChange={(e) => {
              setName(e.target.value)
              if (errors.name) setErrors((prev) => ({ ...prev, name: "" }))
            }}
            className={`md:h-10 md:text-xs ${
              errors.name ? "border-rose-400 focus-visible:ring-rose-400" : ""
            }`}
            autoFocus
          />
          {errors.name && (
            <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.name}</span>
            </p>
          )}
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-700 block">
            Tipo de Conta <span className="text-rose-500">*</span>
          </span>
          <div
            className={`grid grid-cols-1 ${
              roleOptions.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"
            } gap-2.5`}
          >
            {roleOptions.map((option) => {
              const config = TEAM_ACCOUNT_TYPE_CONFIG[option]
              const isSelected = accountType === option
              const isSupervisor = option === "PROJECT_SUPERVISOR"
              return (
                <Button
                  key={option}
                  type="button"
                  variant="unstyled"
                  size="auto"
                  disabled={isSubmitting}
                  onClick={() => setAccountType(option)}
                  className={`flex min-h-11 flex-col items-start text-left rounded-xl border p-3 transition-all ${
                    isSelected
                      ? "border-slate-900 bg-slate-900/5 ring-2 ring-amber-400/50 shadow-2xs"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <div className="flex items-center gap-1.5">
                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-lg ${
                          isSupervisor
                            ? "bg-indigo-100 text-indigo-700"
                            : option === "MANAGER"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-sky-100 text-sky-700"
                        }`}
                      >
                        {isSupervisor ? (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        ) : (
                          <HardHat className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <span className="text-xs font-bold text-slate-900">
                        {config.label}
                      </span>
                    </div>

                    <span
                      className={`h-3 w-3 rounded-full border-2 ${
                        isSelected
                          ? "border-amber-600 bg-amber-500"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>
                  <p className="text-[11px] md:text-[10px] text-slate-500 leading-relaxed font-normal whitespace-normal">
                    {config.shortDescription}
                  </p>
                </Button>
              )
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="member-email"
            className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <Mail className="h-3.5 w-3.5 text-slate-400" />
            <span>E-mail de Acesso</span>
            <span className="text-rose-500">*</span>
          </label>
          <Input
            id="member-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="colaborador@empresa.com.br"
            value={email}
            disabled={isSubmitting}
            onChange={(e) => {
              setEmail(e.target.value)
              if (errors.email) setErrors((prev) => ({ ...prev, email: "" }))
            }}
            className={`md:h-10 md:text-xs ${
              errors.email ? "border-rose-400 focus-visible:ring-rose-400" : ""
            }`}
          />
          {errors.email && (
            <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-2.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 block">
              Telefone
            </label>
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(11) 99999-9999"
              maxLength={15}
              value={phone}
              disabled={isSubmitting}
              onChange={(e) => setPhone(e.target.value)}
              className={`md:h-9 md:text-xs ${
                errors.phone
                  ? "border-rose-400 focus-visible:ring-rose-400"
                  : ""
              }`}
            />
            {errors.phone && (
              <p className="text-[11px] text-rose-600 font-medium">
                {errors.phone}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 block">
              Especialidade
            </label>
            <Input
              placeholder="Ex: Revestimentos"
              value={specialty}
              disabled={isSubmitting}
              onChange={(e) => setSpecialty(e.target.value)}
              className="md:h-9 md:text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 block">
              Valor Base (R$)
            </label>
            <Input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="Opcional"
              value={baseRate}
              disabled={isSubmitting}
              onChange={(e) => setBaseRate(e.target.value)}
              className="md:h-9 md:text-xs font-mono"
            />
          </div>
        </div>

        {!isEditing && (
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
            <KeyRound className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold block">
                Vínculo com Controle de Licenças
              </span>
              <p className="text-[11px] text-amber-900 leading-relaxed">
                O usuário entra na listagem como <strong>Convite Enviado</strong>{" "}
                e passa a ocupar uma vaga ativa do plano.
              </p>
            </div>
          </div>
        )}
      </div>
    </ResponsiveModal>
  )
}
