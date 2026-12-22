// Exact Backend API Models and DTOs for Port 7167

// ==========================================
// 1. MISC & LOOKUP MODELS (/api/misc/*)
// ==========================================
export interface MiscRole {
  id: string; // GUID
  name: string;
  description?: string | null;
}

export interface MiscUser {
  id: string; // GUID
  firstName: string;
  lastName?: string | null;
  email?: string | null;
}

export interface MiscStatus {
  id: string; // GUID
  name: string;
}

export interface MiscPriority {
  id: string; // GUID
  name: string;
}

export interface MiscGroup {
  id: string; // GUID
  name: string;
  description?: string | null;
}

export interface MiscCustomer {
  id: string; // GUID
  name: string;
  phoneNumber: string;
  email?: string | null;
  address?: string | null;
}

// ==========================================
// 2. TICKET MODELS (/api/tickets)
// ==========================================
export interface TicketResponseDto {
  id: string; // GUID
  customerId: string; // GUID
  cycleId: string; // GUID
  customerName: string;
  cycleModel: string;
  serialNumber?: string | null;
  companyName?: string | null;
  statusId: string; // GUID
  status: string;
  priorityId: string; // GUID
  priority: string;
  assigneeId?: string | null; // GUID
  assigneeName?: string | null;
  contactPhone: string;
  contactEmail?: string | null;
  description?: string | null;
  createdAt: string; // ISO date-time
  updatedAt?: string | null; // ISO date-time
  brand?: string | null;
  isLocked?: boolean;
  finalAmount?: number | null;
  completedAt?: string | null;
  completedBy?: string | null;
  diagnosis?: string | null;
  workPerformed?: string | null;
  completionNotes?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  serviceCenterId?: string | null;
  // UDF 1-10 (User Defined Fields for Bicycle Service Details)
  udF1?: string | null; // Bicycle Condition at Intake (Good, Fair, Poor, Severely Damaged)
  udF2?: string | null; // Visible Damage / Existing Defects
  udF3?: string | null; // Approximate Distance Used (e.g. 1500 km)
  udF4?: string | null; // Accessories Received (e.g. Pedals, Lights, Bottle Cage)
  udF5?: string | null; // Intake Photos / Attachment Data
  udF6?: string | null; // Requested Service(s) from Catalogue
  udF7?: string | null; // Parts / Components Requiring Attention
  udF8?: string | null; // Mechanic Inspection Findings
  udF9?: string | null; // Repair / Work Performed
  udF10?: string | null; // Parts Replaced & Work Approval
  udf1?: string | null;
  udf2?: string | null;
  udf3?: string | null;
  udf4?: string | null;
  udf5?: string | null;
  udf6?: string | null;
  udf7?: string | null;
  udf8?: string | null;
  udf9?: string | null;
  udf10?: string | null;
}

export interface CustomerCycleLookup {
  id?: string;
  cycleId?: string;
  customerId?: string;
  brand?: string;
  model?: string;
  cycleModel?: string;
  serialNumber?: string | null;
  frameNumber?: string | null;
  bicycleType?: string | null;
  type?: string | null;
  brakeSystem?: string | null;
  brakeType?: string | null;
  drivetrain?: string | null;
  gearSystem?: string | null;
  wheelSize?: string | null;
  tyreSize?: string | null;
  color?: string | null;
  status?: string | null;
  createdAt?: string | null;
}

export interface CreateTicketRequest {
  customerId: string; // GUID, required
  cycleId: string; // GUID, required
  companyName?: string | null;
  statusId: string; // GUID, required
  priorityId: string; // GUID, required
  assigneeId?: string | null; // GUID
  contactPhone: string; // required
  contactEmail?: string | null;
  description?: string | null;
  // UDF 1-10
  udF1?: string | null;
  udF2?: string | null;
  udF3?: string | null;
  udF4?: string | null;
  udF5?: string | null;
  udF6?: string | null;
  udF7?: string | null;
  udF8?: string | null;
  udF9?: string | null;
  udF10?: string | null;
  udf1?: string | null;
  udf2?: string | null;
  udf3?: string | null;
  udf4?: string | null;
  udf5?: string | null;
  udf6?: string | null;
  udf7?: string | null;
  udf8?: string | null;
  udf9?: string | null;
  udf10?: string | null;
  parts?: TicketPartLineRequest[];
}

export interface TicketPartLineRequest {
  ticketPartId?: string | null;
  productId: string;
  quantity: number;
  notes?: string | null;
}

export interface TicketPartDto {
  id: string;
  ticketId: string;
  serviceCenterId?: string | null;
  productId: string;
  productName: string;
  unitPrice: number;
  gstRate: number;
  quantity: number;
  reservedQuantity: number;
  consumedQuantity: number;
  releasedQuantity: number;
  lineStatus: string;
  notes?: string | null;
  physicalStock: number;
  totalReservedStock: number;
  availableStock: number;
}

export interface TicketPartUsageEventDto {
  id: string;
  ticketPartId: string;
  ticketId: string;
  productId: string;
  quantity: number;
  inventoryTransactionId: string;
  unitCostSnapshot?: number | null;
  totalCostSnapshot?: number | null;
  costValuationStatus: string;
  confirmedByUserId: string;
  confirmedAt: string;
  idempotencyKey: string;
  idempotentReplay: boolean;
}

export interface TicketPartsResponse {
  ticketId: string;
  isLocked: boolean;
  parts: TicketPartDto[];
  usageEvents: TicketPartUsageEventDto[];
}

export interface ConfirmPartUseResponse {
  usageEvent: TicketPartUsageEventDto;
  parts: TicketPartDto[];
}

export interface CreateTicketResponse {
  id: string; // GUID
  customerId: string;
  cycleId: string;
  companyName?: string | null;
  statusId: string;
  priorityId: string;
  assigneeId?: string | null;
  contactPhone: string;
  contactEmail?: string | null;
  description?: string | null;
  createdAt: string;
  udF1?: string | null;
  udF2?: string | null;
  udF3?: string | null;
  udF4?: string | null;
  udF5?: string | null;
  udF6?: string | null;
  udF7?: string | null;
  udF8?: string | null;
  udF9?: string | null;
  udF10?: string | null;
  udf1?: string | null;
  udf2?: string | null;
  udf3?: string | null;
  udf4?: string | null;
  udf5?: string | null;
  udf6?: string | null;
  udf7?: string | null;
  udf8?: string | null;
  udf9?: string | null;
  udf10?: string | null;
}

export interface UpdateTicketRequest {
  statusId?: string | null; // GUID
  priorityId?: string | null; // GUID
  assigneeId?: string | null; // GUID
  contactPhone?: string | null;
  contactEmail?: string | null;
  description?: string | null;
  udF1?: string | null;
  udF2?: string | null;
  udF3?: string | null;
  udF4?: string | null;
  udF5?: string | null;
  udF6?: string | null;
  udF7?: string | null;
  udF8?: string | null;
  udF9?: string | null;
  udF10?: string | null;
  udf1?: string | null;
  udf2?: string | null;
  udf3?: string | null;
  udf4?: string | null;
  udf5?: string | null;
  udf6?: string | null;
  udf7?: string | null;
  udf8?: string | null;
  udf9?: string | null;
  udf10?: string | null;
  parts?: TicketPartLineRequest[];
}

export interface UpdateTicketResponse {
  id: string; // GUID
  customerId: string;
  cycleId: string;
  companyName?: string | null;
  statusId: string;
  priorityId: string;
  assigneeId?: string | null;
  contactPhone: string;
  contactEmail?: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
  udF1?: string | null;
  udF2?: string | null;
  udF3?: string | null;
  udF4?: string | null;
  udF5?: string | null;
  udF6?: string | null;
  udF7?: string | null;
  udF8?: string | null;
  udF9?: string | null;
  udF10?: string | null;
}

export interface AssignedTicketResponseDto {
  id: string;
  customerId: string;
  cycleId: string;
  customerName: string;
  cycleModel: string;
  serialNumber?: string | null;
  companyName?: string | null;
  statusId: string;
  status: string;
  priorityId: string;
  priority: string;
  contactPhone: string;
  contactEmail?: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  udF1?: string | null;
  udF2?: string | null;
  udF3?: string | null;
  udF4?: string | null;
  udF5?: string | null;
  udF6?: string | null;
  udF7?: string | null;
  udF8?: string | null;
  udF9?: string | null;
  udF10?: string | null;
}

// ==========================================
// 3. USER MANAGEMENT MODELS (/api/users)
// ==========================================
export interface UserRoleDto {
  id: string; // GUID
  name: string;
}

export interface UserGroupDto {
  id: string; // GUID
  name: string;
}

export interface UserServiceCenterDto {
  id: string; // GUID
  code: string;
  name: string;
  isPrimary: boolean;
}

export interface UserResponse {
  id: string; // GUID
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  isActive: boolean;
  isPendingActivation?: boolean;
  createdAt?: string | null;
  roles?: UserRoleDto[];
  groups?: UserGroupDto[];
  serviceCenters?: UserServiceCenterDto[];
}

export interface CreateUserRequest {
  firstName: string; // required
  lastName?: string | null;
  email?: string | null;
  phoneNumber: string; // required
  password: string; // min 8 chars, required
  roleIds?: string[]; // GUID array
  groupIds?: string[]; // GUID array
}

export interface CreateUserResponse {
  id: string; // GUID
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phoneNumber: string;
  isActive: boolean;
  createdAt: string;
}

export interface UpdateUserRequest {
  id?: string; // GUID from route
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  isActive: boolean;
  roleIds?: string[];
  groupIds?: string[];
  serviceCenterIds?: string[];
  primaryServiceCenterId?: string | null;
  password?: string;
}

export interface UpdateUserResponse {
  id: string; // GUID
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface FastEndpointsErrorResponse {
  statusCode: number;
  message: string;
  errors?: Record<string, string[]>;
}

// ==========================================
// 4. CUSTOMER MODELS (/api/customers)
// ==========================================
export interface CreateCustomerRequest {
  name: string; // required
  phoneNumber: string; // required
  email?: string | null;
  address?: string | null;
}

export interface CreateCustomerResponse {
  id: string; // GUID
  name: string;
  phoneNumber: string;
  email?: string | null;
  address?: string | null;
  createdAt: string;
}

// ==========================================
// 5. CYCLE MODELS (/api/cycles)
// ==========================================
export interface Cycle {
  id: string;
  customerId: string;
  customerName: string;
  brand?: string | null;
  model: string;
  bicycleType?: string | null;
  serialNumber: string;
  qrToken: string;
  isActive?: boolean;
  createdAt: string;
  updatedAt?: string | null;
}

// =============================================================================
// PHASE 10: PARTS INVENTORY & SERVICE CATALOGUE CRUD
// =============================================================================

export interface MiscLookupItem {
  id: string;
  name: string;
  sku?: string | null;
  hsnSacCode?: string | null;
  sellingPrice?: number | null;
  gstRate?: number | null;
  purchaseTaxRate?: number | null;
}

export interface AdminPartDto {
  id: string;
  name: string;
  sku?: string | null;
  hsnSacCode?: string | null;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number | null;
  purchaseTaxRate?: number | null;
  hasIncompleteIdentifiers?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreatePartRequest {
  name: string;
  sku: string;
  hsnSacCode: string;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number;
  purchaseTaxRate?: number;
}

export interface UpdatePartRequest {
  name: string;
  sku?: string;
  hsnSacCode?: string;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number;
  purchaseTaxRate?: number;
  isActive?: boolean;
}

export interface PagedPartsResponse {
  items: AdminPartDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface PartQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  sortBy?: 'name' | 'purchaseCost' | 'sellingPrice' | 'createdAt' | 'isActive';
  sortDirection?: 'asc' | 'desc';
}

export interface AdminServiceDto {
  id: string;
  name: string;
  cost: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreateServiceRequest {
  name: string;
  cost: number;
}

export interface UpdateServiceRequest {
  name: string;
  cost: number;
  isActive?: boolean;
}

export interface PagedServicesResponse {
  items: AdminServiceDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ServiceQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  sortBy?: 'name' | 'cost' | 'createdAt' | 'isActive';
  sortDirection?: 'asc' | 'desc';
}

export interface CreateCycleRequest {
  customerId: string; // GUID, required
  brand: string; // required
  model: string; // required
  serialNumber: string; // required
}

export interface CreateCycleResponse {
  id: string; // GUID
  customerId: string;
  brand?: string | null;
  model: string;
  serialNumber?: string | null;
  qrToken?: string;
  createdAt: string;
}

export interface CycleServiceInfoResponse {
  cycleId: string;
  model?: string | null;
  serialNumber?: string | null;
  customer: {
    id: string;
    name: string;
    phoneNumber?: string | null;
    email?: string | null;
  };
  currentService?: {
    ticketId: string;
    statusId: string;
    status?: string | null;
    priorityId: string;
    priority?: string | null;
    description?: string | null;
    createdAt: string;
    updatedAt?: string | null;
  } | null;
  previousServices: Array<{
    ticketId: string;
    statusId: string;
    status?: string | null;
    priorityId: string;
    priority?: string | null;
    description?: string | null;
    createdAt: string;
    updatedAt?: string | null;
  }>;
}

// ==========================================
// 6. DEMO REQUEST MODELS (/api/demo-requests)
// ==========================================
export interface DemoRequestResponse {
  id: string; // GUID
  name: string;
  phoneNumber: string;
  email?: string | null;
  address?: string | null;
  serviceCenterId?: string | null;
  statusId?: string | null;
  createdAt: string;
}

export interface BookDemoRequest {
  name: string; // required
  phoneNumber: string; // required
  email?: string | null;
  address?: string | null;
}

export interface BookDemoResponse {
  id: string; // GUID
  message: string;
  whatsAppUrl?: string | null;
}

// ==========================================
// 7. AUTHENTICATION & PASSWORD RECOVERY MODELS (/api/auth/*)
// ==========================================
export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface ResetPasswordRequest {
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface ActivateAccountRequest {
  token: string;
  newPassword: string;
}

export interface ActivateAccountResponse {
  message: string;
}

export interface ResendActivationRequest {
  email: string;
}

export interface ResendActivationResponse {
  message: string;
}

export interface AdminResendActivationResponse {
  userId: string;
  activationEmailSent: boolean;
  message: string;
}

// ==========================================
// 8. CANONICAL PHASE 03.3-03.7 MODELS
// ==========================================
export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface CustomerResponse {
  id: string;
  name: string;
  phoneNumber: string;
  email?: string | null;
  address?: string | null;
  preferredContactChannel?: string | null;
  notes?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
}

// =============================================================================
// PHASE 10: PARTS INVENTORY & SERVICE CATALOGUE CRUD
// =============================================================================

export interface MiscLookupItem {
  id: string;
  name: string;
  sku?: string | null;
  hsnSacCode?: string | null;
  sellingPrice?: number | null;
  gstRate?: number | null;
  purchaseTaxRate?: number | null;
}

export interface AdminPartDto {
  id: string;
  name: string;
  sku?: string | null;
  hsnSacCode?: string | null;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number | null;
  purchaseTaxRate?: number | null;
  hasIncompleteIdentifiers?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreatePartRequest {
  name: string;
  sku: string;
  hsnSacCode: string;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number;
  purchaseTaxRate?: number;
}

export interface UpdatePartRequest {
  name: string;
  sku?: string;
  hsnSacCode?: string;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number;
  purchaseTaxRate?: number;
  isActive?: boolean;
}

export interface PagedPartsResponse {
  items: AdminPartDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface PartQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  sortBy?: 'name' | 'purchaseCost' | 'sellingPrice' | 'createdAt' | 'isActive';
  sortDirection?: 'asc' | 'desc';
}

export interface AdminServiceDto {
  id: string;
  name: string;
  cost: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreateServiceRequest {
  name: string;
  cost: number;
}

export interface UpdateServiceRequest {
  name: string;
  cost: number;
  isActive?: boolean;
}

export interface PagedServicesResponse {
  items: AdminServiceDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ServiceQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  sortBy?: 'name' | 'cost' | 'createdAt' | 'isActive';
  sortDirection?: 'asc' | 'desc';
}

export interface UpdateCustomerRequest {
  name: string;
  phoneNumber: string;
  email?: string | null;
  address?: string | null;
  preferredContactChannel?: string | null;
  notes?: string | null;
}

export interface UpdateCycleRequest {
  brand: string;
  model: string;
  serialNumber: string;
  bicycleType?: string | null;
  colour?: string | null;
  purchaseDate?: string | null;
  notes?: string | null;
}

export interface UpdateCycleResponse {
  id: string;
  customerId: string;
  brand: string;
  model: string;
  serialNumber: string;
  bicycleType?: string | null;
  colour?: string | null;
  purchaseDate?: string | null;
  notes?: string | null;
  qrToken?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
}

// =============================================================================
// PHASE 10: PARTS INVENTORY & SERVICE CATALOGUE CRUD
// =============================================================================

export interface MiscLookupItem {
  id: string;
  name: string;
  sku?: string | null;
  hsnSacCode?: string | null;
  sellingPrice?: number | null;
  gstRate?: number | null;
  purchaseTaxRate?: number | null;
}

export interface AdminPartDto {
  id: string;
  name: string;
  sku?: string | null;
  hsnSacCode?: string | null;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number | null;
  purchaseTaxRate?: number | null;
  hasIncompleteIdentifiers?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreatePartRequest {
  name: string;
  sku: string;
  hsnSacCode: string;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number;
  purchaseTaxRate?: number;
}

export interface UpdatePartRequest {
  name: string;
  sku?: string;
  hsnSacCode?: string;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number;
  purchaseTaxRate?: number;
  isActive?: boolean;
}

export interface PagedPartsResponse {
  items: AdminPartDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface PartQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  sortBy?: 'name' | 'purchaseCost' | 'sellingPrice' | 'createdAt' | 'isActive';
  sortDirection?: 'asc' | 'desc';
}

export interface AdminServiceDto {
  id: string;
  name: string;
  cost: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreateServiceRequest {
  name: string;
  cost: number;
}

export interface UpdateServiceRequest {
  name: string;
  cost: number;
  isActive?: boolean;
}

export interface PagedServicesResponse {
  items: AdminServiceDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ServiceQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  sortBy?: 'name' | 'cost' | 'createdAt' | 'isActive';
  sortDirection?: 'asc' | 'desc';
}

export interface CompleteTicketRequest {
  finalAmount: number;
  diagnosis?: string | null;
  workPerformed?: string | null;
  completionNotes?: string | null;
}

export interface CompleteTicketResponse {
  ticketId: string;
  statusId: string;
  status: string;
  finalAmount: number;
  completedAt: string;
  completedBy: string;
  isLocked: boolean;
  serviceHistoryId: string;
}

export interface CancelTicketRequest {
  cancellationReason: string;
}

export interface CancelTicketResponse {
  id: string;
  statusId: string;
  status: string;
  cancelledAt: string;
  cancellationReason: string;
}

export interface ServiceHistoryItemDto {
  id: string;
  ticketId: string;
  cycleId: string;
  customerId: string;
  technicianId?: string | null;
  completedBy: string;
  statusId: string;
  status: string;
  finalAmount: number;
  serviceDescription: string;
  diagnosis?: string | null;
  workPerformed?: string | null;
  completionNotes?: string | null;
  serviceNotes?: string | null;
  serviceDate: string;
  nextServiceDate?: string | null;
  customerName: string;
  customerPhone?: string | null;
  cycleBrand?: string | null;
  cycleModel: string;
  cycleSerialNumber?: string | null;
  technicianName?: string | null;
  completedByName: string;
  createdAt: string;
}

export type PagedServiceHistoryResponse = PagedResult<ServiceHistoryItemDto>;

export type DashboardPreset = 'today' | '7d' | 'month' | 'custom';

export interface DashboardPeriodMetadata {
  preset: DashboardPreset | string;
  from: string; // YYYY-MM-DD (Asia/Kolkata)
  to: string;   // YYYY-MM-DD (Asia/Kolkata)
  timeZone: string;
  days: number;
}

export interface DashboardActivityBucket {
  date: string; // YYYY-MM-DD (Asia/Kolkata)
  createdCount: number;
  completedCount: number;
}

export interface DashboardIntakeQueueItem {
  id: string;
  ticketNumber?: string | null;
  customerId: string;
  customerName: string;
  cycleId: string;
  brand?: string | null;
  cycleModel: string;
  serialNumber?: string | null;
  statusId: string;
  status: string;
  priorityId: string;
  priority: string;
  assigneeId?: string | null;
  assigneeName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  createdAt: string;
}

export interface DashboardSummaryResponse {
  role: string;
  totalTickets: number;
  newTickets: number;
  assignedTickets: number;
  inProgressTickets: number;
  completedTickets: number;
  cancelledTickets: number;
  totalCustomers: number;
  totalCycles: number;
  pendingTickets: number;
  openQueueTickets?: number;
  otherOpenTickets?: number;
  unexpectedStatusTickets?: number;
  period?: DashboardPeriodMetadata;
  activity?: DashboardActivityBucket[];
  intakeQueue?: DashboardIntakeQueueItem[];
}

export interface PagedTicketsResponse {
  items: TicketResponseDto[];
  totalCount: number;
  statusCounts: Record<string, number>;
  page: number;
  pageSize: number;
}

export interface TicketQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  statusId?: string;
  priorityId?: string;
  serviceCenterId?: string;
  customerId?: string;
  cycleId?: string;
  assigneeId?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'status' | 'priority';
  sortDir?: 'asc' | 'desc';
}

export interface PagedCyclesResponse {
  items: Cycle[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CycleQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  customerId?: string;
}

export interface UserWorkloadDto {
  userId: string;
  activeJobs: number;
  completedJobs: number;
}

export interface DashboardTicketDto {
  id: string;
  customerId: string;
  cycleId: string;
  customerName?: string | null;
  cycleModel?: string | null;
  serialNumber?: string | null;
  companyName?: string | null;
  statusId: string;
  status?: string | null;
  priorityId: string;
  priority?: string | null;
  assigneeId?: string | null;
  assigneeName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

// =============================================================================
// PHASE 10: PARTS INVENTORY & SERVICE CATALOGUE CRUD
// =============================================================================

export interface MiscLookupItem {
  id: string;
  name: string;
  sku?: string | null;
  hsnSacCode?: string | null;
  sellingPrice?: number | null;
  gstRate?: number | null;
  purchaseTaxRate?: number | null;
}

export interface AdminPartDto {
  id: string;
  name: string;
  sku?: string | null;
  hsnSacCode?: string | null;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number | null;
  purchaseTaxRate?: number | null;
  hasIncompleteIdentifiers?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreatePartRequest {
  name: string;
  sku: string;
  hsnSacCode: string;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number;
  purchaseTaxRate?: number;
}

export interface UpdatePartRequest {
  name: string;
  sku?: string;
  hsnSacCode?: string;
  purchaseCost: number;
  sellingPrice: number;
  gstRate?: number;
  purchaseTaxRate?: number;
  isActive?: boolean;
}

export interface PagedPartsResponse {
  items: AdminPartDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface PartQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  sortBy?: 'name' | 'purchaseCost' | 'sellingPrice' | 'createdAt' | 'isActive';
  sortDirection?: 'asc' | 'desc';
}

export interface AdminServiceDto {
  id: string;
  name: string;
  cost: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreateServiceRequest {
  name: string;
  cost: number;
}

export interface UpdateServiceRequest {
  name: string;
  cost: number;
  isActive?: boolean;
}

export interface PagedServicesResponse {
  items: AdminServiceDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ServiceQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  sortBy?: 'name' | 'cost' | 'createdAt' | 'isActive';
  sortDirection?: 'asc' | 'desc';
}

// Phase 11: Suppliers, Purchases & Inventory Valuation
export interface SupplierDto {
  id: string;
  name: string;
  phone: string;
  address?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreateSupplierRequest {
  name: string;
  phone: string;
  address?: string | null;
}

export interface UpdateSupplierRequest {
  name: string;
  phone: string;
  address?: string | null;
  isActive?: boolean;
}

export interface PagedSuppliersResponse {
  items: SupplierDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface SupplierQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean | null;
  sortBy?: 'name' | 'phone' | 'isActive' | 'createdAt';
  sortDirection?: 'asc' | 'desc';
}

export type PurchaseTaxMode = 'Exclusive' | 'Inclusive';
export type PurchaseTaxEligibility = 'Unknown' | 'Eligible' | 'Ineligible';
export type PurchasePaymentMethod = 'Cash' | 'UPI';

export interface PurchaseLineInput {
  productId: string;
  quantity: number;
  enteredUnitCost: number;
  taxMode: PurchaseTaxMode;
  gstRate: number;
}

export interface CreatePurchaseRequest {
  serviceCenterId?: string;
  supplierId?: string | null;
  supplierReference?: string | null;
  purchaseDate?: string;
  taxEligibility?: PurchaseTaxEligibility;
  notes?: string | null;
  incomingBatchId?: string;
  incomingGroupKey?: string;
  batchIdempotencyKey?: string;
  items: PurchaseLineInput[];
}

export interface IncomingBatchGroupInput {
  groupKey?: string;
  supplierId?: string | null;
  supplierReference?: string | null;
  purchaseDate?: string;
  taxEligibility?: PurchaseTaxEligibility;
  notes?: string | null;
  items: PurchaseLineInput[];
}

export interface CreateIncomingBatchRequest {
  serviceCenterId?: string;
  batchIdempotencyKey?: string;
  groups: IncomingBatchGroupInput[];
}

export interface IncomingBatchGroupResponse {
  purchaseId: string;
  incomingGroupKey: string;
  supplierId?: string | null;
  supplierName: string;
  purchaseNumber: string;
  supplierReference?: string | null;
  purchaseDate: string;
  status: 'Draft' | 'Posted';
  taxEligibility: PurchaseTaxEligibility;
  subTotalBase: number;
  totalTaxAmount: number;
  recoverableTaxAmount: number;
  nonRecoverableTaxAmount: number;
  grandTotal: number;
  createdAt: string;
  items: PurchaseLineDto[];
}

export interface CreateIncomingBatchResponse {
  incomingBatchId: string;
  serviceCenterId: string;
  serviceCenterName: string;
  idempotentReplay: boolean;
  totalGroups: number;
  batchGrandTotal: number;
  groups: IncomingBatchGroupResponse[];
}

export interface PostIncomingBatchRequest {
  incomingBatchId?: string;
  purchaseIds?: string[];
  paymentMethod: PurchasePaymentMethod;
  paymentReference?: string | null;
  idempotencyKey?: string;
}

export interface PostIncomingBatchResponse {
  incomingBatchId?: string | null;
  idempotentReplay: boolean;
  postedCount: number;
  batchGrandTotal: number;
  purchases: PostPurchaseResponse[];
}

export interface PostPurchaseRequest {
  paymentMethod: PurchasePaymentMethod;
  paymentReference?: string | null;
  paidAmount?: number;
  idempotencyKey?: string;
}

export interface PostPurchaseResponse {
  purchaseId: string;
  purchaseNumber: string;
  status: string;
  grandTotal: number;
  paidAmount: number;
  paymentMethod: string;
  postedAt: string;
  journalEntryId: string;
  idempotentReplay: boolean;
}

export interface PurchaseLineDto {
  id: string;
  productId: string;
  productName: string;
  sku?: string | null;
  hsnSacCode?: string | null;
  quantity: number;
  taxMode: PurchaseTaxMode;
  enteredUnitCost: number;
  gstRate: number;
  baseAmount: number;
  taxAmount: number;
  grossAmount: number;
  inventoryCostAmount: number;
  unitInventoryCost: number;
}

export interface PurchaseListItemDto {
  id: string;
  serviceCenterId: string;
  serviceCenterName: string;
  supplierId?: string | null;
  supplierName: string;
  purchaseNumber: string;
  supplierReference?: string | null;
  purchaseDate: string;
  status: 'Draft' | 'Posted';
  taxEligibility: PurchaseTaxEligibility;
  subTotalBase: number;
  totalTaxAmount: number;
  recoverableTaxAmount: number;
  nonRecoverableTaxAmount: number;
  grandTotal: number;
  paymentMethod?: string | null;
  paidAmount: number;
  postedAt?: string | null;
  createdAt: string;
}

export interface PurchaseDetailDto extends PurchaseListItemDto {
  paymentReference?: string | null;
  notes?: string | null;
  postedBy?: string | null;
  journalEntryId?: string | null;
  createdBy: string;
  items: PurchaseLineDto[];
}

export interface PagedPurchasesResponse {
  items: PurchaseListItemDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface PurchaseQueryParams {
  page?: number;
  pageSize?: number;
  serviceCenterId?: string;
  supplierId?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
}

export interface InventorySummaryDto {
  totalSkus: number;
  outOfStockCount: number;
  lowStockCount: number;
  unknownValuationCount: number;
  profitReportingBlocked: boolean;
  totalInventoryValue?: number | null;
}

export interface InventoryItemDto {
  id: string;
  serviceCenterId: string;
  serviceCenterName: string;
  productId: string;
  productName: string;
  sku?: string | null;
  category?: string | null;
  sellingPrice: number;
  quantityOnHand: number;
  reservedQuantity?: number;
  availableQuantity?: number;
  reorderThreshold: number;
  stockAlertStatus: 'InStock' | 'LowStock' | 'OutOfStock';
  averageUnitCost?: number | null;
  totalInventoryValue?: number | null;
  valuationStatus: 'NoStock' | 'Known' | 'Unknown';
  lastRestockedAt?: string | null;
  updatedAt: string;
}

export interface InventoryTransactionDto {
  id: string;
  transactionType: string;
  quantityChange: number;
  quantityAfter: number;
  referenceNumber?: string | null;
  unitCost?: number | null;
  totalCost?: number | null;
  purchaseId?: string | null;
  ticketId?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface InventoryDetailDto extends InventoryItemDto {
  recentTransactions: InventoryTransactionDto[];
}

export interface PagedInventoryResponse {
  items: InventoryItemDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  summary: InventorySummaryDto;
}

export interface InventoryQueryParams {
  page?: number;
  pageSize?: number;
  serviceCenterId?: string;
  stockStatus?: 'all' | 'low' | 'out' | 'in';
  valuationStatus?: 'all' | 'Known' | 'Unknown' | 'NoStock';
  search?: string;
}

export interface UpdateInventoryThresholdResponse {
  id: string;
  quantityOnHand: number;
  reorderThreshold: number;
  stockAlertStatus: 'InStock' | 'LowStock' | 'OutOfStock';
  updatedAt: string;
}

// Phase 12: Workshop Billing, Invoices, Advances & Settlements
export type InvoiceTaxMode = 'Exclusive' | 'Inclusive';
export type InvoiceItemType = 'Service' | 'Part' | 'Fee' | 'Other';
export type BillingPaymentMethod = 'Cash' | 'UPI';

export interface InvoiceItemInput {
  itemType: InvoiceItemType;
  description: string;
  hsnSacCode?: string | null;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  gstRate: number;
  productId?: string | null;
  serviceId?: string | null;
  ticketPartId?: string | null;
}

export interface CreateInvoiceRequest {
  ticketId: string;
  taxMode: InvoiceTaxMode;
  notes?: string | null;
  items: InvoiceItemInput[];
}

export interface UpdateInvoiceRequest {
  taxMode: InvoiceTaxMode;
  notes?: string | null;
  items: InvoiceItemInput[];
}

export interface InvoiceCreateResponse {
  id: string;
  ticketId: string;
  serviceCenterId: string;
  invoiceNumber: string;
  invoiceStatus: string;
  subTotal: number;
  discountAmount: number;
  taxableAmount: number;
  totalTaxAmount: number;
  grandTotal: number;
  dueAmount: number;
  createdAt: string;
}

export interface IssueInvoiceResponse {
  invoiceId: string;
  invoiceNumber: string;
  invoiceStatus: string;
  paymentStatus: string;
  grandTotal: number;
  advanceAppliedAmount: number;
  paidAmount: number;
  dueAmount: number;
  hasUnknownCost: boolean;
  issuedAt: string;
  idempotentReplay: boolean;
}

export interface PayInvoiceRequest {
  paymentMethod: BillingPaymentMethod;
  amount: number;
  transactionReference?: string | null;
  notes?: string | null;
  idempotencyKey?: string;
}

export interface PayInvoiceResponse {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  paymentMethod: string;
  amount: number;
  invoiceStatus: string;
  paymentStatus: string;
  dueAmount: number;
  paidAt: string;
  journalEntryId: string;
  idempotentReplay: boolean;
}

export interface InvoiceListItemDto {
  id: string;
  ticketId: string;
  ticketNumber?: string | null;
  serviceCenterId: string;
  serviceCenterName: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  bicycleSnapshot?: string | null;
  subTotal: number;
  discountAmount: number;
  taxableAmount: number;
  totalTaxAmount: number;
  grandTotal: number;
  advanceAppliedAmount: number;
  paidAmount: number;
  dueAmount: number;
  invoiceStatus: string;
  paymentStatus: string;
  hasUnknownCost: boolean;
  issuedAt?: string | null;
  createdAt: string;
}

export interface InvoiceLineDto {
  id: string;
  itemType: InvoiceItemType;
  description: string;
  hsnSacCode?: string | null;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxableValue: number;
  gstRate: number;
  taxAmount: number;
  totalAmount: number;
  productId?: string | null;
  serviceId?: string | null;
  unitCostSnapshot?: number | null;
  totalCostSnapshot?: number | null;
  costValuationStatus?: string | null;
}

export interface InvoicePaymentDto {
  id: string;
  paymentMethod: string;
  transactionReference?: string | null;
  amount: number;
  paymentStatus: string;
  paidAt: string;
  notes?: string | null;
}

export interface InvoiceDetailDto extends InvoiceListItemDto {
  serviceCenterAddress: string;
  serviceCenterPhone: string;
  customerEmail?: string | null;
  customerAddress?: string | null;
  taxMode: InvoiceTaxMode;
  isLocked: boolean;
  journalEntryId?: string | null;
  cogsJournalEntryId?: string | null;
  notes?: string | null;
  items: InvoiceLineDto[];
  payments: InvoicePaymentDto[];
}

export interface PagedInvoicesResponse {
  items: InvoiceListItemDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface InvoiceQueryParams {
  page?: number;
  pageSize?: number;
  serviceCenterId?: string;
  ticketId?: string;
  customerId?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
}

export interface TicketAdvanceDto {
  id: string;
  ticketId: string;
  paymentMethod: string;
  amount: number;
  appliedAmount: number;
  paymentReference?: string | null;
  notes?: string | null;
  receivedAt: string;
  journalEntryId?: string | null;
  idempotentReplay?: boolean;
}

export interface RecordTicketAdvanceRequest {
  paymentMethod: BillingPaymentMethod;
  amount: number;
  paymentReference?: string | null;
  notes?: string | null;
  idempotencyKey?: string;
}

// Phase 13: Accounts, Finance, Expenses & GST
export interface CompletenessStatusDto {
  hasUnknownCost: boolean;
  unknownStockCount: number;
  unknownInvoiceCount: number;
  hasRecordedExpenses: boolean;
  profitBlocked: boolean;
  warnings: string[];
}

export interface AccountsDashboardDto {
  fromDate: string;
  toDate: string;
  period: string;
  asOfUtc: string;
  serviceCenterId?: string | null;
  recordedSalesExclTax: number;
  recordedPurchases: number;
  recordedExpenses: number;
  knownStockValue?: number | null;
  outstandingReceivable: number;
  inputTaxRecorded: number;
  outputTaxProvisional: number;
  grossRecordedProfit?: number | null;
  netRecordedProfit?: number | null;
  completeness: CompletenessStatusDto;
}

export interface TrialBalanceRowDto {
  accountId: string;
  code: string;
  name: string;
  accountType: string;
  normalBalance: string;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}

export interface TrialBalanceDto {
  fromDate: string;
  toDate: string;
  asOfUtc: string;
  rows: TrialBalanceRowDto[];
  totalClosingDebit: number;
  totalClosingCredit: number;
  isBalanced: boolean;
  headerLineDiscrepancyCount: number;
  completeness: CompletenessStatusDto;
}

export interface ProfitLossDto {
  fromDate: string;
  toDate: string;
  asOfUtc: string;
  serviceRevenue: number;
  partsRevenue: number;
  totalRevenue: number;
  recordedCogs?: number | null;
  totalOperatingExpenses: number;
  grossProfit?: number | null;
  netProfit?: number | null;
  authoritativeProfitAvailable: boolean;
  completeness: CompletenessStatusDto;
}

export interface BalanceSheetLineDto {
  code: string;
  name: string;
  amount: number;
}

export interface BalanceSheetDto {
  asOfDate: string;
  asOfUtc: string;
  assets: BalanceSheetLineDto[];
  liabilities: BalanceSheetLineDto[];
  equity: BalanceSheetLineDto[];
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  isBalanced: boolean;
  totalsAuthoritative: boolean;
  basisCaveat: string;
  completeness: CompletenessStatusDto;
}

export interface CashFlowMovementDto {
  category: string;
  description: string;
  inflow: number;
  outflow: number;
}

export interface CashFlowDto {
  fromDate: string;
  toDate: string;
  asOfUtc: string;
  openingCashAndUpi: number;
  closingCashAndUpi: number;
  netMovement: number;
  movements: CashFlowMovementDto[];
  completeness: CompletenessStatusDto;
}

export interface ExpenseCategoryDto {
  id: string;
  code: string;
  name: string;
}

export interface ExpenseItemDto {
  id: string;
  expenseNumber: string;
  expenseDate: string;
  serviceCenterId: string;
  serviceCenterName: string;
  categoryId: string;
  categoryName: string;
  description: string;
  amount: number;
  paymentMethod: 'Cash' | 'UPI';
  paymentReference?: string | null;
  status: string;
  journalEntryId: string;
  createdAt: string;
}

export interface CreateExpenseRequest {
  serviceCenterId?: string;
  expenseDate?: string;
  categoryId: string;
  description: string;
  amount: number;
  paymentMethod: 'Cash' | 'UPI';
  paymentReference?: string | null;
  idempotencyKey?: string;
}

export interface AccountsFilterParams {
  period?: 'weekly' | 'monthly' | 'fy' | 'custom';
  fromDate?: string;
  toDate?: string;
  serviceCenterId?: string;
  page?: number;
  pageSize?: number;
}
