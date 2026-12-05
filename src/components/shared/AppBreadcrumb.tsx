import { useQueryClient } from "@tanstack/react-query"
import { Link, useLocation } from "react-router-dom"
import { ChevronRight, Home } from "lucide-react"
import { apiQueryKeys } from "@/hooks/api/queryKeys"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/authStore"
import type {
  BudgetDetailResponse,
  BudgetListItemResponse,
  MeasurementDetailResponse,
  MeasurementListItemResponse,
  PagedResult,
  ProjectDetailResponse,
  ProjectFolderResponse,
  ProjectListItemResponse,
} from "@/types/api"

export function AppBreadcrumb() {
  const location = useLocation()
  const pathname = location.pathname
  const queryClient = useQueryClient()
  const tenantId = useAuthStore((s) => s.activeTenantId) || ""

  const findBudgetTitle = (
    budgetId: string
  ): { code?: string; title?: string } | null => {
    if (!tenantId) return null
    const detail = queryClient.getQueryData<BudgetDetailResponse>(
      apiQueryKeys.budgets.detail(tenantId, budgetId)
    )
    if (detail) return { code: detail.code, title: detail.title }

    const lists = queryClient.getQueriesData<
      PagedResult<BudgetListItemResponse>
    >({
      queryKey: apiQueryKeys.budgets.all(tenantId),
    })
    for (const [, pageData] of lists) {
      const hit = pageData?.items?.find((item) => item.id === budgetId)
      if (hit) return { code: hit.code, title: hit.title }
    }
    return null
  }

  const findMeasurementTitle = (measurementId: string): string | null => {
    if (!tenantId) return null
    const detail = queryClient.getQueryData<MeasurementDetailResponse>(
      apiQueryKeys.measurements.detail(tenantId, measurementId)
    )
    if (detail) return detail.title

    const lists = queryClient.getQueriesData<
      PagedResult<MeasurementListItemResponse>
    >({
      queryKey: apiQueryKeys.measurements.all(tenantId),
    })
    for (const [, pageData] of lists) {
      const hit = pageData?.items?.find((item) => item.id === measurementId)
      if (hit) return hit.title
    }
    return null
  }

  const findProjectInfo = (
    projectId: string
  ): {
    title: string
    folderId?: string | null
    folderName?: string | null
  } | null => {
    if (!tenantId) return null
    const detail = queryClient.getQueryData<ProjectDetailResponse>(
      apiQueryKeys.projects.detail(tenantId, projectId)
    )
    if (detail) {
      return {
        title: detail.title,
        folderId: detail.folder?.id ?? null,
        folderName: detail.folder?.name ?? null,
      }
    }

    const lists = queryClient.getQueriesData<
      PagedResult<ProjectListItemResponse>
    >({
      queryKey: apiQueryKeys.projects.all(tenantId),
    })
    for (const [, pageData] of lists) {
      const hit = pageData?.items?.find((item) => item.id === projectId)
      if (hit) {
        return {
          title: hit.title,
          folderId: hit.folderId,
          folderName: hit.folderName,
        }
      }
    }
    return null
  }

  const findFolderName = (folderId: string): string | null => {
    if (!tenantId) return null
    const folders = queryClient.getQueryData<ProjectFolderResponse[]>(
      apiQueryKeys.projects.folders(tenantId)
    )
    return folders?.find((f) => f.id === folderId)?.name ?? null
  }

  if (pathname === "/") {
    return (
      <nav
        aria-label="Breadcrumb"
        className="flex items-center text-xs text-muted-foreground font-medium"
      >
        <span className="flex items-center gap-1.5 text-foreground font-semibold">
          <Home className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
          <span>Início</span>
        </span>
      </nav>
    )
  }

  const segments = pathname.split("/").filter(Boolean)
  const items: { label: string; href?: string; isCurrent?: boolean }[] = []

  const first = segments[0]

  if (first === "selecionar-workspace") {
    items.push({ label: "Selecionar Workspace", isCurrent: true })
  } else if (first === "dashboard") {
    items.push({ label: "Dashboard", isCurrent: true })
  } else if (first === "equipe") {
    items.push({ label: "Minha Equipe", isCurrent: true })
  } else if (first === "servicos") {
    items.push({ label: "Serviços", isCurrent: true })
  } else if (first === "clientes") {
    items.push({ label: "Meus Clientes", isCurrent: true })
  } else if (first === "plano") {
    items.push({ label: "Meu Plano", isCurrent: true })
  } else if (first === "configuracoes") {
    items.push({ label: "Configurações", isCurrent: true })
  } else if (
    first === "perfil" ||
    first === "usuario" ||
    first === "minha-conta"
  ) {
    items.push({ label: "Minha Conta", isCurrent: true })
  } else if (first === "orcamentos") {
    items.push({
      label: "Orçamentos",
      href: segments.length > 1 ? "/orcamentos" : undefined,
      isCurrent: segments.length === 1,
    })

    if (segments[1] === "novo") {
      items.push({ label: "Novo Orçamento", isCurrent: true })
    } else if (segments[1] && segments[2] === "editar") {
      const budget = findBudgetTitle(segments[1])
      items.push({
        label: budget?.code || "Orçamento",
        href: `/orcamentos/${segments[1]}`,
      })
      items.push({ label: "Editar", isCurrent: true })
    } else if (segments[1]) {
      const budget = findBudgetTitle(segments[1])
      items.push({
        label: budget
          ? `${budget.code || ""} ${budget.title ? `— ${budget.title}` : ""}`.trim()
          : "Proposta",
        isCurrent: true,
      })
    }
  } else if (first === "medicoes") {
    items.push({
      label: "Medições",
      href: segments.length > 1 ? "/medicoes" : undefined,
      isCurrent: segments.length === 1,
    })

    if (segments[1] === "nova") {
      items.push({ label: "Nova Medição", isCurrent: true })
    } else if (segments[1] === "editar" && segments[2]) {
      const title = findMeasurementTitle(segments[2])
      items.push({ label: "Editar" })
      items.push({
        label: title || "Medição",
        isCurrent: true,
      })
    } else if (segments[1]) {
      const title = findMeasurementTitle(segments[1])
      items.push({
        label: title || "Detalhes",
        isCurrent: true,
      })
    }
  } else if (first === "projetos") {
    items.push({
      label: "Projetos",
      href: segments.length > 1 ? "/projetos" : undefined,
      isCurrent: segments.length === 1,
    })

    if (segments[1] === "novo") {
      items.push({ label: "Novo Projeto", isCurrent: true })
    } else if (segments.length === 2) {
      const folderName = findFolderName(segments[1])
      const project = findProjectInfo(segments[1])
      items.push({
        label: folderName || project?.title || "Pasta",
        isCurrent: true,
      })
    } else if (segments.length === 3) {
      const project = findProjectInfo(segments[1])
      if (project?.folderId) {
        const folderName =
          project.folderName || findFolderName(project.folderId)
        if (folderName) {
          items.push({
            label: folderName,
            href: `/projetos/${project.folderId}`,
          })
        }
      }

      items.push({
        label: project?.title || "Obra",
        isCurrent: true,
      })
    } else if (segments.length >= 4) {
      const folderId = segments[1]
      const projectId = segments[2]
      const folderName = findFolderName(folderId)
      const project = findProjectInfo(projectId)

      items.push({
        label: folderName || project?.folderName || "Pasta",
        href: `/projetos/${folderId}`,
      })

      items.push({
        label: project?.title || "Obra",
        isCurrent: true,
      })
    }
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium overflow-x-auto py-1"
    >
      <Link
        to="/"
        aria-label="Ir para o Início"
        className="text-muted-foreground hover:text-primary transition-colors shrink-0"
      >
        <Home className="h-3.5 w-3.5" strokeWidth={1.75} />
      </Link>
      {items.map((item, index) => {
        const isLast = index === items.length - 1
        const isCodeOnly = /^(ORC|MED|PRJ)-/i.test(item.label)

        return (
          <div key={index} className="flex items-center gap-1.5 shrink-0">
            <ChevronRight
              className="h-3 w-3 text-muted-foreground/60 shrink-0"
              strokeWidth={1.75}
            />
            {item.href && !isLast ? (
              <Link
                to={item.href}
                className={cn(
                  "hover:text-foreground transition-colors truncate max-w-[150px] sm:max-w-[200px]",
                  isCodeOnly && "font-mono"
                )}
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={cn(
                  "truncate max-w-[160px] sm:max-w-[280px]",
                  isLast
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground",
                  isCodeOnly && "font-mono"
                )}
              >
                {item.label}
              </span>
            )}
          </div>
        )
      })}
    </nav>
  )
}
