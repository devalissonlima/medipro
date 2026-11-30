import { useCurrentTenant } from "@/hooks/api/useTenancy"
import { useAuthStore } from "@/stores/authStore"

export function usePlanData() {
  const user = useAuthStore((state) => state.user)
  const { data: currentTenant, isLoading } = useCurrentTenant()

  const entitlement = currentTenant?.entitlement ?? null
  const usage = currentTenant?.usage ?? null

  return {
    user,
    isLoading,
    tenantName: currentTenant?.name || user?.companyName || "Workspace",
    tenantType: currentTenant?.tenantType || user?.tenantType || "company",
    entitlement,
    usage,
  }
}
