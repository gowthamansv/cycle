# Application Routes, Pages & API Usage Audit

## 1. Application Overview

- **Application Name:** `admin-cy` (Cycle Service Center / Freewheel Factory) — defined in [`package.json`](file:///Users/shyamsv/Desktop/cycle/package.json#L2) and [`angular.json`](file:///Users/shyamsv/Desktop/cycle/angular.json#L10)
- **Framework:** Angular `^21.2.0` (standalone components, functional guards/interceptors, `provideHttpClient(withFetch(), withInterceptors([authInterceptor]))`) — configured in [`app.config.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/app.config.ts#L13-L35)
- **API Base URL Resolution & Auth Interceptor:**
  - At application startup (`provideAppInitializer`), [`AppConfigService.loadAppConfig()`](file:///Users/shyamsv/Desktop/cycle/src/app/app.config.service.ts#L18-L32) fetches [`config.json`](file:///Users/shyamsv/Desktop/cycle/public/config.json#L1-L3) (`GET config.json`) to resolve `AuthUrl` / `ApiUrl` (configured as `http://localhost:5277/`, with fallback `https://localhost:7167/`).
  - [`authInterceptor`](file:///Users/shyamsv/Desktop/cycle/src/app/common/interceptors/auth.interceptor.ts#L7-L60) attaches `Authorization: Bearer <token>` to all non-public requests when a token is present and invokes `AuthService.handleSessionExpired()` on `401` responses for authenticated routes.
- **Total Registered Routes in [`app.routes.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/app.routes.ts#L49-L148):** `33` route definitions (`32` leaf/target routes + `1` parent layout shell route `''` using [`AppLayout`](file:///Users/shyamsv/Desktop/cycle/src/app/layout/component/app.layout.ts#L57))
  - *Note on unmounted/commented route definitions:* [`auth.routes.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/auth.routes.ts), [`pages.routes.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/pages.routes.ts), and [`uikit.routes.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/uikit/uikit.routes.ts) exist in `src/app/pages/` but are not imported or mounted in [`app.routes.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/app.routes.ts) or [`app.config.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/app.config.ts). Routes for `appointments`, `appointments/new`, and `settings` are commented out in [`app.routes.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/app.routes.ts#L106-L125).
- **Total Actual Unique Pages:** `20` distinct route-associated page components (alias routes pointing to the same component are grouped as one page)
  - **Public Pages Count:** `8` (`AdminLoginComponent`, `Landing`, `Login`, `ForgotPasswordComponent`, `ResetPasswordComponent`, `Access`, `Error`, `NotFoundComponent`)
  - **Authenticated Pages Count (Admin & Standard User via [`authGuard`](file:///Users/shyamsv/Desktop/cycle/src/app/common/guards/auth.guard.ts#L5-L20)):** `4` (`ServicesListComponent`, `ServiceFormComponent`, `CustomersListComponent`, `BicyclesListComponent`) *(plus `/pages/notfound` alias of `NotFoundComponent`)*
  - **Admin Pages Count (via `authGuard` + [`adminGuard`](file:///Users/shyamsv/Desktop/cycle/src/app/common/guards/admin.guard.ts#L5-L26)):** `8` (`ServiceDashboardComponent`, `CustomerDetailComponent`, `BicycleDetailComponent`, `TechniciansListComponent`, `TechnicianDetailComponent`, `Documentation`, `Crud`, `Empty`)
- **Dynamic Routes Count:** `6` (`resetpassword/:token`, `services/:id/edit`, `services/edit/:id`, `customers/:id`, `bicycles/:id`, `technicians/:id`)
- **Redirect / Wildcard Routes Count:** `2` (`service-jobs` redirect + `**` wildcard; `1` redirect, `1` wildcard)

---

## 2. Complete Route Inventory

All routes below are registered in [`src/app/app.routes.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/app.routes.ts#L49-L148).

| # | Route Path | Full URL | Component / Target | Parent Route | Lazy Loaded | Child Routes | Guard(s) | Route Type / Access |
|---|---|---|---|---|---|---|---|---|
| 1 | `admin/login` | `/admin/login` | `AdminLoginComponent` | — | No | No | None | Public Page |
| 2 | `landing` | `/landing` | `Landing` | — | No | No | None | Public Page |
| 3 | `login` | `/login` | `Login` | — | No | No | None | Public Page |
| 4 | `forgot-password` | `/forgot-password` | `ForgotPasswordComponent` | — | Yes (`loadComponent`) | No | None | Public Page |
| 5 | `resetpassword` | `/resetpassword` | `ResetPasswordComponent` | — | Yes (`loadComponent`) | No | None | Public Page |
| 6 | `resetpassword/:token` | `/resetpassword/:token` | `ResetPasswordComponent` | — | Yes (`loadComponent`) | No | None | Public Dynamic Page |
| 7 | `auth/login` | `/auth/login` | `AdminLoginComponent` | — | No | No | None | Public Page (Alias) |
| 8 | `auth/access` | `/auth/access` | `Access` | — | No | No | None | Public Page |
| 9 | `auth/error` | `/auth/error` | `Error` | — | No | No | None | Public Page |
| 10 | `''` *(shell)* | `/` | `AppLayout` | — | No | Yes (`21` children) | `authGuard` | Layout Wrapper (Authenticated) |
| 11 | `''` | `/` | `ServiceDashboardComponent` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Page |
| 12 | `admin` | `/admin` | `ServiceDashboardComponent` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Page (Alias) |
| 13 | `dashboard` | `/dashboard` | `ServiceDashboardComponent` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Page (Alias) |
| 14 | `services` | `/services` | `ServicesListComponent` | `''` (`AppLayout`) | No | No | `authGuard` | Authenticated Page |
| 15 | `services/new` | `/services/new` | `ServiceFormComponent` | `''` (`AppLayout`) | No | No | `authGuard` | Authenticated Page |
| 16 | `services/create` | `/services/create` | `ServiceFormComponent` | `''` (`AppLayout`) | No | No | `authGuard` | Authenticated Page (Alias) |
| 17 | `services/:id/edit` | `/services/:id/edit` | `ServiceFormComponent` | `''` (`AppLayout`) | No | No | `authGuard` | Authenticated Dynamic Page |
| 18 | `services/edit/:id` | `/services/edit/:id` | `ServiceFormComponent` | `''` (`AppLayout`) | No | No | `authGuard` | Authenticated Dynamic Page (Alias) |
| 19 | `service-jobs` | `/service-jobs` | `redirectTo: 'services'` (`pathMatch: 'full'`) | `''` (`AppLayout`) | No | No | `authGuard` | Redirect |
| 20 | `customers` | `/customers` | `CustomersListComponent` | `''` (`AppLayout`) | No | No | `authGuard` | Authenticated Page |
| 21 | `customers/:id` | `/customers/:id` | `CustomerDetailComponent` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Dynamic Page |
| 22 | `bicycles` | `/bicycles` | `BicyclesListComponent` | `''` (`AppLayout`) | No | No | `authGuard` | Authenticated Page |
| 23 | `bicycles/:id` | `/bicycles/:id` | `BicycleDetailComponent` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Dynamic Page |
| 24 | `technicians` | `/technicians` | `TechniciansListComponent` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Page |
| 25 | `technicians/:id` | `/technicians/:id` | `TechnicianDetailComponent` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Dynamic Page |
| 26 | `documentation` | `/documentation` | `Documentation` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Page |
| 27 | `crud` | `/crud` | `Crud` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Page |
| 28 | `empty` | `/empty` | `Empty` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Page |
| 29 | `pages/crud` | `/pages/crud` | `Crud` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Page (Alias) |
| 30 | `pages/empty` | `/pages/empty` | `Empty` | `''` (`AppLayout`) | No | No | `authGuard`, `adminGuard` | Admin Page (Alias) |
| 31 | `pages/notfound` | `/pages/notfound` | `NotFoundComponent` | `''` (`AppLayout`) | No | No | `authGuard` | Authenticated Page (Alias) |
| 32 | `notfound` | `/notfound` | `NotFoundComponent` | — | No | No | None | Public Page |
| 33 | `**` | `/**` | `NotFoundComponent` | — | No | No | None | Wildcard (Public) |

---

## 3. Page-by-Page API Analysis

### Page 1: Admin Portal Login

- **Page Name:** Admin Portal Login
- **Route:** `/admin/login`, `/auth/login`
- **Component:** `AdminLoginComponent`
- **File:** [`src/app/pages/auth/admin-login.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/admin-login.component.ts)
- **Access:** Public

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `AuthService` | `loginAdmin()` | `POST` | `/api/auth/login` | Authenticate user (admin or staff) against backend auth server when `AuthUrl` is configured (falls back to local credential check on HTTP error) | Login form submission (`onSubmit()`) | JSON body: `{ login, password }` | Extracts `accessToken`/`token`, `id`/`userId`, `firstName`/`name`, `email`, `roles`, `groups`, `facility`; persists auth signals & storage; navigates to `/dashboard` (Admin Team group) or `/services` | [`admin-login.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/admin-login.component.ts#L644-L669), [`auth.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/common/services/auth.service.ts#L201-L348) |

---

### Page 2: Forgot Password

- **Page Name:** Forgot Password
- **Route:** `/forgot-password`
- **Component:** `ForgotPasswordComponent`
- **File:** [`src/app/pages/auth/forgot-password.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/forgot-password.component.ts)
- **Access:** Public

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `AuthService` | `forgotPassword()` → `executePublicAuthPost()` | `POST` | `/api/auth/forgot-password` | Request a password reset link for a registered email address | Form submission (`onSubmit()`) | JSON body: `{ email }` | Displays `response.message` (or default confirmation text) in success banner and toast notification | [`forgot-password.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/forgot-password.component.ts#L173-L191), [`auth.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/common/services/auth.service.ts#L365-L490) |

---

### Page 3: Reset Password

- **Page Name:** Reset Password
- **Route:** `/resetpassword`, `/resetpassword/:token`
- **Component:** `ResetPasswordComponent`
- **File:** [`src/app/pages/auth/reset-password.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/reset-password.component.ts)
- **Access:** Public

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `AuthService` | `resetPassword()` → `executePublicAuthPost()` | `POST` | `/api/auth/reset-password/:token` | Update user password using the one-time token from route parameter `:token` | Form submission (`onSubmit()`) when `hasValidToken` is true | Path param: `:token` (URL-encoded); JSON body: `{ newPassword }` | Clears token & form, shows `response.message` in banner/toast, redirects to `/admin/login` after `2000ms` | [`reset-password.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/reset-password.component.ts#L295-L322), [`auth.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/common/services/auth.service.ts#L385-L490) |

---

### Page 4: Workshop Operations Dashboard

- **Page Name:** Workshop Operations Dashboard
- **Route:** `/`, `/admin`, `/dashboard`
- **Component:** `ServiceDashboardComponent` *(with child widgets `StatsWidget`, `ServiceTodayJobsWidget`, `ServiceActivityWidget`, `TodayScheduleWidget`)*
- **File:** [`src/app/pages/service-dashboard/service-dashboard.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/service-dashboard/service-dashboard.component.ts)
- **Access:** Admin (`authGuard` + `adminGuard`)

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `TicketService` | `getTickets()` | `GET` | `/api/tickets` | Retrieve all service tickets for KPI counters, live jobs table, 7-day activity chart, and incoming intake queue | Page init (`ngOnInit` → `refreshAll()`), Header "Refresh Data" button click, and `ServiceTodayJobsWidget` refresh button click (`refreshTickets()`) | None | Populates `ticketService.tickets` signal consumed by `StatsWidget`, `ServiceTodayJobsWidget`, `ServiceActivityWidget`, and `TodayScheduleWidget` | [`service-dashboard.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/service-dashboard/service-dashboard.component.ts#L88-L110), [`service-today-jobs.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/service-dashboard/service-today-jobs.component.ts#L264-L266), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L31-L44) |
| 2 | `MiscService` | `getCustomers()` | `GET` | `/api/misc/customers` | Retrieve registered customers for total customer count KPI | Page init (`ngOnInit` → `refreshAll()`) and Header "Refresh Data" button click | None | Populates `miscService.customers` signal read by `StatsWidget.totalCustomersCount` | [`service-dashboard.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/service-dashboard/service-dashboard.component.ts#L106), [`statswidget.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/dashboard/components/statswidget.ts#L134), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L119-L128) |
| 3 | `MiscService` | `getUsers()` | `GET` | `/api/misc/users` | Preload system staff/technician user lookup list | Page init (`ngOnInit` → `refreshAll()`) and Header "Refresh Data" button click | None | Updates `miscService.users` signal | [`service-dashboard.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/service-dashboard/service-dashboard.component.ts#L107), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L63-L72) |
| 4 | `MiscService` | `getStatuses()` | `GET` | `/api/misc/statuses` | Preload ticket status lookup list | Page init (`ngOnInit` → `refreshAll()`) and Header "Refresh Data" button click | None | Updates `miscService.statuses` signal | [`service-dashboard.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/service-dashboard/service-dashboard.component.ts#L108), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L77-L86) |
| 5 | `MiscService` | `getPriorities()` | `GET` | `/api/misc/priorities` | Preload ticket priority lookup list | Page init (`ngOnInit` → `refreshAll()`) and Header "Refresh Data" button click | None | Updates `miscService.priorities` signal | [`service-dashboard.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/service-dashboard/service-dashboard.component.ts#L109), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L91-L100) |

---

### Page 5: Service Management List

- **Page Name:** Service Management List
- **Route:** `/services`
- **Component:** `ServicesListComponent`
- **File:** [`src/app/pages/services-mgmt/services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts)
- **Access:** Authenticated (`authGuard` — Admin & User)

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `TicketService` | `getTickets()` | `GET` | `/api/tickets` | Fetch all service tickets for table listing and summary status metric cards | Page init (`ngOnInit` → `loadData()`), Refresh/Retry button click, and post-edit reload (`submitEdit()`) | None | Updates `ticketService.tickets` signal driving `filteredTickets` and `metrics` | [`services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts#L1018-L1025), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L31-L44) |
| 2 | `MiscService` | `loadAllLookups()` → `getRoles()` | `GET` | `/api/misc/roles` | Load role lookups as part of `forkJoin` lookup bundle | Page init (`loadData()`), Edit modal open (`openEditDialog()`), and post-edit reload | None | Updates `miscService.roles` signal | [`services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts#L1028), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L49-L58) |
| 3 | `MiscService` | `loadAllLookups()` → `getUsers()` | `GET` | `/api/misc/users` | Populate technician/assignee dropdown options in edit modal and filters | Page init (`loadData()`), Edit modal open (`openEditDialog()`), and post-edit reload | None | Maps to `assigneeOptions` and `technicianFilterOptions` | [`services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts#L1046-L1058), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L63-L72) |
| 4 | `MiscService` | `loadAllLookups()` → `getStatuses()` | `GET` | `/api/misc/statuses` | Populate ticket status dropdown options in edit modal and filters | Page init (`loadData()`), Edit modal open (`openEditDialog()`), and post-edit reload | None | Maps to `statusOptions` and `statusFilterOptions` | [`services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts#L1030-L1036), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L77-L86) |
| 5 | `MiscService` | `loadAllLookups()` → `getPriorities()` | `GET` | `/api/misc/priorities` | Populate priority dropdown options in edit modal and filters | Page init (`loadData()`), Edit modal open (`openEditDialog()`), and post-edit reload | None | Maps to `priorityOptions` and `priorityFilterOptions` | [`services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts#L1038-L1044), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L91-L100) |
| 6 | `MiscService` | `loadAllLookups()` → `getGroups()` | `GET` | `/api/misc/groups` | Load user group lookups as part of `forkJoin` lookup bundle | Page init (`loadData()`), Edit modal open (`openEditDialog()`), and post-edit reload | None | Updates `miscService.groups` signal | [`services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts#L1028), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L105-L114) |
| 7 | `MiscService` | `loadAllLookups()` → `getCustomers()` | `GET` | `/api/misc/customers` | Load customer lookup options | Page init (`loadData()`), Edit modal open (`openEditDialog()`), and post-edit reload | None | Maps to `customerOptions` | [`services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts#L1060-L1065), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L119-L128) |
| 8 | `MiscService` | `getCustomerCycles()` | `GET` | `/api/misc/customers/:customerId/cycles` | Retrieve technical bicycle specifications for the selected ticket's customer & cycle | User clicks View Details button (`openViewDialog(ticket)`) when `ticket.customerId` is present | Path param: `:customerId` (`ticket.customerId`) | Matches `ticket.cycleId` to populate `viewBicycleSpecs` card in View Details modal | [`services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts#L1234-L1264), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L134-L139) |
| 9 | `TicketService` | `updateTicket()` | `PUT` | `/api/tickets/:ticketId` | Save edited ticket status, priority, assignee, contact info, description, and UDF inspection/work fields | Edit modal form submission (`submitEdit()`) | Path param: `:ticketId` (`selectedTicketForEdit.id`); JSON body: `UpdateTicketRequest` (`statusId`, `priorityId`, `assigneeId`, `contactPhone`, `contactEmail`, `description`, `udF1`–`udF10`) | Closes modal, updates `ticketService.tickets` signal, displays success toast, and calls `loadData()` | [`services-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/services-list.component.ts#L1178-L1219), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L75-L107) |

---

### Page 6: Service Ticket Form (Create / Edit)

- **Page Name:** Service Ticket Form (Create / Edit)
- **Route:** `/services/new`, `/services/create`, `/services/:id/edit`, `/services/edit/:id`
- **Component:** `ServiceFormComponent`
- **File:** [`src/app/pages/services-mgmt/service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts)
- **Access:** Authenticated (`authGuard` — Admin & User)

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `MiscService` | `loadAllLookups()` → `getRoles()` | `GET` | `/api/misc/roles` | Load role lookups in `forkJoin` bundle | Page init (`ngOnInit` → `loadMiscLookups()`) | None | Updates `miscService.roles` signal | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L834), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L49-L58) |
| 2 | `MiscService` | `loadAllLookups()` → `getUsers()` | `GET` | `/api/misc/users` | Load technicians/staff for Assignee dropdown | Page init (`ngOnInit` → `loadMiscLookups()`) | None | Maps to `assigneeOptions` and defaults `assigneeId` to first user | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L878-L889), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L63-L72) |
| 3 | `MiscService` | `loadAllLookups()` → `getStatuses()` | `GET` | `/api/misc/statuses` | Load ticket statuses for Status dropdown | Page init (`ngOnInit` → `loadMiscLookups()`) | None | Maps to `statusOptions` and defaults `statusId` | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L851-L861), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L77-L86) |
| 4 | `MiscService` | `loadAllLookups()` → `getPriorities()` | `GET` | `/api/misc/priorities` | Load ticket priorities for Priority dropdown | Page init (`ngOnInit` → `loadMiscLookups()`) | None | Maps to `priorityOptions` and defaults to `'Medium'` (or first) | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L864-L875), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L91-L100) |
| 5 | `MiscService` | `loadAllLookups()` → `getGroups()` | `GET` | `/api/misc/groups` | Load user groups in `forkJoin` bundle | Page init (`ngOnInit` → `loadMiscLookups()`) | None | Updates `miscService.groups` signal | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L834), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L105-L114) |
| 6 | `MiscService` | `loadAllLookups()` → `getCustomers()` | `GET` | `/api/misc/customers` | Load customers for Customer dropdown and contact auto-fill | Page init (`ngOnInit` → `loadMiscLookups()`) | None | Maps to `customerOptions`; used to prefill `contactPhone` and `contactEmail` | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L840-L848), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L119-L128) |
| 7 | `TicketService` | `getTicketById()` | `GET` | `/api/tickets/:ticketId` | Fetch existing ticket details when opening page in edit mode | Page init (`checkEditModeAndParams()` → `loadExistingTicket(ticketId)`) when `:id` route param or `editTicketId`/`id` query param is present | Path param: `:ticketId` | Patches `serviceForm` fields, parses `udF4`/`udF6`/`udF7` chips, and triggers cycle loading for `ticket.customerId` | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L905-L987), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L49-L51) |
| 8 | `MiscService` | `getCustomerCycles()` | `GET` | `/api/misc/customers/:customerId/cycles` | Fetch bicycles registered to the selected customer | Customer dropdown change (`onCustomerChange`), "Reload Cycles" button click (`fetchCustomerCycles`), `customerId` query param, or after `loadExistingTicket()` | Path param: `:customerId` | Populates `cycleOptions` dropdown and read-only `selectedBicycle` 7-spec card | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L995-L1101), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L134-L139) |
| 9 | `TicketService` | `createTicket()` | `POST` | `/api/tickets` | Create a new service ticket in the backend database | Form submission (`onSubmit()`) when `!isEditMode` | JSON body: `CreateTicketRequest` (`customerId`, `cycleId`, `companyName`, `statusId`, `priorityId`, `assigneeId`, `contactPhone`, `contactEmail`, `description`, `udF1`–`udF10`) | Displays success toast with created `res.id`, tracks `service_booking_completed` analytics, and navigates to `/services` | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L1260-L1300), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L63-L70) |
| 10 | `TicketService` | `createTicket()` → `tap(() => getTickets())` | `GET` | `/api/tickets` | Automatically refresh shared `ticketService.tickets` signal after ticket creation | Automatic RxJS `tap()` side effect inside `TicketService.createTicket()` | None | Updates `ticketService.tickets` signal | [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L64-L68) |
| 11 | `TicketService` | `updateTicket()` | `PUT` | `/api/tickets/:ticketId` | Update an existing service ticket | Form submission (`onSubmit()`) when `isEditMode && editTicketId` | Path param: `:ticketId` (`editTicketId`); JSON body: `UpdateTicketRequest` (`statusId`, `priorityId`, `assigneeId`, `contactPhone`, `contactEmail`, `description`, `udF1`–`udF10`) | Updates `ticketService.tickets` signal, displays success toast, and navigates to `/services` | [`service-form.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/services-mgmt/service-form.component.ts#L1231-L1259), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L75-L107) |

---

### Page 7: Customer Directory

- **Page Name:** Customer Directory
- **Route:** `/customers`
- **Component:** `CustomersListComponent`
- **File:** [`src/app/pages/customers/customers-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/customers/customers-list.component.ts)
- **Access:** Authenticated (`authGuard` — Admin & User)

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `MiscService` | `getCustomers()` | `GET` | `/api/misc/customers` | Load customer directory list into table | Page init (`ngOnInit` → `loadCustomers()`), Refresh/Retry button click, and post-create reload (`submitNewCustomer()`) | None | Updates `miscService.customers` signal rendered by `filteredCustomers` in the customers table | [`customers-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/customers/customers-list.component.ts#L433-L449), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L119-L128) |
| 2 | `CustomerService` | `createCustomer()` | `POST` | `/api/customers` | Register a new customer record | "Register New Customer" modal form submission (`submitNewCustomer()`) | JSON body: `CreateCustomerRequest` (`name`, `phoneNumber`, `email`, `address`) | Closes dialog, shows success toast with `res.name`, and calls `loadCustomers()` | [`customers-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/customers/customers-list.component.ts#L486-L502), [`customer.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/customer.service.ts#L30-L32) |

---

### Page 8: Customer Detail Profile

- **Page Name:** Customer Detail Profile
- **Route:** `/customers/:id`
- **Component:** `CustomerDetailComponent`
- **File:** [`src/app/pages/customers/customer-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/customers/customer-detail.component.ts)
- **Access:** Admin (`authGuard` + `adminGuard`)

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `MiscService` | `getCustomers()` | `GET` | `/api/misc/customers` | Resolve customer profile when not already cached in `miscService.customers()` signal | Route param `:id` change (`ngOnInit` → `loadCustomer(id)`) when `miscService.customers().find(c => c.id === id)` is missing | None | Finds matching customer by `id` and assigns `this.customer` | [`customer-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/customers/customer-detail.component.ts#L283-L294), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L119-L128) |
| 2 | `MiscService` | `getCustomerCycles()` | `GET` | `/api/misc/customers/:customerId/cycles` | Retrieve bicycles owned by this customer | Route param `:id` change (`ngOnInit` → `loadCustomer(id)`) | Path param: `:customerId` (`id`) | Populates `customerBicycles` list and "Registered Bikes" KPI card | [`customer-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/customers/customer-detail.component.ts#L297-L304), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L134-L139) |
| 3 | `TicketService` | `getTickets()` | `GET` | `/api/tickets` | Fetch tickets and filter client-side for this customer's service history | Route param `:id` change (`ngOnInit` → `loadCustomer(id)`) | None | Filters `(tickets || []).filter(t => t.customerId === id)` into `customerTickets` for Service History tab and ticket metrics | [`customer-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/customers/customer-detail.component.ts#L307-L314), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L31-L44) |

---

### Page 9: Bicycle Fleet / Create Bicycle

- **Page Name:** Bicycle Fleet / Create Bicycle
- **Route:** `/bicycles`
- **Component:** `BicyclesListComponent`
- **File:** [`src/app/pages/bicycles/bicycles-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/bicycles/bicycles-list.component.ts)
- **Access:** Authenticated (`authGuard` — Admin sees fleet table + modal; User sees direct create form)

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `MiscService` | `getCustomers()` | `GET` | `/api/misc/customers` | Populate Owner (Customer) dropdown in both User create form and Admin Add Bicycle modal | Page init (`ngOnInit` → `refreshCustomerOptions()`) | None | Maps to `customerOptions` and defaults `userBikeForm.customerId` | [`bicycles-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/bicycles/bicycles-list.component.ts#L683-L705), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L119-L128) |
| 2 | `CycleService` | `getCycles()` | `GET` | `/api/cycles` | Retrieve registered bicycle fleet for Admin table | Page init (`ngOnInit` → `loadBicycles()`) when `authService.isAdmin()` is true, Refresh/Retry button click, and post-create reload for Admin | None | Sets `bicycles` signal for table, search, customer filter dropdown, and QR dialog | [`bicycles-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/bicycles/bicycles-list.component.ts#L646-L676), [`cycle.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/cycle.service.ts#L29-L42) |
| 3 | `CycleService` | `createCycle()` | `POST` | `/api/cycles` | Register a new bicycle linked to a customer | User role "Create Bicycle" button click (`saveUserBicycle()`) OR Admin modal "Register Bicycle" button click (`saveBicycle()`) | JSON body: `CreateCycleRequest` (`customerId`, `model`, `serialNumber`) | Shows success toast, resets form / closes modal, and calls `loadBicycles()` if Admin | [`bicycles-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/bicycles/bicycles-list.component.ts#L799-L913), [`cycle.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/cycle.service.ts#L47-L49) |

---

### Page 10: Bicycle Detail Profile

- **Page Name:** Bicycle Detail Profile
- **Route:** `/bicycles/:id`
- **Component:** `BicycleDetailComponent`
- **File:** [`src/app/pages/bicycles/bicycle-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/bicycles/bicycle-detail.component.ts)
- **Access:** Admin (`authGuard` + `adminGuard`)

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `CycleService` | `getCycleServiceInfo()` | `GET` | `/api/cycles/:cycleId/service-info` | Fetch bicycle details, owner info, current service, and previous services | Route param `:id` change (`ngOnInit` → `loadCycleDetails(id)`) | Path param: `:cycleId` (`id`) | Sets `cycleInfo` for header, current service state cards, and `previousServices` count/fallback | [`bicycle-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/bicycles/bicycle-detail.component.ts#L168-L173), [`cycle.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/cycle.service.ts#L54-L56) |
| 2 | `TicketService` | `getTickets()` | `GET` | `/api/tickets` | Fetch tickets and filter client-side by `cycleId` to populate full service history (or reconstruct `cycleInfo` on `service-info` error) | Automatically after `getCycleServiceInfo()` succeeds (`buildTicketsList(id)`) or errors (fallback in `loadCycleDetails`) | None | Filters `t.cycleId === id` into `allCycleTickets` table (falls back to `cycleInfo.previousServices` if empty) | [`bicycle-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/bicycles/bicycle-detail.component.ts#L176-L224), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L31-L44) |

---

### Page 11: Technicians & Mechanics List

- **Page Name:** Technicians & Mechanics List
- **Route:** `/technicians`
- **Component:** `TechniciansListComponent`
- **File:** [`src/app/pages/technicians/technicians-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technicians-list.component.ts)
- **Access:** Admin (`authGuard` + `adminGuard`)

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `UserService` | `getUsers()` | `GET` | `/api/users` | Fetch all staff/technicians for directory table and KPI metrics | Page init (`ngOnInit` → `loadStaff()`), Refresh button click, and post-create/update/delete reload | None | Updates `userService.users` signal and syncs `miscService.users` signal | [`technicians-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technicians-list.component.ts#L481-L497), [`user.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/user.service.ts#L31-L44) |
| 2 | `TicketService` | `getTickets()` | `GET` | `/api/tickets` | Fetch tickets to compute per-technician active & completed job counts and availability metrics | Page init (`ngOnInit` → `loadStaff()`), Refresh button click, and post-create/update/delete reload | None | Updates `ticketService.tickets` signal used by `getActiveJobsForUser`, `getCompletedJobsForUser`, and summary ribbon | [`technicians-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technicians-list.component.ts#L499), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L31-L44) |
| 3 | `MiscService` | `getRoles()` | `GET` | `/api/misc/roles` | Populate Roles multiselect in Add & Edit Technician modals | Page init (`ngOnInit` → `loadLookups()`) | None | Maps to `roleOptions` and defaults `newUser.roleIds` | [`technicians-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technicians-list.component.ts#L503-L513), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L49-L58) |
| 4 | `MiscService` | `getGroups()` | `GET` | `/api/misc/groups` | Populate Groups/Departments multiselect in Add & Edit Technician modals | Page init (`ngOnInit` → `loadLookups()`) | None | Maps to `groupOptions` | [`technicians-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technicians-list.component.ts#L515-L522), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L105-L114) |
| 5 | `UserService` | `createUser()` | `POST` | `/api/users` | Register a new staff member / technician | "Create Technician" button click in Add Staff modal (`saveUser()`) | JSON body: `CreateUserRequest` (`firstName`, `lastName`, `email`, `phoneNumber`, `password`, `roleIds`, `groupIds`) | Closes modal, shows success toast, and calls `loadStaff()` | [`technicians-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technicians-list.component.ts#L623-L640), [`user.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/user.service.ts#L50-L52) |
| 6 | `UserService` | `updateUser()` | `PUT` | `/api/users/:id` | Update an existing technician's details, active flag, roles, groups, and optional password | "Save Changes" button click in Edit Technician modal (`updateUser()`) | Path param: `:id` (`editUser.id`); JSON body: `UpdateUserRequest` (`id`, `firstName`, `lastName`, `email`, `phoneNumber`, `isActive`, `roleIds`, `groupIds`, optional `password`) | Closes modal, shows success toast, and calls `loadStaff()` | [`technicians-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technicians-list.component.ts#L698-L715), [`user.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/user.service.ts#L58-L60) |
| 7 | `UserService` | `deleteUser()` | `DELETE` | `/api/users/:id` | Delete a staff member / technician record | "Delete" button click in Delete Confirmation modal (`confirmDeleteUser()`) | Path param: `:id` (`technicianToDelete.id`) | Filters deleted user out of `userService.users` signal, closes modal, shows toast, and calls `loadStaff()` | [`technicians-list.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technicians-list.component.ts#L734-L752), [`user.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/user.service.ts#L66-L72) |

---

### Page 12: Technician Detail Profile

- **Page Name:** Technician Detail Profile
- **Route:** `/technicians/:id`
- **Component:** `TechnicianDetailComponent`
- **File:** [`src/app/pages/technicians/technician-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technician-detail.component.ts)
- **Access:** Admin (`authGuard` + `adminGuard`)

**API calls:**

| No. | API Service | API Method Name | HTTP Method | API Endpoint | Purpose | Trigger | Request Data | Response Usage | Source File |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `UserService` | `getUsers()` | `GET` | `/api/users` | Resolve technician profile when not already present in `userService.users()` or `miscService.users()` signals | Route param `:id` change (`ngOnInit` → `loadUser(id)`) when local signals lack `id` | None | Finds matching user by `id` and sets `this.user` | [`technician-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technician-detail.component.ts#L198-L201), [`user.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/user.service.ts#L31-L44) |
| 2 | `MiscService` | `getUsers()` | `GET` | `/api/misc/users` | Fallback lookup to resolve technician profile if `UserService.getUsers()` fails | Error callback of `userService.getUsers()` in `loadUser(id)` | None | Finds matching user by `id` and sets `this.user` | [`technician-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technician-detail.component.ts#L202-L208), [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts#L63-L72) |
| 3 | `TicketService` | `getTickets()` | `GET` | `/api/tickets` | Fetch tickets and filter client-side for tickets assigned to this technician | Route param `:id` change (`ngOnInit` → `loadUser(id)`) | None | Filters `(tickets || []).filter(t => t.assigneeId === id)` into `assignedJobs` queue table and active/completed metrics | [`technician-detail.component.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/technicians/technician-detail.component.ts#L212-L219), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts#L31-L44) |

---

## 4. Pages Without API Calls

All `8` pages below were verified across their component TypeScript files and injected services to make **no backend API calls**:

| No. | Page Name | Route(s) | Component | Component Path | Verification & State Behavior |
|---|---|---|---|---|---|
| 1 | **Public Landing** | `/landing` | `Landing` | [`src/app/pages/landing/landing.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/landing/landing.ts) | **No API calls identified.** Static marketing layout composed of `TopbarWidget`, `HeroWidget`, `FeaturesWidget`, `HighlightsWidget`, `PricingWidget`, and `FooterWidget` using static HTML and external PrimeFaces CDN images; `TopbarWidget` injects `AuthService` and `PosthogService` solely for client-side navigation analytics (`trackMenuClick`). |
| 2 | **Template Customer Login** | `/login` | `Login` | [`src/app/pages/auth/login.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/login.ts) | **No API calls identified.** Static Sakai template screen with local `ngModel` properties (`email`, `password`, `checked`) and `routerLink="/"` on the Sign In button; injects no services. |
| 3 | **Access Denied** | `/auth/access` | `Access` | [`src/app/pages/auth/access.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/access.ts) | **No API calls identified.** Static error screen with `routerLink="/"` and `AppFloatingConfigurator` (reads/toggles local `LayoutService` theme state). |
| 4 | **System Error** | `/auth/error` | `Error` | [`src/app/pages/auth/error.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/auth/error.ts) | **No API calls identified.** Static error screen with `routerLink="/"` and `AppFloatingConfigurator`. |
| 5 | **Page Not Found** | `/notfound`, `**`, `/pages/notfound` | `NotFoundComponent` | [`src/app/pages/notfound/notfound.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/notfound/notfound.ts) | **No API calls identified.** Static 404 screen using Angular `Location.back()`, router links, and `AppFloatingConfigurator`. |
| 6 | **Documentation** | `/documentation` | `Documentation` | [`src/app/pages/documentation/documentation.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/documentation/documentation.ts) | **No API calls identified.** Static HTML template documentation page; injects no services. |
| 7 | **CRUD Demo** | `/crud`, `/pages/crud` | `Crud` | [`src/app/pages/crud/crud.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/crud/crud.ts) | **No API calls identified.** Locally driven via `ProductService.getProducts()` ([`product.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/service/product.service.ts#L1268-L1270)), which resolves a hardcoded in-memory array (`Promise.resolve(this.getProductsData())`) and performs all create/edit/delete operations against the local `products` signal. |
| 8 | **Empty Page** | `/empty`, `/pages/empty` | `Empty` | [`src/app/pages/empty/empty.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/empty/empty.ts) | **No API calls identified.** Static placeholder card; injects no services. |

---

## 5. API Usage Summary

### Metrics Overview

- **Total Unique Backend API Endpoints Identified (used by pages):** `22`
- **Total Page-Level API Usages Across All Pages:** `48`
- **Breakdown of Unique Endpoints by HTTP Method:**
  - **GET Endpoints:** `12` (`/api/tickets`, `/api/tickets/:ticketId`, `/api/cycles`, `/api/cycles/:cycleId/service-info`, `/api/users`, `/api/misc/roles`, `/api/misc/users`, `/api/misc/statuses`, `/api/misc/priorities`, `/api/misc/groups`, `/api/misc/customers`, `/api/misc/customers/:customerId/cycles`)
  - **POST Endpoints:** `7` (`/api/auth/login`, `/api/auth/forgot-password`, `/api/auth/reset-password/:token`, `/api/tickets`, `/api/customers`, `/api/cycles`, `/api/users`)
  - **PUT / PATCH Endpoints:** `2` (`PUT /api/tickets/:ticketId`, `PUT /api/users/:id`; `0` PATCH endpoints)
  - **DELETE Endpoints:** `1` (`DELETE /api/users/:id`)

*(Additional non-page HTTP / unused service notes: `AppConfigService.loadAppConfig()` calls `GET config.json` once during app bootstrap. Three backend methods defined in services — `TicketService.getAssignedTickets()` [`GET /api/tickets/assigned`], `DemoService.getDemoRequests()` [`GET /api/demo-requests`], and `DemoService.bookDemo()` [`POST /api/demo-requests`] — have zero callers across all pages.)*

### Pages with Highest API Usage

1. **Service Ticket Form** (`ServiceFormComponent` — `/services/new`, `/services/create`, `/services/:id/edit`, `/services/edit/:id`): **`11`** API usages
2. **Service Management List** (`ServicesListComponent` — `/services`): **`9`** API usages
3. **Technicians & Mechanics List** (`TechniciansListComponent` — `/technicians`): **`7`** API usages
4. **Workshop Operations Dashboard** (`ServiceDashboardComponent` — `/`, `/admin`, `/dashboard`): **`5`** API usages
5. **Customer Detail Profile** (`CustomerDetailComponent`), **Bicycle Fleet / Create** (`BicyclesListComponent`), and **Technician Detail Profile** (`TechnicianDetailComponent`): **`3`** API usages each

### APIs Shared Across Multiple Pages

| Shared API Endpoint | HTTP Method | Usage Count (Pages) | Pages Using This Endpoint |
|---|---|---|---|
| `/api/tickets` | `GET` | `7` | Workshop Operations Dashboard, Service Management List, Service Ticket Form *(indirectly via `createTicket`)*, Customer Detail Profile, Bicycle Detail Profile, Technicians & Mechanics List, Technician Detail Profile |
| `/api/misc/customers` | `GET` | `6` | Workshop Operations Dashboard, Service Management List, Service Ticket Form, Customer Directory, Customer Detail Profile, Bicycle Fleet / Create Bicycle |
| `/api/misc/users` | `GET` | `4` | Workshop Operations Dashboard, Service Management List, Service Ticket Form, Technician Detail Profile |
| `/api/misc/statuses` | `GET` | `3` | Workshop Operations Dashboard, Service Management List, Service Ticket Form |
| `/api/misc/priorities` | `GET` | `3` | Workshop Operations Dashboard, Service Management List, Service Ticket Form |
| `/api/misc/roles` | `GET` | `3` | Service Management List, Service Ticket Form, Technicians & Mechanics List |
| `/api/misc/groups` | `GET` | `3` | Service Management List, Service Ticket Form, Technicians & Mechanics List |
| `/api/misc/customers/:customerId/cycles` | `GET` | `3` | Service Management List, Service Ticket Form, Customer Detail Profile |
| `/api/tickets/:ticketId` | `PUT` | `2` | Service Management List, Service Ticket Form |
| `/api/users` | `GET` | `2` | Technicians & Mechanics List, Technician Detail Profile |

---

## 6. Unresolved API References

No unresolved API endpoints were found among the active registered pages. All HTTP calls initiated by pages trace cleanly to concrete `HttpClient` requests in [`auth.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/common/services/auth.service.ts), [`ticket.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/ticket.service.ts), [`customer.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/customer.service.ts), [`cycle.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/cycle.service.ts), [`user.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/user.service.ts), and [`misc.service.ts`](file:///Users/shyamsv/Desktop/cycle/src/app/services/misc.service.ts).

*(Note: [`CustomerDetailComponent`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/customers/customer-detail.component.ts#L230-L249) and [`TodayScheduleWidget`](file:///Users/shyamsv/Desktop/cycle/src/app/pages/service-dashboard/today-schedule.component.ts#L71-L73) display UI notices mentioning `GET /api/appointments` and `GET /api/payments` as unsupported by the backend; neither endpoint is called anywhere in the codebase.)*
