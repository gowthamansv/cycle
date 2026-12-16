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
