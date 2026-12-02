import type { UserRole } from "./auth"
import type { CatalogItemType } from "./catalog"
import type { ClientType } from "./client"
import type { BudgetStatus, BudgetType } from "./budget"
import type { AuditStatus, ExceededReason, MeasurementStatus } from "./measurement"
import type { BillingCondition, ProjectStatus } from "./project"

export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

// ==========================================
// 1. Identity API (authentication-api)
// ==========================================

export interface RegisterRequest {
  appCode: string
  email: string
  fullName: string
  phone?: string | null
  password: string
}

export interface RegisterResponse {
  userId: string
  email: string
  fullName: string
  phone: string | null
  appCode: string
  defaultTenantId: string | null
  mfaEnabled: boolean
  createdAt: string
}

export interface LoginRequest {
  appCode: string
  email: string
  password: string
}

export interface LoginResponse {
  requiresMfa: boolean
  mfaChallengeToken: string | null
  expiresInSeconds: number
  accessToken: string | null
  refreshToken: string | null
  tokenType: string | null
}

export interface MfaVerifyRequest {
  mfaChallengeToken: string
  code: string
}

export interface MfaResendRequest {
  mfaChallengeToken: string
}

export interface TokenResponse {
  accessToken: string
  expiresInSeconds: number
  refreshToken: string
  tokenType: string
}

export interface LogoutRequest {
  refreshToken?: string | null
  revokeAllSessions?: boolean
}

export interface LogoutResponse {
  message: string
  revokedSessionsCount: number
}

export interface ForgotPasswordRequest {
  appCode: string
  email: string
}

export interface ResetPasswordRequest {
  appCode: string
  email: string
  code: string
  newPassword: string
}

export interface MessageResponse {
  message: string
}

export interface UpdateMfaRequest {
  mfaEnabled: boolean
  currentPassword: string
  verificationCode?: string | null
}

export interface UpdateMfaResponse {
  mfaEnabled: boolean
  message: string
}

export interface UserApplicationAccessResponse {
  applicationId: string
  appCode: string
  appName: string
  defaultTenantId: string | null
  status: string
  lastAccessAt: string | null
}

export interface UserProfileResponse {
  id: string
  email: string
  fullName: string
  phone: string | null
  globalRole: string | null
  isMaster: boolean
  mfaEnabled: boolean
  emailVerified: boolean
  status: string
  lastLoginAt: string | null
  createdAt: string
  applications: UserApplicationAccessResponse[]
}

export interface MfaChallengeSession {
  email: string
  mfaChallengeToken: string
  expiresAtIso: string
}

// ==========================================
// 2. Tenancy & Context (medipro-api)
// ==========================================

export interface CurrentUserContextResponse {
  isAuthenticated: boolean
  identityUserId: string | null
  email: string | null
  globalRole: string | null
  isMaster: boolean
  tenantId: string | null
  membershipId: string | null
  tenantRole: Exclude<UserRole, "MASTER"> | null
}

export interface WorkspaceSummaryResponse {
  tenantId: string
  name: string
  slug: string
  tenantType: "company" | "solo"
  status: "active" | "suspended" | "cancelled"
  companyName: string | null
  logoUrl: string | null
  primaryColor: string | null
  membershipId: string | null
  effectiveRole: UserRole
  planCode: string | null
  planName: string | null
}

export interface TenantSettingsResponse {
  tenantId: string
  companyName: string
  legalName: string | null
  documentNumber: string | null
  phone: string | null
  whatsapp: string | null
  email: string | null
  address: string | null
  logoUrl: string | null
  logoStorageKey: string | null
  signatureUrl: string | null
  signatureStorageKey: string | null
  signerName: string | null
  signerRole: string | null
  hasValidSignature: boolean
  primaryColor: string
  defaultTerms: string | null
  elasticLockTolerancePercentage: number
  requireMeasurementEvidence: boolean
  updatedAt: string
}

export interface TenantEntitlementResponse {
  externalLicenseId: string | null
  planCode: string
  planName: string
  maxTeamLicenses: number
  maxActiveProjects: number
  maxMembersPerProject: number
  status: string
  validUntil: string | null
  syncedAt: string
}

export interface TenantUsageResponse {
  activeProjectsCount: number
  occupiedTeamSeatsCount: number
  availableTeamSeats: number
  activeMembersCount: number
  invitedMembersCount: number
  inactiveMembersCount: number
}

export interface CurrentTenantResponse {
  id: string
  name: string
  slug: string
  tenantType: "company" | "solo"
  status: string
  createdAt: string
  updatedAt: string
  settings: TenantSettingsResponse | null
  entitlement: TenantEntitlementResponse | null
  usage: TenantUsageResponse | null
}

export interface UpdateCurrentTenantRequest {
  name: string
}

export interface UpdateTenantSettingsRequest {
  companyName: string
  legalName?: string | null
  documentNumber?: string | null
  phone?: string | null
  whatsapp?: string | null
  email?: string | null
  address?: string | null
  logoUrl?: string | null
  logoStorageKey?: string | null
  signatureUrl?: string | null
  signatureStorageKey?: string | null
  signerName?: string | null
  signerRole?: string | null
  primaryColor?: string | null
  defaultTerms?: string | null
  elasticLockTolerancePercentage?: number | null
  requireMeasurementEvidence?: boolean | null
}

export type ApiTeamMemberStatus = "invite_sent" | "active" | "inactive" | "revoked"

export interface GetTenantMembersQuery {
  search?: string
  role?: string
  status?: string
  page?: number
  pageSize?: number
}

export interface TenantMemberResponse {
  id: string
  identityUserId: string | null
  role: Exclude<UserRole, "MASTER">
  status: ApiTeamMemberStatus
  displayName: string
  email: string
  phone: string | null
  avatarUrl: string | null
  specialty: string | null
  baseRate: number | null
  signatureUrl: string | null
  signatureStorageKey: string | null
  signatureName: string | null
  hasValidSignature: boolean
  invitedAt: string | null
  joinedAt: string | null
  lastActiveAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateTenantMemberRequest {
  identityUserId?: string | null
  role: "MANAGER" | "PROJECT_SUPERVISOR" | "MEMBER"
  status?: "invite_sent" | "active" | null
  displayName: string
  email: string
  phone?: string | null
  avatarUrl?: string | null
  specialty?: string | null
  baseRate?: number | null
  signatureUrl?: string | null
  signatureStorageKey?: string | null
  signatureName?: string | null
}

export interface UpdateTenantMemberRequest {
  identityUserId?: string | null
  role: Exclude<UserRole, "MASTER">
  displayName: string
  email: string
  phone?: string | null
  avatarUrl?: string | null
  specialty?: string | null
  baseRate?: number | null
  signatureUrl?: string | null
  signatureStorageKey?: string | null
  signatureName?: string | null
}

export interface UpdateTenantMemberStatusRequest {
  status: ApiTeamMemberStatus
}

export interface PublicTeamInvitationResponse {
  companyName: string
  role: Exclude<UserRole, "MASTER" | "SOLO">
  roleLabel: string
  invitedName: string
  invitedEmail: string
  expiresAt: string
  status: string
}

export interface AcceptTeamInvitationResponse {
  tenantId: string
  membershipId: string
  role: Exclude<UserRole, "MASTER">
  companyName: string
}

export interface ResendTeamInvitationResponse {
  membershipId: string
  invitationId: string
  expiresAt: string
  resendCount: number
}

export interface GetActivityEventsQuery {
  eventType?: string
  unreadOnly?: boolean
  page?: number
  pageSize?: number
}

export interface ActivityEventResponse {
  id: string
  actorMembershipId: string | null
  actorName: string
  eventType: string
  targetEntityType: string | null
  targetEntityId: string | null
  targetTitle: string
  amount: number | null
  reason: string | null
  targetRoute: string
  isRead: boolean
  occurredAt: string
}

export interface GetRecentAccessesQuery {
  entityType?: "project" | "measurement"
  limit?: number
}

export interface RecordRecentAccessRequest {
  entityType: "project" | "measurement"
  entityId: string
}

export interface MemberRecentAccessResponse {
  id: string
  entityType: "project" | "measurement"
  entityId: string
  entityTitle: string
  entityStatus: string | null
  targetRoute: string
  accessedAt: string
}

// ==========================================
// 3. Customers (medipro-api)
// ==========================================

export interface GetClientsQuery {
  search?: string
  clientType?: ClientType
  status?: "active" | "inactive"
  page?: number
  pageSize?: number
}

export interface ClientAddressResponse {
  id: string
  clientId: string
  label: string | null
  street: string | null
  number: string | null
  complement: string | null
  neighborhood: string | null
  city: string
  state: string | null
  zipCode: string | null
  isPrimary: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateClientAddressRequest {
  label?: string | null
  street?: string | null
  number?: string | null
  complement?: string | null
  neighborhood?: string | null
  city: string
  state?: string | null
  zipCode?: string | null
  isPrimary?: boolean
}

export type UpdateClientAddressRequest = CreateClientAddressRequest

export interface ClientListItemResponse {
  id: string
  name: string
  companyName: string | null
  clientType: ClientType
  documentNumber: string | null
  email: string | null
  phone: string
  whatsapp: string | null
  notes: string | null
  status: "active" | "inactive"
  primaryAddress: ClientAddressResponse | null
  totalMeasurementsCount: number
  totalBilledAmount: number
  createdAt: string
  updatedAt: string
}

export interface ClientDetailResponse {
  id: string
  name: string
  companyName: string | null
  clientType: ClientType
  documentNumber: string | null
  email: string | null
  phone: string
  whatsapp: string | null
  notes: string | null
  status: "active" | "inactive"
  addresses: ClientAddressResponse[]
  totalMeasurementsCount: number
  totalBilledAmount: number
  createdAt: string
  updatedAt: string
}

export interface CreateClientRequest {
  name: string
  companyName?: string | null
  clientType: ClientType
  documentNumber?: string | null
  email?: string | null
  phone: string
  whatsapp?: string | null
  notes?: string | null
  initialAddress?: CreateClientAddressRequest | null
}

export interface UpdateClientRequest {
  name: string
  companyName?: string | null
  clientType: ClientType
  documentNumber?: string | null
  email?: string | null
  phone: string
  whatsapp?: string | null
  notes?: string | null
}

export interface UpdateClientStatusRequest {
  status: "active" | "inactive"
}

// ==========================================
// 4. Catalog (medipro-api)
// ==========================================

export interface MeasurementUnitResponse {
  id: string
  code: string
  symbol: string
  name: string
  sortOrder: number
}

export interface GetCatalogItemsQuery {
  search?: string
  itemType?: CatalogItemType
  category?: string
  isActive?: boolean
  complexityTag?: string
  page?: number
  pageSize?: number
}

export interface CatalogItemListItemResponse {
  id: string
  itemType: CatalogItemType
  name: string
  description: string | null
  category: string
  unit: MeasurementUnitResponse
  defaultUnitPrice: number | null
  complexityTags: string[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface MemberCatalogItemResponse {
  id: string
  membershipId: string
  memberDisplayName: string
  memberRole: string
  catalogItemId: string | null
  catalogItemName: string | null
  customName: string | null
  effectiveName: string
  itemType: CatalogItemType
  category: string
  unit: MeasurementUnitResponse
  unitPrice: number
  complexityTags: string[]
  description: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CatalogItemDetailResponse {
  id: string
  itemType: CatalogItemType
  name: string
  description: string | null
  category: string
  unit: MeasurementUnitResponse
  defaultUnitPrice: number | null
  complexityTags: string[]
  isActive: boolean
  memberPrices: MemberCatalogItemResponse[]
  createdAt: string
  updatedAt: string
}

export interface CreateCatalogItemRequest {
  itemType: CatalogItemType
  name: string
  category: string
  unitId: string
  defaultUnitPrice: number
  description?: string | null
  complexityTags?: string[]
}

export type UpdateCatalogItemRequest = CreateCatalogItemRequest

export interface UpdateCatalogItemStatusRequest {
  isActive: boolean
}

export interface UpsertMemberCatalogItemRequest {
  unitPrice: number
  unitId?: string | null
  customName?: string | null
  description?: string | null
  complexityTags?: string[] | null
  isActive?: boolean
  category?: string | null
}

export interface CreateMyCatalogItemRequest {
  itemType: CatalogItemType
  name: string
  category: string
  unitId: string
  unitPrice: number
  description?: string | null
  complexityTags?: string[]
  catalogItemId?: string | null
}

export interface UpdateMyCatalogItemRequest {
  itemType: CatalogItemType
  name: string
  category: string
  unitId: string
  unitPrice: number
  description?: string | null
  complexityTags?: string[]
  isActive?: boolean
}

export interface ImportCompanyCatalogRequest {
  catalogItemIds?: string[] | null
}

// ==========================================
// 5. Commercial / Budgets (medipro-api)
// ==========================================

export interface GetBudgetsQuery {
  search?: string
  status?: BudgetStatus
  budgetType?: BudgetType
  clientId?: string
  projectId?: string
  dateFrom?: string
  dateTo?: string
  page?: number
  pageSize?: number
}

export interface BudgetItemRequest {
  catalogItemId?: string | null
  itemType?: CatalogItemType | null
  environment?: string | null
  itemName?: string | null
  description?: string | null
  unitId?: string | null
  unitCode?: string | null
  quantity: number
  unitSalePrice?: number | null
  unitCostPrice?: number
  discountAmount?: number
  sortOrder?: number | null
  saveToCatalog?: boolean
  catalogCategory?: string | null
}

export interface CreateBudgetRequest {
  clientId: string
  clientAddressId?: string | null
  projectId?: string | null
  parentBudgetId?: string | null
  budgetType?: BudgetType | null
  title: string
  description?: string | null
  validUntil: string
  paymentTerms?: string | null
  executionDeadline?: string | null
  termsAndConditions?: string | null
  discountAmount?: number
  bdiPercentage?: number
  surchargeAmount?: number
  internalNotes?: string | null
  items?: BudgetItemRequest[] | null
}

export type UpdateBudgetRequest = CreateBudgetRequest

export interface TransitionBudgetStatusRequest {
  status: BudgetStatus
  notes?: string | null
}

export interface CreateBudgetPublicLinkRequest {
  expiresAt?: string | null
  expiresInDays?: number | null
  revokePreviousActiveLinks?: boolean
}

export interface VerifyPublicBudgetCodeRequest {
  authorizationCode: string
}

export interface VerifyPublicBudgetCodeResponse {
  authorized: boolean
}

export interface RespondPublicBudgetRequest {
  decision: "approved" | "in_review" | "rejected"
  comment?: string | null
  responderName?: string | null
  authorizationCode: string
}

export interface BudgetClientSummaryResponse {
  id: string
  name: string
  companyName: string | null
  documentNumber: string | null
  email: string | null
  phone: string
  whatsapp: string | null
}

export interface BudgetAddressResponse {
  id: string
  label: string | null
  street: string | null
  number: string | null
  complement: string | null
  neighborhood: string | null
  city: string
  state: string | null
  zipCode: string | null
  isPrimary: boolean
}

export interface BudgetItemResponse {
  id: string
  catalogItemId: string | null
  itemType: CatalogItemType
  environment: string | null
  itemName: string
  description: string | null
  unitId: string | null
  unitCode: string
  quantity: number
  unitSalePrice: number
  discountAmount: number
  subtotal: number
  unitCostPrice: number | null
  costSubtotal: number | null
  sortOrder: number
  createdAt: string
}

export interface BudgetStatusHistoryResponse {
  id: string
  changedByMembershipId: string | null
  changedByName: string | null
  previousStatus: BudgetStatus | null
  newStatus: BudgetStatus
  notes: string | null
  createdAt: string
}

export interface BudgetPublicLinkResponse {
  id: string
  publicToken: string
  publicPath: string
  authorizationCode: string
  isActive: boolean
  expiresAt: string | null
  revokedAt: string | null
  viewCount: number
  lastViewedAt: string | null
  createdByMembershipId: string | null
  createdAt: string
}

export interface BudgetListItemResponse {
  id: string
  code: string
  clientId: string
  clientName: string
  clientCompanyName: string | null
  projectId: string | null
  projectTitle: string | null
  createdByMembershipId: string | null
  budgetType: BudgetType
  status: BudgetStatus
  title: string
  validUntil: string
  laborTotal: number
  materialTotal: number
  subcontractTotal: number
  subtotal: number
  discountAmount: number
  bdiPercentage: number
  bdiAmount: number
  surchargeAmount: number
  totalAmount: number
  estimatedCostTotal: number | null
  estimatedMarginAmount: number | null
  estimatedMarginPercentage: number | null
  itemsCount: number
  hasActivePublicLink: boolean
  sentAt: string | null
  approvedAt: string | null
  rejectedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface BudgetDetailResponse {
  id: string
  code: string
  client: BudgetClientSummaryResponse
  address: BudgetAddressResponse | null
  projectId: string | null
  projectTitle: string | null
  parentBudgetId: string | null
  createdByMembershipId: string | null
  createdByName: string | null
  budgetType: BudgetType
  status: BudgetStatus
  title: string
  description: string | null
  validUntil: string
  paymentTerms: string
  executionDeadline: string
  termsAndConditions: string
  internalNotes: string | null
  laborTotal: number
  materialTotal: number
  subcontractTotal: number
  subtotal: number
  discountAmount: number
  bdiPercentage: number
  bdiAmount: number
  surchargeAmount: number
  totalAmount: number
  estimatedCostTotal: number | null
  estimatedMarginAmount: number | null
  estimatedMarginPercentage: number | null
  signatureUrl: string | null
  signatureName: string | null
  sentAt: string | null
  approvedAt: string | null
  rejectedAt: string | null
  items: BudgetItemResponse[]
  statusHistory: BudgetStatusHistoryResponse[]
  activePublicLinks: BudgetPublicLinkResponse[]
  createdAt: string
  updatedAt: string
}

export interface PublicBudgetBrandingResponse {
  companyName: string
  legalName: string | null
  documentNumber: string | null
  phone: string | null
  whatsapp: string | null
  email: string | null
  address: string | null
  logoUrl: string | null
  primaryColor: string
}

export interface PublicBudgetClientResponse {
  name: string
  companyName: string | null
  email: string | null
  phone: string
  address: BudgetAddressResponse | null
}

export interface PublicBudgetItemResponse {
  id: string
  itemType: CatalogItemType
  environment: string | null
  itemName: string
  description: string | null
  unitCode: string
  quantity: number
  unitSalePrice: number
  discountAmount: number
  subtotal: number
  sortOrder: number
}

export interface PublicBudgetProposalResponse {
  publicToken: string
  code: string
  budgetType: BudgetType
  status: BudgetStatus
  canRespond: boolean
  title: string
  description: string | null
  validUntil: string
  paymentTerms: string
  executionDeadline: string
  termsAndConditions: string
  laborTotal: number
  materialTotal: number
  subcontractTotal: number
  subtotal: number
  discountAmount: number
  bdiPercentage: number
  bdiAmount: number
  surchargeAmount: number
  totalAmount: number
  signatureUrl: string | null
  signatureName: string | null
  signerRole: string | null
  sentAt: string | null
  approvedAt: string | null
  rejectedAt: string | null
  linkExpiresAt: string | null
  viewCount: number
  branding: PublicBudgetBrandingResponse
  client: PublicBudgetClientResponse
  items: PublicBudgetItemResponse[]
  createdAt: string
  updatedAt: string
}

// ==========================================
// 6. Projects (medipro-api)
// ==========================================

export interface ProjectFolderResponse {
  id: string
  name: string
  color: string
  activeProjectsCount: number
  createdAt: string
  updatedAt: string
}

export interface CreateProjectFolderRequest {
  name: string
  color?: string | null
}

export interface UpdateProjectFolderRequest {
  name: string
  color?: string | null
}

export interface GetProjectsQuery {
  search?: string
  status?: ProjectStatus
  folderId?: string
  clientId?: string
  page?: number
  pageSize?: number
}

export interface ProjectScopeItemInput {
  catalogItemId?: string | null
  itemType?: CatalogItemType | null
  environment?: string | null
  itemName?: string | null
  description?: string | null
  unitId?: string | null
  unitCode?: string | null
  contractedQuantity: number
  unitSalePrice?: number | null
  unitCostPrice?: number | null
  sortOrder?: number | null
  saveToCatalog?: boolean
  catalogCategory?: string | null
}

export interface CreateProjectRequest {
  clientId: string
  clientAddressId?: string | null
  folderId?: string | null
  title: string
  description?: string | null
  address?: string | null
  startDate?: string | null
  expectedEndDate?: string | null
  status?: ProjectStatus | null
  approvedBudgetTotal?: number
  laborCostCap?: number
  billingCondition?: BillingCondition | null
  totalAreaExpected?: number | null
  areaUnit?: string | null
  materialsInvolved?: string | null
  accessRules?: string | null
  maxMembers?: number | null
  scopeItems?: ProjectScopeItemInput[] | null
}

export interface CreateProjectFromBudgetRequest {
  folderId?: string | null
  startDate?: string | null
  expectedEndDate?: string | null
  billingCondition?: BillingCondition | null
  materialsInvolved?: string | null
  accessRules?: string | null
  maxMembers?: number | null
}

export interface UpdateProjectRequest {
  clientAddressId?: string | null
  folderId?: string | null
  title: string
  description?: string | null
  address?: string | null
  startDate?: string | null
  expectedEndDate?: string | null
  approvedBudgetTotal?: number | null
  laborCostCap?: number | null
  billingCondition?: BillingCondition | null
  totalAreaExpected?: number | null
  areaUnit?: string | null
  materialsInvolved?: string | null
  accessRules?: string | null
  maxMembers?: number | null
}

export interface TransitionProjectStatusRequest {
  status: ProjectStatus
  actualEndDate?: string | null
}

export interface SetProjectFolderRequest {
  folderId: string | null
}

export interface AssignProjectMemberRequest {
  membershipId: string
  projectRole: "PROJECT_SUPERVISOR" | "MEMBER"
  specialtyTag?: string | null
}

export interface UpdateProjectMemberRequest {
  projectRole: "PROJECT_SUPERVISOR" | "MEMBER"
  specialtyTag?: string | null
  status?: "active" | "inactive" | null
}

export interface ProjectClientSummaryResponse {
  id: string
  name: string
  companyName: string | null
  email: string | null
  phone: string
  whatsapp: string | null
}

export interface ProjectAddressResponse {
  id: string
  label: string | null
  street: string | null
  number: string | null
  complement: string | null
  neighborhood: string | null
  city: string
  state: string | null
  zipCode: string | null
  isPrimary: boolean
}

export interface ProjectFolderRefResponse {
  id: string
  name: string
  color: string
}

export interface ProjectMemberResponse {
  id: string
  membershipId: string
  displayName: string
  email: string
  phone: string | null
  avatarUrl: string | null
  tenantRole: string
  projectRole: "PROJECT_SUPERVISOR" | "MEMBER"
  specialtyTag: string
  status: "active" | "inactive"
  assignedAt: string
  removedAt: string | null
}

export interface ProjectScopeItemResponse {
  id: string
  budgetItemId: string | null
  catalogItemId: string | null
  itemType: CatalogItemType
  environment: string | null
  itemName: string
  description: string | null
  unitId: string | null
  unitCode: string
  contractedQuantity: number
  measuredQuantity: number
  remainingQuantity: number
  progressPercentage: number
  unitSalePrice: number | null
  unitCostPrice: number | null
  contractedTotal: number | null
  measuredValue: number | null
  sortOrder: number
  createdAt: string
}

export interface ProjectListItemResponse {
  id: string
  code: string
  clientId: string
  clientName: string
  clientCompanyName: string | null
  folderId: string | null
  folderName: string | null
  folderColor: string | null
  originBudgetId: string | null
  createdByMembershipId?: string | null
  title: string
  address: string | null
  status: ProjectStatus
  startDate: string | null
  expectedEndDate: string | null
  actualEndDate: string | null
  approvedBudgetTotal: number | null
  laborCostCap: number | null
  measuredFinancialTotal: number | null
  physicalProgressPercentage: number
  scopeItemsCount: number
  activeMembersCount: number
  maxMembers: number
  createdAt: string
  updatedAt: string
}

export interface ProjectDetailResponse {
  id: string
  code: string
  client: ProjectClientSummaryResponse
  clientAddress: ProjectAddressResponse | null
  folder: ProjectFolderRefResponse | null
  originBudgetId: string | null
  originBudgetCode: string | null
  originBudgetTitle: string | null
  createdByMembershipId?: string | null
  title: string
  description: string | null
  address: string | null
  status: ProjectStatus
  startDate: string | null
  expectedEndDate: string | null
  actualEndDate: string | null
  approvedBudgetTotal: number | null
  laborCostCap: number | null
  measuredFinancialTotal: number | null
  billingCondition: BillingCondition | null
  totalAreaExpected: number | null
  areaUnit: string | null
  materialsInvolved: string | null
  accessRules: string | null
  maxMembers: number
  activeMembersCount: number
  physicalProgressPercentage: number
  totalContractedQuantity: number
  totalMeasuredQuantity: number
  members: ProjectMemberResponse[]
  scopeItems: ProjectScopeItemResponse[]
  createdAt: string
  updatedAt: string
}

// ==========================================
// 7. Measurements (medipro-api)
// ==========================================

export interface GetMeasurementsQuery {
  projectId?: string
  status?: MeasurementStatus
  leaderMembershipId?: string
  createdByMembershipId?: string
  dateFrom?: string
  dateTo?: string
  search?: string
  page?: number
  pageSize?: number
}

export interface MeasurementItemInput {
  id?: string | null
  projectScopeItemId?: string | null
  catalogItemId?: string | null
  itemType?: CatalogItemType | null
  environment?: string | null
  itemName?: string | null
  materialName?: string | null
  unitId?: string | null
  unitCode?: string | null
  quantity: number
  unitPrice?: number | null
  payoutUnitPrice?: number | null
  exceededReason?: ExceededReason | null
  justificationNotes?: string | null
  sortOrder?: number | null
}

export type MeasurementCostType =
  | "transport"
  | "lodging"
  | "food"
  | "extra_setup"
  | "other"

export interface MeasurementCostInput {
  costType: MeasurementCostType
  description?: string | null
  amount: number
}

export interface CreateMeasurementRequest {
  projectId?: string | null
  clientId?: string | null
  leaderMembershipId?: string | null
  title: string
  referenceDate: string
  notes?: string | null
  isTeamContext: boolean
  items?: MeasurementItemInput[] | null
  costs?: MeasurementCostInput[] | null
  submitImmediately?: boolean
  submitNotes?: string | null
}

export interface UpdateMeasurementRequest {
  projectId?: string | null
  clientId?: string | null
  leaderMembershipId?: string | null
  title: string
  referenceDate: string
  notes?: string | null
  isTeamContext: boolean
  items?: MeasurementItemInput[] | null
}

export interface CreateMeasurementEvidenceRequest {
  fileUrl: string
  storageKey: string
  fileName: string
  contentType: string
}

export interface SubmitMeasurementRequest {
  notes?: string | null
}

export interface ReviewMeasurementItemInput {
  measurementItemId: string
  auditStatus: "approved" | "rejected"
  notes?: string | null
}

export interface ReviewMeasurementRequest {
  decision: "approved" | "revision_requested" | "rejected"
  notes?: string | null
  signatureUrl?: string | null
  signatureName?: string | null
  itemReviews?: ReviewMeasurementItemInput[] | null
}

export interface MeasurementListItemResponse {
  id: string
  code: string
  projectId: string | null
  projectCode: string | null
  projectTitle: string | null
  clientId: string | null
  clientName: string | null
  createdByMembershipId: string | null
  createdByName: string | null
  leaderMembershipId: string | null
  leaderName: string | null
  title: string
  referenceDate: string
  isTeamContext: boolean
  status: MeasurementStatus
  servicesTotal: number | null
  laborTotal: number | null
  materialsTotal: number | null
  subcontractTotal: number | null
  operationalCostsTotal: number
  grandTotal: number | null
  payoutServicesTotal: number
  payoutGrandTotal: number
  itemsCount: number
  evidencesCount: number
  costsCount: number
  hasExceededItems: boolean
  hasPendingAuditItems: boolean
  isLockedInPayout: boolean
  submittedAt: string | null
  approvedAt: string | null
  rejectedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface MeasurementEvidenceResponse {
  id: string
  fileUrl: string
  storageKey: string
  fileName: string
  contentType: string
  uploadedByMembershipId: string | null
  createdAt: string
}

export interface MeasurementItemReviewResponse {
  id: string
  reviewedByMembershipId: string | null
  reviewedByName: string | null
  previousStatus: AuditStatus
  newStatus: AuditStatus
  notes: string | null
  createdAt: string
}

export interface MeasurementItemResponse {
  id: string
  projectScopeItemId: string | null
  catalogItemId: string | null
  itemType: CatalogItemType
  environment: string | null
  itemName: string
  materialName: string | null
  unitId: string | null
  unitCode: string
  unitSymbol: string | null
  quantity: number
  unitPrice: number | null
  subtotal: number | null
  payoutUnitPrice: number
  payoutSubtotal: number
  isOutOfScope: boolean
  isExceeded: boolean
  exceedsPlannedQuantity: boolean
  plannedQuantity: number | null
  contractedUnitPrice?: number | null
  previouslyMeasuredQuantity: number
  remainingPlannedQuantity: number | null
  elasticMaxQuantity: number | null
  exceededQuantity: number
  exceededReason: ExceededReason | null
  justificationNotes: string | null
  auditStatus: AuditStatus
  sortOrder: number
  createdAt: string
  evidences: MeasurementEvidenceResponse[]
  reviews: MeasurementItemReviewResponse[]
}

export interface MeasurementCostResponse {
  id: string
  costType: MeasurementCostType
  description: string | null
  amount: number
  createdAt: string
}

export interface MeasurementStatusHistoryResponse {
  id: string
  changedByMembershipId: string | null
  changedByName: string | null
  previousStatus: MeasurementStatus | null
  newStatus: MeasurementStatus
  notes: string | null
  createdAt: string
}

export interface MeasurementDetailResponse {
  id: string
  code: string
  projectId: string | null
  projectCode: string | null
  projectTitle: string | null
  projectStatus: string | null
  clientId: string | null
  clientName: string | null
  clientCompanyName: string | null
  createdByMembershipId: string | null
  createdByName: string | null
  leaderMembershipId: string | null
  leaderName: string | null
  title: string
  referenceDate: string
  notes: string | null
  isTeamContext: boolean
  status: MeasurementStatus
  reworkNote: string | null
  servicesTotal: number | null
  laborTotal: number | null
  materialsTotal: number | null
  subcontractTotal: number | null
  operationalCostsTotal: number
  grandTotal: number | null
  payoutServicesTotal: number
  payoutGrandTotal: number
  shareableUrlToken: string
  signatureUrl: string | null
  signatureName: string | null
  elasticLockTolerancePercentage: number
  requireMeasurementEvidence: boolean
  isLockedInPayout: boolean
  submittedByMembershipId: string | null
  submittedByName: string | null
  submittedAt: string | null
  approvedByMembershipId: string | null
  approvedByName: string | null
  approvedAt: string | null
  rejectedAt: string | null
  createdAt: string
  updatedAt: string
  items: MeasurementItemResponse[]
  costs: MeasurementCostResponse[]
  statusHistory: MeasurementStatusHistoryResponse[]
}
