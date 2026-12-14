import { Routes } from '@angular/router';
import { AppLayout } from './layout/component/app.layout';
import { ServiceDashboardComponent } from './pages/service-dashboard/service-dashboard.component';
import { ServicesListComponent } from './pages/services-mgmt/services-list.component';
import { ServiceFormComponent } from './pages/services-mgmt/service-form.component';
import { CustomersListComponent } from './pages/customers/customers-list.component';
import { CustomerDetailComponent } from './pages/customers/customer-detail.component';
import { BicyclesListComponent } from './pages/bicycles/bicycles-list.component';
import { BicycleDetailComponent } from './pages/bicycles/bicycle-detail.component';
import { TechniciansListComponent } from './pages/technicians/technicians-list.component';
import { TechnicianDetailComponent } from './pages/technicians/technician-detail.component';
import { Landing } from './pages/landing/landing';
import { AdminLoginComponent } from './pages/auth/admin-login.component';
import { NotFoundComponent } from './pages/notfound/notfound';
import { adminGuard } from './common/guards/admin.guard';
import { authGuard } from './common/guards/auth.guard';
import { Documentation } from './pages/documentation/documentation';
import { Crud } from './pages/crud/crud';
import { Empty } from './pages/empty/empty';
import { Login } from './pages/auth/login';
import { Access } from './pages/auth/access';
import { Error } from './pages/auth/error';

export const routes: Routes = [
  {
    path: 'admin/login',
    component: AdminLoginComponent,
    title: 'Admin Portal Login | Cycle Service Center'
  },
  {
    path: 'landing',
    component: Landing,
    title: 'Cycle Service Center • Premium Workshop & Maintenance'
  },
  {
    path: 'login',
    component: Login,
    title: 'Customer Login | Cycle Service Center'
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./pages/auth/forgot-password.component').then((m) => m.ForgotPasswordComponent),
    title: 'Forgot Password | Freewheel Factory'
  },
  {
    path: 'resetpassword',
    loadComponent: () => import('./pages/auth/reset-password.component').then((m) => m.ResetPasswordComponent),
    title: 'Reset Password | Freewheel Factory'
  },
  {
    path: 'resetpassword/:token',
    loadComponent: () => import('./pages/auth/reset-password.component').then((m) => m.ResetPasswordComponent),
    title: 'Reset Password | Freewheel Factory'
  },
  {
    path: 'activate',
    loadComponent: () => import('./pages/auth/activate-account.component').then((m) => m.ActivateAccountComponent),
    title: 'Activate Account | Freewheel Factory'
  },
  {
    path: 'activate/:token',
    loadComponent: () => import('./pages/auth/activate-account.component').then((m) => m.ActivateAccountComponent),
    title: 'Activate Account | Freewheel Factory'
  },
  { path: 'auth/login', component: AdminLoginComponent },
  { path: 'auth/access', component: Access, title: 'Access Denied' },
  { path: 'auth/error', component: Error, title: 'System Error' },

  // Bicycle Service Management Routes (Base Protected by AuthGuard)
  {
    path: '',
    component: AppLayout,
    canActivate: [authGuard],
    children: [
      // Primary Operational Dashboard (Admin Only)
      { path: '', component: ServiceDashboardComponent, canActivate: [adminGuard], title: 'Dashboard | Cycle Service Center' },
      { path: 'admin', component: ServiceDashboardComponent, canActivate: [adminGuard], title: 'Admin Workspace | Cycle Service Center' },
      { path: 'dashboard', component: ServiceDashboardComponent, canActivate: [adminGuard], title: 'Dashboard | Cycle Service Center' },

      // Services (Accessible to both Admin and User)
      { path: 'services', component: ServicesListComponent, title: 'Services | Cycle Service Center' },
      { path: 'services/new', component: ServiceFormComponent, title: 'Create Service Ticket | Cycle Service Center' },
      { path: 'services/create', component: ServiceFormComponent, title: 'Create Service Ticket | Cycle Service Center' },
      { path: 'services/:id/edit', component: ServiceFormComponent, title: 'Edit Service Ticket | Cycle Service Center' },
      { path: 'services/edit/:id', component: ServiceFormComponent, title: 'Edit Service Ticket | Cycle Service Center' },

      // Appointments (Admin Only)
      // { path: 'appointments', component: AppointmentsListComponent, canActivate: [adminGuard], title: 'Appointments | Cycle Service Center' },
      // { path: 'appointments/new', component: AppointmentFormComponent, canActivate: [adminGuard], title: 'New Appointment | Cycle Service Center' },

      // Service Jobs (Redirected to unified Services Management)
      { path: 'service-jobs', redirectTo: 'services', pathMatch: 'full' },
      {
        path: 'service-history',
        loadComponent: () => import('./pages/service-history/service-history-list.component').then((m) => m.ServiceHistoryListComponent),
        title: 'Service History | Cycle Service Center'
      },

      // Customers (Accessible to both - User sees direct create interface)
      { path: 'customers', component: CustomersListComponent, title: 'Customers | Cycle Service Center' },
      { path: 'customers/:id', component: CustomerDetailComponent, canActivate: [adminGuard], title: 'Customer Profile | Cycle Service Center' },

      // Bicycles (Accessible to both - User sees direct create interface)
      { path: 'bicycles', component: BicyclesListComponent, title: 'Bicycle Fleet | Cycle Service Center' },
      { path: 'bicycles/:id', component: BicycleDetailComponent, canActivate: [adminGuard], title: 'Bicycle Profile | Cycle Service Center' },

      // Technicians (Admin Only)
      { path: 'technicians', component: TechniciansListComponent, canActivate: [adminGuard], title: 'Technicians | Cycle Service Center' },
      { path: 'technicians/:id', component: TechnicianDetailComponent, canActivate: [adminGuard], title: 'Technician Profile | Cycle Service Center' },

      // Settings (Role-aware for both Admin and User)
      // { path: 'settings', component: WorkshopSettingsComponent, title: 'Settings | Cycle Service Center' },

      // Template & UIKit Demo Pages (Admin Only)
      { path: 'documentation', component: Documentation, canActivate: [adminGuard] },
      { path: 'crud', component: Crud, canActivate: [adminGuard] },
      { path: 'empty', component: Empty, canActivate: [adminGuard] },
      { path: 'pages/crud', component: Crud, canActivate: [adminGuard] },
      { path: 'pages/empty', component: Empty, canActivate: [adminGuard] },
      { path: 'pages/notfound', component: NotFoundComponent },
    ],
  },

  // 404 Not Found Handling
  {
    path: 'notfound',
    component: NotFoundComponent,
    title: '404 - Page Not Found | Cycle Service Center'
  },
  {
    path: '**',
    component: NotFoundComponent,
    title: '404 - Page Not Found | Cycle Service Center'
  },
];
