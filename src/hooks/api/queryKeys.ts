export const apiQueryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  tenancy: {
    workspaces: ["tenancy", "workspaces"] as const,
    current: (tenantId: string) => ["tenancy", tenantId, "current"] as const,
    members: (tenantId: string, params?: unknown) =>
      ["tenancy", tenantId, "members", params ?? {}] as const,
    activityEvents: (tenantId: string, params?: unknown) =>
      ["tenancy", tenantId, "activity-events", params ?? {}] as const,
    recentAccesses: (tenantId: string, params?: unknown) =>
      ["tenancy", tenantId, "recent-accesses", params ?? {}] as const,
  },
  clients: {
    all: (tenantId: string) => ["clients", tenantId] as const,
    list: (tenantId: string, params?: unknown) =>
      ["clients", tenantId, "list", params ?? {}] as const,
    detail: (tenantId: string, id: string) =>
      ["clients", tenantId, "detail", id] as const,
  },
  catalog: {
    units: ["catalog", "units"] as const,
    all: (tenantId: string) => ["catalog", tenantId] as const,
    items: (tenantId: string, params?: unknown) =>
      ["catalog", tenantId, "items", params ?? {}] as const,
    detail: (tenantId: string, id: string) =>
      ["catalog", tenantId, "detail", id] as const,
    myItems: (tenantId: string) =>
      ["catalog", tenantId, "members", "me"] as const,
    memberItems: (tenantId: string, membershipId: string) =>
      ["catalog", tenantId, "members", membershipId] as const,
  },
  budgets: {
    all: (tenantId: string) => ["budgets", tenantId] as const,
    list: (tenantId: string, params?: unknown) =>
      ["budgets", tenantId, "list", params ?? {}] as const,
    detail: (tenantId: string, id: string) =>
      ["budgets", tenantId, "detail", id] as const,
    publicProposal: (token: string) =>
      ["public", "budgets", token] as const,
  },
  projects: {
    all: (tenantId: string) => ["projects", tenantId] as const,
    folders: (tenantId: string) =>
      ["projects", tenantId, "folders"] as const,
    list: (tenantId: string, params?: unknown) =>
      ["projects", tenantId, "list", params ?? {}] as const,
    detail: (tenantId: string, id: string) =>
      ["projects", tenantId, "detail", id] as const,
  },
  measurements: {
    all: (tenantId: string) => ["measurements", tenantId] as const,
    list: (tenantId: string, params?: unknown) =>
      ["measurements", tenantId, "list", params ?? {}] as const,
    detail: (tenantId: string, id: string) =>
      ["measurements", tenantId, "detail", id] as const,
  },
}
