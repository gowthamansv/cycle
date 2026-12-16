import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { MultiSelectModule } from 'primeng/multiselect';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { MessageModule } from 'primeng/message';
import { CheckboxModule } from 'primeng/checkbox';
import { UserService } from '../../services/user.service';
import { MiscService } from '../../services/misc.service';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { CreateUserRequest, UpdateUserRequest, UserResponse, UserWorkloadDto, MiscUser } from '../../models/api.models';

@Component({
  selector: 'app-technicians-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    SelectButtonModule,
    MultiSelectModule,
    TagModule,
    DialogModule,
    TooltipModule,
    MessageModule,
    CheckboxModule
  ],
  template: `
    <div class="flex flex-col gap-6">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-surface-0 dark:bg-surface-900 p-6 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">Technicians & Mechanics</h1>
            <span class="text-xs px-2.5 py-1 rounded-full font-semibold bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300">
              {{ users().length }} Staff Members
            </span>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <p-button
            label="Refresh"
            icon="pi pi-refresh"
            [outlined]="true"
            severity="secondary"
            size="small"
            [loading]="userService.isLoading()"
            (click)="loadStaff()"
          ></p-button>

          <p-button
            *ngIf="authService.isAdmin()"
            label="+ Add Staff / User"
            icon="pi pi-user-plus"
            (click)="openAddUserModal()"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold shadow-sm"
            size="small"
          ></p-button>
        </div>
      </div>

      <!-- Quick Metrics Ribbon -->
      <div class="grid grid-cols-12 gap-4">
        <div class="col-span-6 sm:col-span-3">
          <div class="card p-3 mb-0 shadow-sm border border-surface-200 dark:border-surface-700 flex items-center justify-between">
            <div>
              <span class="text-xs text-muted-color uppercase font-semibold">Total Staff</span>
              <div class="text-xl font-bold text-surface-900 dark:text-surface-0">{{ users().length }}</div>
            </div>
            <div class="w-8 h-8 rounded bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center text-blue-600">
              <i class="pi pi-users"></i>
            </div>
          </div>
        </div>

        <div class="col-span-6 sm:col-span-3">
          <div class="card p-3 mb-0 shadow-sm border border-surface-200 dark:border-surface-700 flex items-center justify-between">
            <div>
              <span class="text-xs text-muted-color uppercase font-semibold">Staff With Active Tasks</span>
              <div class="text-xl font-bold text-amber-600 dark:text-amber-400">{{ staffWithActiveJobsCount() }}</div>
            </div>
            <div class="w-8 h-8 rounded bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600">
              <i class="pi pi-wrench"></i>
            </div>
          </div>
        </div>

        <div class="col-span-6 sm:col-span-3">
          <div class="card p-3 mb-0 shadow-sm border border-surface-200 dark:border-surface-700 flex items-center justify-between">
            <div>
              <span class="text-xs text-muted-color uppercase font-semibold">Available Staff</span>
              <div class="text-xl font-bold text-emerald-600 dark:text-emerald-400">{{ availableStaffCount() }}</div>
            </div>
            <div class="w-8 h-8 rounded bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600">
              <i class="pi pi-check-circle"></i>
            </div>
          </div>
        </div>

        <div class="col-span-6 sm:col-span-3">
          <div class="card p-3 mb-0 shadow-sm border border-surface-200 dark:border-surface-700 flex items-center justify-between">
            <div>
              <span class="text-xs text-muted-color uppercase font-semibold">Assigned Tickets</span>
              <div class="text-xl font-bold text-purple-600 dark:text-purple-400">{{ totalAssignedTicketsCount() }}</div>
            </div>
            <div class="w-8 h-8 rounded bg-purple-100 dark:bg-purple-950/60 flex items-center justify-center text-purple-600">
              <i class="pi pi-ticket"></i>
            </div>
          </div>
        </div>
      </div>

      <div *ngIf="workloadError()" class="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200 text-xs flex items-center justify-between gap-2">
        <span><i class="pi pi-times-circle mr-2"></i>Unable to load staff workload counts from /api/users/workload.</span>
        <p-button label="Retry" size="small" severity="danger" [outlined]="true" (onClick)="loadStaff()"></p-button>
      </div>

      <!-- Technicians Table -->
      <div class="card p-0 shadow-sm border border-surface-200 dark:border-surface-700 overflow-hidden">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-b border-surface-200 dark:border-surface-700 bg-surface-50/50 dark:bg-surface-900">
          <div class="flex flex-wrap items-center gap-3">
            <p-selectbutton
              [options]="statusFilterOptions"
              [ngModel]="statusFilter()"
              (ngModelChange)="statusFilter.set($event || 'all')"
              optionLabel="label"
              optionValue="value"
              [allowEmpty]="false"
              size="small"
              ariaLabel="Filter staff by status"
            ></p-selectbutton>
            <span *ngIf="hasAnyAmbiguousLifecycleState()" class="text-xs text-amber-600 dark:text-amber-400 font-medium">
              Lifecycle compatibility mode: server omitted pending-activation status; ambiguous actions are disabled.
            </span>
          </div>
          <div class="text-xs text-muted-color font-medium">
            Showing {{ filteredUsers().length }} of {{ users().length }} non-deleted staff
          </div>
        </div>

        <p-table
          [value]="filteredUsers()"
          [loading]="userService.isLoading()"
          [paginator]="true"
          [rows]="10"
          [rowsPerPageOptions]="[5, 10, 15, 20]"
          [rowHover]="true"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th style="min-width: 14rem">Staff Member</th>
              <th style="min-width: 14rem">Email & Contact</th>
              <th style="min-width: 8rem" class="text-center">Active Jobs</th>
              <th style="min-width: 9rem" class="text-center">Completed</th>
              <th style="min-width: 8rem">Status</th>
              <th style="min-width: 9rem" class="text-center">Actions</th>
            </tr>
          </ng-template>

          <ng-template #body let-user>
            <tr>
              <td>
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold flex items-center justify-center text-xs shrink-0">
                    {{ getUserInitials(user) }}
                  </div>
                  <div>
                    <a [routerLink]="['/technicians', user.id]" class="font-bold text-surface-900 dark:text-surface-0 text-sm hover:text-primary hover:underline">
                      {{ getUserFullName(user) }}
                    </a>
                    <div class="text-[11px] text-muted-color font-mono">ID: #{{ user.id ? (user.id.substring(0, 8) | uppercase) : 'N/A' }}</div>
                    <div class="flex flex-wrap gap-1 mt-1" *ngIf="getUserRoles(user).length > 0">
                      <span *ngFor="let role of getUserRoles(user)" class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300">
                        {{ role }}
                      </span>
                    </div>
                  </div>
                </div>
              </td>
              <td>
                <div class="text-xs font-mono text-surface-800 dark:text-surface-200">{{ user.email || '—' }}</div>
                <div *ngIf="user.phoneNumber" class="text-[11px] text-muted-color mt-0.5 flex items-center gap-1">
                  <i class="pi pi-phone text-[10px]"></i>{{ user.phoneNumber }}
                </div>
              </td>
              <td class="text-center">
                <span class="inline-flex items-center justify-center font-bold text-xs bg-orange-100 dark:bg-orange-950/60 text-orange-600 px-2.5 py-0.5 rounded-full">
                  {{ getActiveJobsForUser(user.id) }}
                </span>
              </td>
              <td class="text-center">
                <span class="font-semibold text-xs text-surface-700 dark:text-surface-300">
                  {{ getCompletedJobsForUser(user.id) }}
                </span>
              </td>
              <td>
                <p-tag
                  [value]="getUserStatusLabel(user)"
                  [severity]="getUserStatusSeverity(user)"
                  styleClass="text-xs"
                ></p-tag>
              </td>
              <td class="text-center">
                <div class="flex items-center justify-center gap-1">
                  <p-button
                    icon="pi pi-eye"
                    [rounded]="true"
                    [text]="true"
                    severity="secondary"
                    size="small"
                    pTooltip="View Staff Profile & Workload"
                    [routerLink]="['/technicians', user.id]"
                  ></p-button>

                  <p-button
                    *ngIf="authService.isAdmin() && user.isActive"
                    icon="pi pi-ban"
                    [rounded]="true"
                    [text]="true"
                    severity="warn"
                    size="small"
                    [pTooltip]="isSelfUser(user) ? 'You cannot deactivate your own account' : 'Deactivate Staff Account (Reversible)'"
                    [disabled]="isSubmitting || isDeleting || isSelfUser(user)"
                    (click)="openDeactivateUserDialog(user)"
                  ></p-button>

                  <p-button
                    *ngIf="authService.isAdmin() && isUserAdminInactive(user)"
                    icon="pi pi-check-circle"
                    [rounded]="true"
                    [text]="true"
                    severity="success"
                    size="small"
                    pTooltip="Reactivate Staff Account"
                    [disabled]="isSubmitting || isDeleting"
                    (click)="openReactivateUserDialog(user)"
                  ></p-button>

                  <p-button
                    *ngIf="authService.isAdmin() && isUserPending(user)"
                    icon="pi pi-envelope"
                    [rounded]="true"
                    [text]="true"
                    severity="warn"
                    size="small"
                    pTooltip="Resend Activation Email (Pending Onboarding Only)"
                    [disabled]="isSubmitting || isDeleting"
                    (click)="resendActivationEmail(user)"
                  ></p-button>

                  <p-button
                    icon="pi pi-pencil"
                    [rounded]="true"
                    [text]="true"
                    severity="info"
                    size="small"
                    pTooltip="Edit Technician"
                    [disabled]="isSubmitting || isDeleting"
                    (click)="openEditUserModal(user)"
                  ></p-button>

                  <p-button
                    icon="pi pi-trash"
                    [rounded]="true"
                    [text]="true"
                    severity="danger"
                    size="small"
                    [pTooltip]="isSelfUser(user) ? 'You cannot delete your own account' : 'Soft-Delete Staff Account'"
                    [disabled]="isSubmitting || isDeleting || isSelfUser(user)"
                    (click)="openDeleteUserDialog(user)"
                  ></p-button>
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template #emptymessage>
            <tr>
              <td colspan="6" class="text-center p-8 text-muted-color">
                <i class="pi pi-user-times text-4xl mb-3 block text-surface-400"></i>
                <div class="font-medium text-surface-700 dark:text-surface-300">No staff members found.</div>
                <div class="text-xs text-muted-color mt-1">No user records currently returned by GET /api/users.</div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>

    <!-- Add Staff / User Modal (POST /api/users) -->
    <p-dialog
      [(visible)]="addUserDialogVisible"
      header="Register New Staff / Technician"
      [modal]="true"
      [style]="{ width: '90vw', maxWidth: '560px' }"
      [draggable]="false"
    >
      <div class="space-y-4 pt-2">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">First Name *</label>
            <input pInputText [(ngModel)]="newUser.firstName" placeholder="First Name" class="w-full" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Last Name</label>
            <input pInputText [(ngModel)]="newUser.lastName" placeholder="Last Name" class="w-full" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Email Address *</label>
            <input pInputText type="email" [(ngModel)]="newUser.email" placeholder="staff@example.com" class="w-full" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Phone Number *</label>
            <input pInputText [(ngModel)]="newUser.phoneNumber" placeholder="+1 (555) 000-0000" class="w-full" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Password *</label>
          <input pInputText type="password" [(ngModel)]="newUser.password" placeholder="At least 8 characters" class="w-full" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Roles (from /api/misc/roles) *</label>
          <p-multiselect
            [options]="roleOptions"
            [(ngModel)]="newUser.roleIds"
            optionLabel="label"
            optionValue="value"
            placeholder="Select Roles"
            appendTo="body"
            styleClass="w-full"
          ></p-multiselect>
        </div>

        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Groups / Departments (from /api/misc/groups)</label>
          <p-multiselect
            [options]="groupOptions"
            [(ngModel)]="newUser.groupIds"
            optionLabel="label"
            optionValue="value"
            placeholder="Select Workshop Groups"
            appendTo="body"
            styleClass="w-full"
          ></p-multiselect>
        </div>

        <div class="flex items-center gap-2 pt-1">
          <p-checkbox [(ngModel)]="newUser.isActive" [binary]="true" inputId="newIsActive"></p-checkbox>
          <label for="newIsActive" class="text-sm font-medium text-surface-700 dark:text-surface-300 cursor-pointer">Active Staff Member</label>
        </div>

        <div class="flex justify-end gap-2 pt-3 border-t border-surface-200 dark:border-surface-700">
          <p-button label="Cancel" severity="secondary" [outlined]="true" [disabled]="isSubmitting" (click)="addUserDialogVisible = false"></p-button>
          <p-button label="Create Technician" icon="pi pi-check" [loading]="isSubmitting" (click)="saveUser()"></p-button>
        </div>
      </div>
    </p-dialog>

    <!-- Edit Staff / Technician Modal (PUT /api/users/{id}) -->
    <p-dialog
      [(visible)]="editUserDialogVisible"
      header="Edit Technician / Staff User"
      [modal]="true"
      [style]="{ width: '90vw', maxWidth: '560px' }"
      [draggable]="false"
    >
      <div class="space-y-4 pt-2">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">First Name *</label>
            <input pInputText [(ngModel)]="editUser.firstName" placeholder="First Name" class="w-full" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Last Name</label>
            <input pInputText [(ngModel)]="editUser.lastName" placeholder="Last Name" class="w-full" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Email Address *</label>
            <input pInputText type="email" [(ngModel)]="editUser.email" placeholder="staff@example.com" class="w-full" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Phone Number *</label>
            <input pInputText [(ngModel)]="editUser.phoneNumber" placeholder="+1 (555) 000-0000" class="w-full" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">
            New Password <span class="text-xs font-normal text-muted-color lowercase">(leave blank to keep unchanged)</span>
          </label>
          <input pInputText type="password" [(ngModel)]="editUser.password" placeholder="Leave blank to keep existing password" class="w-full" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Roles (from /api/misc/roles)</label>
          <p-multiselect
            [options]="roleOptions"
            [(ngModel)]="editUser.roleIds"
            optionLabel="label"
            optionValue="value"
            placeholder="Select Roles"
            appendTo="body"
            styleClass="w-full"
          ></p-multiselect>
        </div>

        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Groups / Departments (from /api/misc/groups)</label>
          <p-multiselect
            [options]="groupOptions"
            [(ngModel)]="editUser.groupIds"
            optionLabel="label"
            optionValue="value"
            placeholder="Select Workshop Groups"
            appendTo="body"
            styleClass="w-full"
          ></p-multiselect>
        </div>

        <div class="flex flex-col gap-1 pt-1">
          <div class="flex items-center gap-2">
            <p-checkbox
              [(ngModel)]="editUser.isActive"
              [binary]="true"
              inputId="editIsActive"
              [disabled]="editUserIsPending || editUserHasAmbiguousState"
            ></p-checkbox>
            <label for="editIsActive" class="text-sm font-medium text-surface-700 dark:text-surface-300 cursor-pointer">Active Staff Member</label>
          </div>
          <small *ngIf="editUserIsPending" class="text-xs text-amber-600 dark:text-amber-400">
            Pending onboarding accounts must complete activation via their email link and cannot be activated directly.
          </small>
        </div>

        <div class="flex justify-end gap-2 pt-3 border-t border-surface-200 dark:border-surface-700">
          <p-button label="Cancel" severity="secondary" [outlined]="true" [disabled]="isSubmitting" (click)="editUserDialogVisible = false"></p-button>
          <p-button label="Save Changes" icon="pi pi-check" [loading]="isSubmitting" (click)="updateUser()"></p-button>
        </div>
      </div>
    </p-dialog>

    <!-- Deactivate Confirmation Modal (PUT /api/users/{id} isActive: false) -->
    <p-dialog
      [(visible)]="deactivateUserDialogVisible"
      header="Deactivate Staff Account"
      [modal]="true"
      [style]="{ width: '90vw', maxWidth: '480px' }"
      [draggable]="false"
    >
      <div class="flex items-start gap-4 pt-2">
        <div class="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center shrink-0">
          <i class="pi pi-ban text-lg"></i>
        </div>
        <div>
          <p class="text-sm text-surface-800 dark:text-surface-200 leading-relaxed">
            Deactivate <span class="font-bold text-surface-900 dark:text-surface-0">{{ lifecycleTargetName }}</span>?
          </p>
          <p class="text-xs text-muted-color mt-2">
            This action is <strong>reversible</strong>. The user will be blocked from signing in and excluded from new ticket assignments, while their role/service-centre relationships and historical records are preserved.
          </p>
        </div>
      </div>
      <ng-template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <p-button
            label="Cancel"
            severity="secondary"
            [outlined]="true"
            [disabled]="isSubmitting"
            (click)="deactivateUserDialogVisible = false"
          ></p-button>
          <p-button
            label="Deactivate"
            severity="warn"
            icon="pi pi-ban"
            [loading]="isSubmitting"
            (click)="confirmDeactivateUser()"
          ></p-button>
        </div>
      </ng-template>
    </p-dialog>

    <!-- Reactivate Confirmation Modal (PUT /api/users/{id} isActive: true) -->
    <p-dialog
      [(visible)]="reactivateUserDialogVisible"
      header="Reactivate Staff Account"
      [modal]="true"
      [style]="{ width: '90vw', maxWidth: '480px' }"
      [draggable]="false"
    >
      <div class="flex items-start gap-4 pt-2">
        <div class="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
          <i class="pi pi-check-circle text-lg"></i>
        </div>
        <div>
          <p class="text-sm text-surface-800 dark:text-surface-200 leading-relaxed">
            Reactivate <span class="font-bold text-surface-900 dark:text-surface-0">{{ lifecycleTargetName }}</span>?
          </p>
          <p class="text-xs text-muted-color mt-2">
            This restores account login and technician assignment eligibility. Previously revoked sessions and tokens will remain invalid; the user must sign in again.
          </p>
        </div>
      </div>
      <ng-template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <p-button
            label="Cancel"
            severity="secondary"
            [outlined]="true"
            [disabled]="isSubmitting"
            (click)="reactivateUserDialogVisible = false"
          ></p-button>
          <p-button
            label="Reactivate"
            severity="success"
            icon="pi pi-check"
            [loading]="isSubmitting"
            (click)="confirmReactivateUser()"
          ></p-button>
        </div>
      </ng-template>
    </p-dialog>

    <!-- Delete Confirmation Modal (DELETE /api/users/{id}) -->
    <p-dialog
      [(visible)]="deleteUserDialogVisible"
      header="Confirm Soft Deletion"
      [modal]="true"
      [style]="{ width: '90vw', maxWidth: '460px' }"
      [draggable]="false"
    >
      <div class="flex items-start gap-4 pt-2">
        <div class="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 flex items-center justify-center shrink-0">
          <i class="pi pi-exclamation-triangle text-lg"></i>
        </div>
        <div>
          <p class="text-sm text-surface-800 dark:text-surface-200 leading-relaxed">
            Are you sure you want to permanently soft-delete <span class="font-bold text-surface-900 dark:text-surface-0">{{ technicianToDeleteName }}</span>? This cannot be reversed through the UI.
          </p>
          <p class="text-xs text-muted-color mt-2">
            The account will be removed from normal user management and assignment selectors, while historical tickets and audit logs are preserved. For a temporary pause, use <strong>Deactivate</strong> instead.
          </p>
        </div>
      </div>
      <ng-template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <p-button
            label="Cancel"
            severity="secondary"
            [outlined]="true"
            [disabled]="isDeleting"
            (click)="deleteUserDialogVisible = false"
          ></p-button>
          <p-button
            label="Delete"
            severity="danger"
            icon="pi pi-trash"
            [loading]="isDeleting"
            (click)="confirmDeleteUser()"
          ></p-button>
        </div>
      </ng-template>
    </p-dialog>
  `
})
export class TechniciansListComponent implements OnInit {
  protected userService = inject(UserService);
  protected miscService = inject(MiscService);
  protected authService = inject(AuthService);
  private notificationService = inject(AppNotificationService);

  users = this.userService.users;
  workloadByUser = signal<Map<string, UserWorkloadDto>>(new Map());
  workloadError = signal<boolean>(false);

  addUserDialogVisible = false;
  editUserDialogVisible = false;
  deactivateUserDialogVisible = false;
  reactivateUserDialogVisible = false;
  deleteUserDialogVisible = false;

  statusFilter = signal<'all' | 'active' | 'inactive' | 'pending'>('all');
  statusFilterOptions: { label: string; value: 'all' | 'active' | 'inactive' | 'pending' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' },
    { label: 'Pending Activation', value: 'pending' }
  ];

  filteredUsers = computed(() => {
    const filter = this.statusFilter();
    const list = this.users();
    if (filter === 'active') return list.filter((u) => u.isActive);
    if (filter === 'inactive') return list.filter((u) => this.isUserAdminInactive(u));
    if (filter === 'pending') return list.filter((u) => this.isUserPending(u));
    return list;
  });

  editUserIsPending = false;
  editUserHasAmbiguousState = false;

  isSubmitting = false;
  isDeleting = false;
  technicianToDelete: UserResponse | null = null;
  lifecycleTarget: UserResponse | null = null;

  newUser = {
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    roleIds: [] as string[],
    groupIds: [] as string[],
    isActive: true
  };

  editUser = {
    id: '',
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    roleIds: [] as string[],
    groupIds: [] as string[],
    isActive: true
  };

  roleOptions: { label: string; value: string }[] = [];
  groupOptions: { label: string; value: string }[] = [];

  ngOnInit(): void {
    this.loadStaff();
    this.loadLookups();
  }

  loadStaff(): void {
    this.refreshUsersOnly();
    this.loadWorkload();
  }

  private loadWorkload(): void {
    this.workloadError.set(false);
    this.userService.getWorkload().subscribe({
      next: (rows) => {
        const map = new Map<string, UserWorkloadDto>();
        for (const row of rows || []) {
          map.set(row.userId, row);
        }
        this.workloadByUser.set(map);
      },
      error: () => {
        this.workloadError.set(true);
        this.workloadByUser.set(new Map());
      }
    });
  }

  private refreshUsersOnly(): void {
    this.userService.getUsers().subscribe({
      next: (data) => {
        this.syncActiveMiscUsers(data || []);
      },
      error: (err) => {
        this.notificationService.handleApiError('load staff members', err, 'Unable to load technicians list from server.');
      }
    });
  }

  private syncActiveMiscUsers(list: UserResponse[]): void {
    // Sync only active, technician-eligible staff into miscService.users so inactive/pending/non-tech users are not exposed as assignable technicians
    this.miscService.users.set(
      list
        .filter((u) => {
          if (!u.isActive) return false;
          if (!u.roles || u.roles.length === 0) return true;
          return u.roles.some((r: any) => {
            const name = (typeof r === 'string' ? r : r.name || '').toLowerCase();
            return name === 'employee' || name === 'technician';
          });
        })
        .map((u) => ({
          id: u.id,
          firstName: u.firstName,
          lastName: u.lastName,
          email: u.email
        }))
    );
  }

  isUserPending(user: UserResponse): boolean {
    return !user.isActive && user.isPendingActivation === true;
  }

  isUserAdminInactive(user: UserResponse): boolean {
    return !user.isActive && user.isPendingActivation === false;
  }

  hasAmbiguousLifecycleState(user: UserResponse): boolean {
    return !user.isActive && typeof user.isPendingActivation !== 'boolean';
  }

  hasAnyAmbiguousLifecycleState(): boolean {
    return this.users().some((u) => this.hasAmbiguousLifecycleState(u));
  }

  getUserStatusLabel(user: UserResponse): string {
    if (user.isActive) return 'Active Staff';
    if (this.isUserPending(user)) return 'Pending Activation';
    if (this.isUserAdminInactive(user)) return 'Inactive';
    return 'Inactive (Legacy API)';
  }

  getUserStatusSeverity(user: UserResponse): 'success' | 'warn' | 'danger' | 'secondary' {
    if (user.isActive) return 'success';
    if (this.isUserPending(user)) return 'warn';
    if (this.isUserAdminInactive(user)) return 'danger';
    return 'secondary';
  }

  isSelfUser(user: UserResponse): boolean {
    const currentId = this.authService.currentUser?.()?.id;
    return !!currentId && currentId === user.id;
  }

  private loadLookups(): void {
    this.miscService.getRoles().subscribe({
      next: (roles) => {
        this.roleOptions = (roles || []).map(r => ({ label: r.name, value: r.id }));
        if (this.roleOptions.length > 0 && this.newUser.roleIds.length === 0) {
          this.newUser.roleIds = [this.roleOptions[0].value];
        }
      },
      error: () => {
        this.roleOptions = [];
      }
    });

    this.miscService.getGroups().subscribe({
      next: (groups) => {
        this.groupOptions = (groups || []).map(g => ({ label: g.name, value: g.id }));
      },
      error: () => {
        this.groupOptions = [];
      }
    });
  }

  getUserFullName(user: UserResponse | MiscUser): string {
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : (user.email || 'Staff Member');
  }

  getUserInitials(user: UserResponse | MiscUser): string {
    const first = user.firstName ? user.firstName.charAt(0).toUpperCase() : '';
    const last = user.lastName ? user.lastName.charAt(0).toUpperCase() : '';
    return first + last || (user.email ? user.email.charAt(0).toUpperCase() : 'S');
  }

  getUserRoles(user: UserResponse): string[] {
    if (!user.roles || user.roles.length === 0) return [];
    return user.roles.map((r: any) => typeof r === 'string' ? r : r.name).filter(Boolean);
  }

  getActiveJobsForUser(userId: string): number {
    return this.workloadByUser().get(userId)?.activeJobs ?? 0;
  }

  getCompletedJobsForUser(userId: string): number {
    return this.workloadByUser().get(userId)?.completedJobs ?? 0;
  }

  staffWithActiveJobsCount = computed(() => {
    let count = 0;
    for (const w of this.workloadByUser().values()) {
      if (w.activeJobs > 0) count++;
    }
    return count;
  });

  availableStaffCount = computed(() => {
    const totalActive = this.users().filter((u) => u.isActive).length;
    const busy = this.staffWithActiveJobsCount();
    return Math.max(0, totalActive - busy);
  });

  totalAssignedTicketsCount = computed(() => {
    let total = 0;
    for (const w of this.workloadByUser().values()) {
      total += (w.activeJobs || 0) + (w.completedJobs || 0);
    }
    return total;
  });

  openAddUserModal(): void {
    this.newUser = {
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      password: '',
      roleIds: this.roleOptions.length > 0 ? [this.roleOptions[0].value] : [],
      groupIds: [],
      isActive: true
    };
    this.addUserDialogVisible = true;
  }

  saveUser(): void {
    if (this.isSubmitting) return;

    if (!this.newUser.firstName.trim() || !this.newUser.email.trim() || !this.newUser.phoneNumber.trim()) {
      this.notificationService.showWarning(
        'Incomplete Details',
        'First Name, Email, and Phone Number are required.'
      );
      return;
    }

    if (this.newUser.password.trim().length > 0 && this.newUser.password.trim().length < 8) {
      this.notificationService.showWarning(
        'Password Too Short',
        'Password must be at least 8 characters long.'
      );
      return;
    }

    this.isSubmitting = true;
    const reqPayload: CreateUserRequest = {
      firstName: this.newUser.firstName.trim(),
      lastName: this.newUser.lastName.trim(),
      email: this.newUser.email.trim(),
      phoneNumber: this.newUser.phoneNumber.trim(),
      password: this.newUser.password.trim() || 'Temporary123!',
      roleIds: this.newUser.roleIds,
      groupIds: this.newUser.groupIds
    };

    this.userService.createUser(reqPayload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.addUserDialogVisible = false;

        this.notificationService.showApiSuccess(
          'create',
          'Technician',
          `Staff member ${this.newUser.firstName} ${this.newUser.lastName} registered successfully!`
        );

        this.refreshUsersOnly();
      },
      error: (err) => {
        this.isSubmitting = false;
        this.notificationService.handleApiError('create staff user', err);
      }
    });
  }

  openEditUserModal(user: UserResponse): void {
    const roleIds = (user.roles || []).map((r: any) => typeof r === 'string' ? r : r.id);
    const groupIds = (user.groups || []).map((g: any) => typeof g === 'string' ? g : g.id);

    this.editUser = {
      id: user.id,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      phoneNumber: user.phoneNumber || '',
      password: '', // Never populate existing password
      roleIds: roleIds.length > 0 ? roleIds : (this.roleOptions.length > 0 ? [this.roleOptions[0].value] : []),
      groupIds: groupIds,
      isActive: user.isActive !== false
    };
    this.editUserIsPending = this.isUserPending(user);
    this.editUserHasAmbiguousState = this.hasAmbiguousLifecycleState(user);

    this.editUserDialogVisible = true;
  }

  updateUser(): void {
    if (this.isSubmitting) return;

    if (!this.editUser.firstName.trim() || !this.editUser.email.trim() || !this.editUser.phoneNumber.trim()) {
      this.notificationService.showWarning(
        'Incomplete Details',
        'First Name, Email, and Phone Number are required.'
      );
      return;
    }

    if (this.editUser.password && this.editUser.password.trim().length > 0 && this.editUser.password.trim().length < 8) {
      this.notificationService.showWarning(
        'Password Too Short',
        'New password must be at least 8 characters long.'
      );
      return;
    }

    this.isSubmitting = true;
    const reqPayload: UpdateUserRequest = {
      id: this.editUser.id,
      firstName: this.editUser.firstName.trim(),
      lastName: this.editUser.lastName ? this.editUser.lastName.trim() : '',
      email: this.editUser.email.trim(),
      phoneNumber: this.editUser.phoneNumber.trim(),
      isActive: this.editUser.isActive,
      roleIds: this.editUser.roleIds || [],
      groupIds: this.editUser.groupIds || []
    };

    // Include password only if user explicitly typed a new one
    if (this.editUser.password && this.editUser.password.trim().length > 0) {
      reqPayload.password = this.editUser.password.trim();
    }

    this.userService.updateUser(this.editUser.id, reqPayload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.editUserDialogVisible = false;

        this.notificationService.showApiSuccess(
          'update',
          'Technician',
          `Technician ${this.editUser.firstName} ${this.editUser.lastName} updated successfully!`
        );

        this.refreshUsersOnly();
      },
      error: (err) => {
        this.isSubmitting = false;
        this.notificationService.handleApiError('update technician', err);
      }
    });
  }

  openDeactivateUserDialog(user: UserResponse): void {
    this.lifecycleTarget = user;
    this.deactivateUserDialogVisible = true;
  }

  openReactivateUserDialog(user: UserResponse): void {
    this.lifecycleTarget = user;
    this.reactivateUserDialogVisible = true;
  }

  get lifecycleTargetName(): string {
    return this.lifecycleTarget ? this.getUserFullName(this.lifecycleTarget) : 'Staff Member';
  }

  confirmDeactivateUser(): void {
    this.submitLifecycleStatusChange(false);
  }

  confirmReactivateUser(): void {
    this.submitLifecycleStatusChange(true);
  }

  private submitLifecycleStatusChange(targetIsActive: boolean): void {
    if (!this.lifecycleTarget || this.isSubmitting) return;

    const target = this.lifecycleTarget;
    if (!target.firstName?.trim() || !target.phoneNumber?.trim()) {
      this.notificationService.showWarning(
        'Incomplete Staff Record',
        'Use Edit Technician to provide required identity fields before changing status.'
      );
      return;
    }

    this.isSubmitting = true;
    // Preserve existing identity fields; omit roleIds/groupIds/serviceCenterIds so backend retains current relationships.
    const reqPayload: UpdateUserRequest = {
      id: target.id,
      firstName: target.firstName.trim(),
      lastName: target.lastName ? target.lastName.trim() : '',
      email: target.email ? target.email.trim() : '',
      phoneNumber: target.phoneNumber.trim(),
      isActive: targetIsActive
    };

    this.userService.updateUser(target.id, reqPayload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.deactivateUserDialogVisible = false;
        this.reactivateUserDialogVisible = false;
        this.lifecycleTarget = null;

        this.notificationService.showSuccess(
          targetIsActive ? 'Staff Reactivated' : 'Staff Deactivated',
          targetIsActive
            ? `${this.getUserFullName(target)} is now active and eligible for login and assignment.`
            : `${this.getUserFullName(target)} has been deactivated. Relationships and history are preserved.`
        );

        this.refreshUsersOnly();
      },
      error: (err) => {
        this.isSubmitting = false;
        this.notificationService.handleApiError(
          targetIsActive ? 'reactivate staff user' : 'deactivate staff user',
          err
        );
      }
    });
  }

  openDeleteUserDialog(user: UserResponse): void {
    this.technicianToDelete = user;
    this.deleteUserDialogVisible = true;
  }

  resendActivationEmail(user: UserResponse): void {
    if (this.isSubmitting || this.isDeleting) return;
    this.isSubmitting = true;
    this.userService.resendActivation(user.id).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        if (res.activationEmailSent) {
          this.notificationService.showSuccess('Activation Email Sent', res.message || 'Activation email resent.');
        } else {
          this.notificationService.showError('Delivery Warning', res.message || 'Token issued, but email delivery failed.');
        }
      },
      error: (err) => {
        this.isSubmitting = false;
        this.notificationService.handleApiError('resend activation email', err);
      }
    });
  }

  get technicianToDeleteName(): string {
    return this.technicianToDelete ? this.getUserFullName(this.technicianToDelete) : 'Technician';
  }

  confirmDeleteUser(): void {
    if (!this.technicianToDelete || this.isDeleting) return;

    const userId = this.technicianToDelete.id;
    const userName = this.technicianToDeleteName;
    this.isDeleting = true;

    this.userService.deleteUser(userId).subscribe({
      next: () => {
        this.isDeleting = false;
        this.deleteUserDialogVisible = false;
        this.technicianToDelete = null;

        this.notificationService.showApiSuccess(
          'delete',
          'Technician',
          `Technician "${userName}" was successfully deleted.`
        );

        this.syncActiveMiscUsers(this.users());
      },
      error: (err) => {
        this.isDeleting = false;
        this.notificationService.handleApiError('delete technician', err);
      }
    });
  }
}
