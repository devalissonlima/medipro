import { Navigate, Outlet } from "react-router-dom"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuthStore } from "@/stores/authStore"
import type { UserRole } from "@/types/auth"

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
  requireWorkspace?: boolean
}

export function ProtectedRoute({
  allowedRoles,
  requireWorkspace = true,
}: ProtectedRouteProps) {
  const {
    isHydrated,
    isBootstrapping,
    isAuthenticated,
    activeTenantId,
    user,
  } = useAuthStore()

  if (!isHydrated || isBootstrapping) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-8 w-44 mx-auto" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-4 w-64 mx-auto" />
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (requireWorkspace && (!activeTenantId || !user)) {
    return <Navigate to="/selecionar-workspace" replace />
  }

  if (allowedRoles && (!user || !allowedRoles.includes(user.role))) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
