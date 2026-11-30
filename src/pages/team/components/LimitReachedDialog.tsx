import { ArrowUpRight, ShieldAlert, Zap } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface LimitReachedDialogProps {
  open: boolean
  planName: string
  maxLicenses: number
  onClose: () => void
}

export function LimitReachedDialog({
  open,
  planName,
  maxLicenses,
  onClose,
}: LimitReachedDialogProps) {
  const navigate = useNavigate()

  const handleGoToPlan = () => {
    onClose()
    navigate("/plano")
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <DialogContent onClose={onClose} className="max-w-md">
        <DialogHeader>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 mb-2">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <DialogTitle className="text-rose-950">
            Limite de Licenças Atingido
          </DialogTitle>
          <DialogDescription className="text-slate-600 leading-relaxed">
            O seu <strong>{planName}</strong> permite até{" "}
            <strong>{maxLicenses} usuários</strong> ativos ou com convite pendente.
            Inative ou revogue um acesso existente para liberar uma vaga.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-bold text-amber-950">
            <Zap className="h-4 w-4 text-amber-600" />
            Precisa cadastrar mais Supervisores ou Membros?
          </div>
          <p className="text-amber-800 leading-relaxed">
            Verifique as cotas atuais e detalhes da sua assinatura na página{" "}
            <strong>Meu Plano</strong>.
          </p>
        </div>

        <DialogFooter className="mt-4 gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="text-xs"
          >
            Voltar
          </Button>
          <Button
            type="button"
            onClick={handleGoToPlan}
            className="bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold gap-1.5 shadow-xs"
          >
            <span>Ver Meu Plano</span>
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
