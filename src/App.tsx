import { HashRouter, Routes, Route, Navigate } from "react-router-dom"
import { ProtectedRoute } from "@/layouts/ProtectedRoute"
import { AppLayout } from "@/layouts/AppLayout"
import { LoginPage } from "@/pages/auth/LoginPage"
import { InviteAcceptPage } from "@/pages/auth/InviteAcceptPage"
import { WorkspaceSelectorPage } from "@/pages/auth/WorkspaceSelectorPage"
import { HomePage } from "@/pages/home/HomePage"
import { ServicesPage } from "@/pages/services/ServicesPage"
import { MeasurementsPage } from "@/pages/measurements/MeasurementsPage"
import { NewMeasurementPage } from "@/pages/measurements/NewMeasurementPage"
import { MeasurementDetailPage } from "@/pages/measurements/MeasurementDetailPage"
import { DashboardPage } from "@/pages/dashboard/DashboardPage"
import { ProjectsPage } from "@/pages/projects/ProjectsPage"
import { NewProjectPage } from "@/pages/projects/NewProjectPage"
import { ProjectDetailPage } from "@/pages/projects/ProjectDetailPage"
import { ClientsPage } from "@/pages/clients/ClientsPage"
import { PlanPage } from "@/pages/plan/PlanPage"
import { ProfilePage } from "@/pages/profile/ProfilePage"
import { SettingsPage } from "@/pages/settings/SettingsPage"
import { BudgetsPage } from "@/pages/budgets/BudgetsPage"
import { BudgetFormPage } from "@/pages/budgets/BudgetFormPage"
import { BudgetDetailPage } from "@/pages/budgets/BudgetDetailPage"
import { PublicBudgetPage } from "@/pages/budgets/PublicBudgetPage"
import { TeamPage } from "@/pages/team/TeamPage"
import { Toaster } from "@/components/ui/toaster"
import { NavigationHistoryTracker } from "@/components/shared/NavigationHistoryTracker"
import { useAuthStore } from "@/stores/authStore"

function ServicesRouteGate() {
  const user = useAuthStore((state) => state.user)
  if (user?.role === "MANAGER") {
    return <Navigate to="/configuracoes?tab=catalog" replace />
  }
  return <ServicesPage />
}

export default function App() {
  return (
    <HashRouter>
      <NavigationHistoryTracker />
      <Routes>
        {/* Rotas Públicas */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/convite/:token" element={<InviteAcceptPage />} />
        <Route path="/public/budgets/:token" element={<PublicBudgetPage />} />
        <Route path="/proposta/:token" element={<PublicBudgetPage />} />

        {/* Seleção de Workspace (autenticado, antes de exigir activeTenantId) */}
        <Route element={<ProtectedRoute requireWorkspace={false} />}>
          <Route path="/selecionar-workspace" element={<WorkspaceSelectorPage />} />
        </Route>

        {/* Rotas Protegidas dentro do AppLayout */}
        <Route element={<ProtectedRoute requireWorkspace />}>
          <Route element={<AppLayout />}>
            {/* Rotas comuns a todos os perfis autenticados */}
            <Route path="/" element={<HomePage />} />
            <Route path="/perfil" element={<ProfilePage />} />
            <Route path="/minha-conta" element={<ProfilePage />} />
            <Route path="/usuario" element={<Navigate to="/perfil" replace />} />

            {/* Dashboard Geral: MANAGER, SOLO e MASTER */}
            <Route element={<ProtectedRoute allowedRoles={["MASTER", "MANAGER", "SOLO"]} />}>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Route>

            {/* Serviços e Medições (Lista): Todos os perfis com regras internas */}
            <Route
              element={
                <ProtectedRoute
                  allowedRoles={["MASTER", "MANAGER", "PROJECT_SUPERVISOR", "MEMBER", "SOLO"]}
                />
              }
            >
              <Route path="/servicos" element={<ServicesRouteGate />} />
              <Route path="/medicoes" element={<MeasurementsPage />} />
              <Route path="/medicoes/nova" element={<NewMeasurementPage />} />
              <Route path="/medicoes/editar/:id" element={<NewMeasurementPage />} />
            </Route>

            {/* Visualização de Detalhes da Medição (Deep-linking disponível para todos os perfis autenticados) */}
            <Route path="/medicoes/:id" element={<MeasurementDetailPage />} />

            {/* Projetos: Listagem, Novo Projeto, e Sub-rotas Deep Linked */}
            <Route
              element={
                <ProtectedRoute
                  allowedRoles={["MASTER", "MANAGER", "PROJECT_SUPERVISOR", "MEMBER", "SOLO"]}
                />
              }
            >
              <Route path="/projetos" element={<ProjectsPage />} />
              <Route path="/projetos/novo" element={<NewProjectPage />} />
              <Route path="/projetos/:folderId" element={<ProjectsPage />} />

              {/* Rotas de Projeto Solto (Raiz) */}
              <Route path="/projetos/:id/visao-geral" element={<Navigate to="../dashboard" replace />} />
              <Route path="/projetos/:id/dashboard" element={<ProjectDetailPage />} />
              <Route path="/projetos/:id/medicoes" element={<ProjectDetailPage />} />
              <Route path="/projetos/:id/orcamentos" element={<ProjectDetailPage />} />
              <Route path="/projetos/:id/equipe" element={<ProjectDetailPage />} />

              {/* Rotas de Projeto dentro de Pasta: /projetos/:folderId/:id/* */}
              <Route path="/projetos/:folderId/:id" element={<Navigate to="dashboard" replace />} />
              <Route path="/projetos/:folderId/:id/visao-geral" element={<Navigate to="../dashboard" replace />} />
              <Route path="/projetos/:folderId/:id/dashboard" element={<ProjectDetailPage />} />
              <Route path="/projetos/:folderId/:id/medicoes" element={<ProjectDetailPage />} />
              <Route path="/projetos/:folderId/:id/orcamentos" element={<ProjectDetailPage />} />
              <Route path="/projetos/:folderId/:id/equipe" element={<ProjectDetailPage />} />
            </Route>

            {/* Orçamentos: MANAGER, PROJECT_SUPERVISOR, SOLO e MASTER */}
            <Route
              element={
                <ProtectedRoute
                  allowedRoles={["MASTER", "MANAGER", "PROJECT_SUPERVISOR", "SOLO"]}
                />
              }
            >
              <Route path="/orcamentos" element={<BudgetsPage />} />
              <Route path="/orcamentos/novo" element={<BudgetFormPage />} />
              <Route path="/orcamentos/:id" element={<BudgetDetailPage />} />
              <Route path="/orcamentos/:id/editar" element={<BudgetFormPage />} />
            </Route>

            {/* Clientes: Apenas liderança e Solo (MEMBER visualiza apenas o cliente dentro dos projetos alocados) */}
            <Route
              element={
                <ProtectedRoute
                  allowedRoles={["MASTER", "MANAGER", "PROJECT_SUPERVISOR", "SOLO"]}
                />
              }
            >
              <Route path="/clientes" element={<ClientsPage />} />
            </Route>

            {/* Minha Equipe: Exclusivo Empresa (MANAGER e MASTER) */}
            <Route element={<ProtectedRoute allowedRoles={["MASTER", "MANAGER"]} />}>
              <Route path="/equipe" element={<TeamPage />} />
            </Route>

            {/* Meu Plano: MANAGER, SOLO e MASTER */}
            <Route element={<ProtectedRoute allowedRoles={["MASTER", "MANAGER", "SOLO"]} />}>
              <Route path="/plano" element={<PlanPage />} />
            </Route>

            {/* Configurações da Empresa / Identidade: MANAGER, SOLO e MASTER */}
            <Route element={<ProtectedRoute allowedRoles={["MASTER", "MANAGER", "SOLO"]} />}>
              <Route path="/configuracoes" element={<SettingsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback de rotas desconhecidas ou legadas */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </HashRouter>
  )
}
