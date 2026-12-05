import React from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowRight,
  CreditCard,
  FolderKanban,
  Layers,
  LayoutDashboard,
  PlusCircle,
  Ruler,
  User as UserIcon,
  UserCheck,
  type LucideIcon,
} from "lucide-react"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import { useAuthStore } from "@/stores/authStore"

interface QuickShortcutsProps {
  pendingCount?: number
}

interface ShortcutConfig {
  id: string
  title: string
  description: string
  icon: LucideIcon
  route: string
  isPrimary: boolean
  badge: string | null
}

export const QuickShortcuts: React.FC<QuickShortcutsProps> = ({
  pendingCount = 0,
}) => {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const getShortcutsByRole = (): ShortcutConfig[] => {
    switch (user?.role) {
      case "MANAGER":
      case "MASTER":
        return [
          {
            id: "dashboard",
            title: "Dashboard Geral",
            description: "Audite medições, filtre por projeto e aprove pagamentos",
            icon: LayoutDashboard,
            route: "/dashboard",
            isPrimary: true,
            badge: pendingCount > 0 ? `${pendingCount} aguardando` : null,
          },
          {
            id: "projetos",
            title: "Projetos & Obras",
            description: "Gerencie obras, equipes alocadas e medições isoladas",
            icon: FolderKanban,
            route: "/projetos",
            isPrimary: false,
            badge: null,
          },
          {
            id: "clientes",
            title: "Meus Clientes",
            description: "Acesse o mini CRM de construtoras e arquitetos",
            icon: UserCheck,
            route: "/clientes",
            isPrimary: false,
            badge: null,
          },
          {
            id: "plano",
            title: "Meu Plano",
            description: "Acompanhe licenças por obra e faturamento da empresa",
            icon: CreditCard,
            route: "/plano",
            isPrimary: false,
            badge: null,
          },
        ]

      case "PROJECT_SUPERVISOR":
        return [
          {
            id: "projetos",
            title: "Projetos & Obras",
            description: "Gerencie medições, aprovações e membros das suas obras",
            icon: FolderKanban,
            route: "/projetos",
            isPrimary: true,
            badge: pendingCount > 0 ? `${pendingCount} pendentes` : null,
          },
          {
            id: "nova-medicao",
            title: "Nova Medição",
            description: "Lance uma medição vinculada diretamente a um projeto",
            icon: PlusCircle,
            route: "/medicoes/nova",
            isPrimary: false,
            badge: null,
          },
          {
            id: "clientes",
            title: "Meus Clientes",
            description: "Consulte contatos e histórico de clientes das obras",
            icon: UserCheck,
            route: "/clientes",
            isPrimary: false,
            badge: null,
          },
          {
            id: "perfil",
            title: "Minha Conta",
            description: "Visualize seus dados de acesso e aparência da conta",
            icon: UserIcon,
            route: "/perfil",
            isPrimary: false,
            badge: null,
          },
        ]

      case "MEMBER":
        return [
          {
            id: "nova-medicao",
            title: "Nova Medição",
            description: "Envie os serviços executados vinculados ao projeto",
            icon: PlusCircle,
            route: "/medicoes/nova",
            isPrimary: true,
            badge: null,
          },
          {
            id: "projetos",
            title: "Meus Projetos",
            description: "Consulte as obras onde você está alocado trabalhando",
            icon: FolderKanban,
            route: "/projetos",
            isPrimary: false,
            badge: null,
          },
          {
            id: "medicoes",
            title: "Minhas Medições",
            description: "Acompanhe aprovações e ajustes solicitados em campo",
            icon: Ruler,
            route: "/medicoes",
            isPrimary: false,
            badge: null,
          },
          {
            id: "servicos",
            title: "Tabela de Serviços",
            description: "Consulte os valores unitários vigentes por serviço",
            icon: Layers,
            route: "/servicos",
            isPrimary: false,
            badge: null,
          },
        ]

      case "SOLO":
      default:
        return [
          {
            id: "nova-medicao",
            title: "Nova Medição",
            description: "Crie uma nova medição ou orçamento para seus clientes",
            icon: PlusCircle,
            route: "/medicoes/nova",
            isPrimary: true,
            badge: null,
          },
          {
            id: "projetos",
            title: "Projetos & Obras",
            description: "Organize suas obras e medições por projeto",
            icon: FolderKanban,
            route: "/projetos",
            isPrimary: false,
            badge: null,
          },
          {
            id: "servicos",
            title: "Tabela de Serviços",
            description: "Gerencie seus preços por m², metro linear e unidade",
            icon: Layers,
            route: "/servicos",
            isPrimary: false,
            badge: null,
          },
          {
            id: "clientes",
            title: "Meus Clientes",
            description: "Acesse o mini CRM e histórico completo de orçamentos",
            icon: UserCheck,
            route: "/clientes",
            isPrimary: false,
            badge: null,
          },
        ]
    }
  }

  const shortcuts = getShortcutsByRole()

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Ações Rápidas
        </h2>
        <span className="text-xs text-muted-foreground">
          Acesso direto com 1 clique
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-4">
        {shortcuts.map((shortcut) => {
          const Icon = shortcut.icon
          return (
            <Button
              key={shortcut.id}
              type="button"
              variant="unstyled"
              size="auto"
              onClick={() => navigate(shortcut.route)}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border p-3.5 md:p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                shortcut.isPrimary
                  ? "border-primary/40 bg-gradient-to-br from-primary/10 via-primary/5 to-card shadow-card hover:border-primary"
                  : "border-border bg-card shadow-card hover:border-primary/40"
              }`}
            >
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
                      shortcut.isPrimary
                        ? "bg-primary text-primary-foreground border-primary/20 shadow-2xs"
                        : "bg-primary/10 text-primary border-primary/20"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </div>
                  {shortcut.badge && (
                    <StatusBadge
                      status="pending"
                      label={shortcut.badge}
                      size="sm"
                    />
                  )}
                </div>

                <div>
                  <h3 className="font-display text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                    {shortcut.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
                    {shortcut.description}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border/50 w-full flex items-center justify-between text-xs font-semibold text-primary">
                <span>Acessar</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                  strokeWidth={1.75}
                />
              </div>
            </Button>
          )
        })}
      </div>
    </div>
  )
}
