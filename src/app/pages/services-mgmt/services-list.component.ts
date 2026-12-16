import { Component, OnDestroy, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged, forkJoin, switchMap, takeUntil, catchError, of } from 'rxjs';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { TextareaModule } from 'primeng/textarea';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';

import QRCode from 'qrcode';
import { TicketService } from '../../services/ticket.service';
import { MiscService } from '../../services/misc.service';
import { FreewheelCatalogService } from '../../services/freewheel-catalog.service';
import { AppConfigService } from '../../app.config.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { AuthService } from '../../common/services/auth.service';
import { PosthogService } from '../../services/posthog.service';
import {
  TicketResponseDto,
  UpdateTicketRequest,
  CreateTicketRequest,
  MiscStatus,
  MiscPriority,
  MiscUser,
  MiscCustomer
} from '../../models/api.models';
import { Bicycle } from '../../models/cycle-management.models';

@Component({
  selector: 'app-services-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    MultiSelectModule,
    TagModule,
    DialogModule,
    TooltipModule,
    TextareaModule,
    ProgressSpinnerModule,
    MessageModule
  ],
  template: `
    <div class="flex flex-col gap-6 max-w-[1600px] mx-auto pb-10">

      <!-- ========================================================= -->
      <!-- 1. PAGE HEADER                                            -->
      <!-- ========================================================= -->
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-surface-0 dark:bg-surface-900 p-6 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-sm">
        <div>
          <div class="flex items-center gap-2 text-xs font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider mb-1">
            <i class="pi pi-wrench"></i> Operations
          </div>
          <h1 class="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">
            Service Management
          </h1>
          <p class="text-sm text-muted-color mt-1">
            Manage bicycle service tickets, intake inspections, specifications, technician workflows, and customer repair orders.
          </p>
        </div>

        <div class="flex items-center gap-3">
          <p-button
            label="Refresh"
            icon="pi pi-refresh"
            [outlined]="true"
            severity="secondary"
            (click)="loadData()"
            [loading]="isLoading()"
            size="small"
          ></p-button>

          <p-button
            label="Create Service"
            icon="pi pi-plus"
            routerLink="/services/new"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold shadow-sm"
            size="small"
          ></p-button>
        </div>
      </div>

      <!-- ========================================================= -->
      <!-- 2. SUMMARY CARDS (API-DRIVEN METRICS)                     -->
      <!-- ========================================================= -->
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <!-- Total Services -->
        <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex items-center justify-between">
          <div>
            <span class="text-xs font-semibold text-muted-color uppercase">Total Services</span>
            <div class="text-2xl font-bold text-surface-900 dark:text-surface-0 mt-1">
              {{ metrics().total }}
            </div>
          </div>
          <div class="w-10 h-10 rounded-lg bg-surface-100 dark:bg-surface-800 flex items-center justify-center text-surface-600 dark:text-surface-300">
            <i class="pi pi-list text-lg"></i>
          </div>
        </div>

        <!-- New / Waiting -->
        <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex items-center justify-between">
          <div>
            <span class="text-xs font-semibold text-muted-color uppercase">New</span>
            <div class="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
              {{ metrics().newCount }}
            </div>
          </div>
          <div class="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <i class="pi pi-clock text-lg"></i>
          </div>
        </div>

        <!-- Assigned -->
        <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex items-center justify-between">
          <div>
            <span class="text-xs font-semibold text-muted-color uppercase">Assigned</span>
            <div class="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
              {{ metrics().assigned }}
            </div>
          </div>
          <div class="w-10 h-10 rounded-lg bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600 dark:text-purple-400">
            <i class="pi pi-user-check text-lg"></i>
          </div>
        </div>

        <!-- In Progress -->
        <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex items-center justify-between">
          <div>
            <span class="text-xs font-semibold text-muted-color uppercase">In Progress</span>
            <div class="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
              {{ metrics().inProgress }}
            </div>
          </div>
          <div class="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <i class="pi pi-cog pi-spin text-lg"></i>
          </div>
        </div>

        <!-- Completed -->
        <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex items-center justify-between col-span-2 sm:col-span-1">
          <div>
            <span class="text-xs font-semibold text-muted-color uppercase">Completed</span>
            <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {{ metrics().completed }}
            </div>
          </div>
          <div class="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <i class="pi pi-check-circle text-lg"></i>
          </div>
        </div>
      </div>

      <!-- ========================================================= -->
      <!-- 3. FILTERS TOOLBAR (SERVER-SIDE & FACETED)                -->
      <!-- ========================================================= -->
      <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-col gap-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="relative flex-1 max-w-md">
            <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-muted-color text-xs"></i>
            <input
              pInputText
              type="text"
              aria-label="Search service tickets"
              placeholder="Search customer, bicycle, serial, ticket #..."
              class="w-full pl-8 pr-3 py-2 text-sm"
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchChange($event)"
            />
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <p-select
              *ngIf="isAdmin()"
              [options]="technicianFilterOptions()"
              [(ngModel)]="selectedTechnicianFilter"
              (onChange)="applyFilters()"
              placeholder="All Technicians"
              styleClass="w-48 text-sm"
            ></p-select>

            <p-select
              [options]="priorityFilterOptions()"
              [(ngModel)]="selectedPriorityFilter"
              (onChange)="applyFilters()"
              placeholder="All Priorities"
              styleClass="w-40 text-sm"
            ></p-select>

            <p-button
              *ngIf="hasActiveFilters"
              icon="pi pi-filter-slash"
              label="Clear"
              [outlined]="true"
              severity="secondary"
              size="small"
              (click)="clearFilters()"
              pTooltip="Clear active filters"
            ></p-button>
          </div>
        </div>

        <!-- 9-Status Faceted Pills -->
        <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status facets">
          <button
            type="button"
            (click)="selectStatusFacet(null)"
            [class]="!selectedStatusFilter
              ? 'px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-500 text-white'
              : 'px-2.5 py-1 rounded-full text-xs font-medium bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-200 hover:bg-surface-200'"
          >
            All ({{ allFacetCount() }})
          </button>
          <button
            *ngFor="let st of canonicalStatusNames"
            type="button"
            (click)="selectStatusFacetByName(st)"
            [class]="selectedStatusName() === st
              ? 'px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-500 text-white'
              : 'px-2.5 py-1 rounded-full text-xs font-medium bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-200 hover:bg-surface-200'"
          >
            {{ st }} ({{ statusCounts()[st] ?? 0 }})
          </button>
        </div>
      </div>

      <!-- ========================================================= -->
      <!-- 4. ERROR STATE BANNER                                     -->
      <!-- ========================================================= -->
      <div *ngIf="loadError()" class="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-center justify-between">
        <div class="flex items-center gap-3 text-red-700 dark:text-red-300">
          <i class="pi pi-exclamation-triangle text-xl"></i>
          <div>
            <div class="font-semibold text-sm">Unable to load services from backend</div>
            <div class="text-xs text-red-600 dark:text-red-400">{{ loadErrorMessage() }}</div>
          </div>
        </div>
        <p-button
          label="Retry"
          icon="pi pi-refresh"
          severity="danger"
          size="small"
          (click)="loadData()"
        ></p-button>
      </div>

      <!-- ========================================================= -->
      <!-- 5. MAIN SERVICE TABLE (CONCISE & BICYCLE-ENRICHED)        -->
      <!-- ========================================================= -->
      <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-sm overflow-hidden">
        <p-table
          [value]="tickets()"
          [lazy]="true"
          (onLazyLoad)="onLazyLoad($event)"
          [totalRecords]="totalCount()"
          [first]="first()"
          [loading]="isLoading()"
          [paginator]="true"
          [rows]="pageSize()"
          [rowsPerPageOptions]="[10, 20, 50, 100]"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm p-datatable-striped"
        >
          <!-- Table Header -->
          <ng-template pTemplate="header">
            <tr>
              <th class="w-28 text-xs font-semibold text-muted-color uppercase">Service ID</th>
              <th class="text-xs font-semibold text-muted-color uppercase">Customer</th>
              <th class="text-xs font-semibold text-muted-color uppercase">Bicycle & Specs</th>
              <th class="text-xs font-semibold text-muted-color uppercase">Condition / Service</th>
              <th class="text-xs font-semibold text-muted-color uppercase">Contact</th>
              <th class="text-xs font-semibold text-muted-color uppercase">Technician</th>
              <th class="w-24 text-xs font-semibold text-muted-color uppercase">Priority</th>
              <th class="w-28 text-xs font-semibold text-muted-color uppercase">Status</th>
              <th class="w-28 text-xs font-semibold text-muted-color uppercase">Created</th>
              <th class="w-24 text-right text-xs font-semibold text-muted-color uppercase">Actions</th>
            </tr>
          </ng-template>

          <!-- Table Body -->
          <ng-template pTemplate="body" let-ticket>
            <tr class="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
              <!-- Service ID -->
              <td>
                <span
                  class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-surface-100 dark:bg-surface-800 text-surface-800 dark:text-surface-200 border border-surface-200 dark:border-surface-700"
                  [pTooltip]="ticket.id"
                >
                  #{{ ticket.id ? (ticket.id.substring(0, 8) | uppercase) : 'N/A' }}
                </span>
              </td>

              <!-- Customer -->
              <td>
                <div class="font-semibold text-sm text-surface-900 dark:text-surface-0">
                  {{ ticket.customerName || 'Customer' }}
                </div>
                <div *ngIf="ticket.companyName" class="text-xs text-muted-color flex items-center gap-1 mt-0.5">
                  <i class="pi pi-building text-[10px]"></i>
                  <span>{{ ticket.companyName }}</span>
                </div>
              </td>

              <!-- Bicycle Identification & Specs -->
              <td>
                <div class="text-sm font-medium text-surface-900 dark:text-surface-100 flex items-center gap-1.5">
                  <i class="pi pi-compass text-orange-500 text-xs"></i>
                  <span>{{ getBicycleDisplayName(ticket) }}</span>
                </div>
                <div class="text-xs font-mono text-muted-color mt-0.5 flex items-center gap-2">
                  <span *ngIf="getBicycleSerialNumber(ticket)">S/N: {{ getBicycleSerialNumber(ticket) }}</span>
                  <span *ngIf="getBicycleType(ticket)" class="px-1.5 py-0.2 bg-surface-100 dark:bg-surface-800 rounded text-[10px]">
                    {{ getBicycleType(ticket) }}
                  </span>
                </div>
              </td>

              <!-- Condition / Requested Service -->
              <td>
                <div class="flex flex-col gap-1 items-start">
                  <p-tag
                    *ngIf="ticket.udF1"
                    [value]="'Intake: ' + ticket.udF1"
                    [severity]="getConditionSeverity(ticket.udF1)"
                    styleClass="text-[10px] font-semibold py-0.5"
                  ></p-tag>
                  <span *ngIf="ticket.udF6" class="text-xs text-surface-700 dark:text-surface-300 truncate max-w-[170px]" [pTooltip]="ticket.udF6">
                    {{ ticket.udF6 }}
                  </span>
                  <span *ngIf="!ticket.udF1 && !ticket.udF6" class="text-xs text-muted-color italic">Standard Tune-up</span>
                </div>
              </td>

              <!-- Contact -->
              <td>
                <div class="text-xs text-surface-700 dark:text-surface-300 flex items-center gap-1">
                  <i class="pi pi-phone text-[10px] text-muted-color"></i>
                  <span>{{ ticket.contactPhone || '—' }}</span>
                </div>
                <div *ngIf="ticket.contactEmail" class="text-xs text-muted-color flex items-center gap-1 mt-0.5 truncate max-w-[150px]">
                  <i class="pi pi-envelope text-[10px]"></i>
                  <span class="truncate">{{ ticket.contactEmail }}</span>
                </div>
              </td>

              <!-- Technician -->
              <td>
                <div *ngIf="ticket.assigneeName" class="flex items-center gap-1.5 text-xs text-surface-800 dark:text-surface-200 font-medium">
                  <div class="w-5 h-5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center text-[10px] font-bold">
                    {{ ticket.assigneeName.charAt(0) | uppercase }}
                  </div>
                  <span>{{ ticket.assigneeName }}</span>
                </div>
                <span *ngIf="!ticket.assigneeName" class="text-xs text-muted-color italic">Unassigned</span>
              </td>

              <!-- Priority Badge -->
              <td>
                <p-tag
                  [value]="ticket.priority || 'Medium'"
                  [severity]="getPrioritySeverity(ticket.priority)"
                  styleClass="text-xs font-semibold"
                ></p-tag>
              </td>

              <!-- Status Badge -->
              <td>
                <p-tag
                  [value]="ticket.status || 'New'"
                  [severity]="getStatusSeverity(ticket.status)"
                  styleClass="text-xs font-semibold"
                ></p-tag>
              </td>

              <!-- Created Date -->
              <td>
                <div class="text-xs text-surface-700 dark:text-surface-300">
                  {{ ticket.createdAt ? (ticket.createdAt | date:'mediumDate') : '—' }}
                </div>
                <div class="text-[10px] text-muted-color">
                  {{ ticket.createdAt ? (ticket.createdAt | date:'shortTime') : '' }}
                </div>
              </td>

              <!-- Actions -->
              <td class="text-right">
                <div class="flex items-center justify-end gap-1">
                  <!-- View Details -->
                  <p-button
                    icon="pi pi-eye"
                    [rounded]="true"
                    [text]="true"
                    severity="secondary"
                    size="small"
                    pTooltip="View Details & Specs"
                    (click)="openViewDialog(ticket)"
                  ></p-button>

                  <!-- Complete Ticket (Ready for Collection only) -->
                  <p-button
                    *ngIf="canCompleteTicket(ticket)"
                    icon="pi pi-check-circle"
                    [rounded]="true"
                    [text]="true"
                    severity="success"
                    size="small"
                    pTooltip="Complete & Lock Ticket"
                    (click)="openCompleteDialog(ticket)"
                  ></p-button>

                  <!-- Cancel Ticket (Admin only, non-terminal) -->
                  <p-button
                    *ngIf="canCancelTicket(ticket)"
                    icon="pi pi-times-circle"
                    [rounded]="true"
                    [text]="true"
                    severity="danger"
                    size="small"
                    pTooltip="Cancel Ticket"
                    (click)="openCancelDialog(ticket)"
                  ></p-button>

                  <!-- Edit Ticket -->
                  <p-button
                    *ngIf="!isTerminalTicket(ticket)"
                    icon="pi pi-pencil"
                    [rounded]="true"
                    [text]="true"
                    severity="primary"
                    size="small"
                    pTooltip="Edit Service & Inspection"
                    (click)="openEditDialog(ticket)"
                  ></p-button>
                </div>
              </td>
            </tr>
          </ng-template>

          <!-- Empty State -->
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="10" class="text-center py-12">
                <div class="flex flex-col items-center justify-center gap-3">
                  <div class="w-14 h-14 rounded-2xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center text-surface-400">
                    <i class="pi pi-inbox text-2xl"></i>
                  </div>
                  <div>
                    <h3 class="text-base font-semibold text-surface-900 dark:text-surface-0">No services found</h3>
                    <p class="text-xs text-muted-color mt-1">
                      {{ hasActiveFilters ? 'No services matched your filter criteria.' : 'No service jobs have been registered in the database yet.' }}
                    </p>
                  </div>
                  <p-button
                    *ngIf="!hasActiveFilters"
                    label="Create Service"
                    icon="pi pi-plus"
                    size="small"
                    routerLink="/services/new"
                    styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold mt-1"
                  ></p-button>
                </div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

    </div>

    <!-- ========================================================= -->
    <!-- 7. EDIT SERVICE MODAL (PUT /api/tickets/{ticketId})       -->
    <!-- ========================================================= -->
    <p-dialog
      header="Edit Service Ticket & Inspection"
      [(visible)]="editDialogVisible"
      [modal]="true"
      [style]="{ width: '720px', maxWidth: '95vw' }"
      [draggable]="false"
      [resizable]="false"
    >
      <form *ngIf="selectedTicketForEdit" [formGroup]="editForm" (ngSubmit)="submitEdit()" class="space-y-4 pt-2 max-h-[75vh] overflow-y-auto px-1">
        <!-- Ticket Context Header -->
        <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800 flex items-center justify-between text-xs">
          <div>
            <span class="text-muted-color">Editing Ticket:</span>
            <span class="font-mono font-bold ml-1 text-surface-900 dark:text-surface-0">#{{ selectedTicketForEdit.id.substring(0, 8) | uppercase }}</span>
          </div>
          <div>
            <span class="text-muted-color">Bicycle:</span>
            <span class="font-semibold ml-1 text-surface-900 dark:text-surface-0">{{ selectedTicketForEdit.cycleModel || 'Cycle' }}</span>
          </div>
        </div>

        <!-- Status & Priority -->
        <div class="grid grid-cols-12 gap-3">
          <!-- Status -->
          <div class="col-span-12 sm:col-span-6">
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Status</label>
            <p-select
              [options]="statusOptions"
              formControlName="statusId"
              optionLabel="label"
              optionValue="value"
              appendTo="body"
              styleClass="w-full text-sm"
            ></p-select>
          </div>

          <!-- Priority -->
          <div class="col-span-12 sm:col-span-6">
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Priority</label>
            <p-select
              [options]="priorityOptions"
              formControlName="priorityId"
              optionLabel="label"
              optionValue="value"
              appendTo="body"
              styleClass="w-full text-sm"
            ></p-select>
          </div>
        </div>

        <!-- Assignee -->
        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Assigned Technician</label>
          <p-select
            [options]="assigneeOptions"
            formControlName="assigneeId"
            optionLabel="label"
            optionValue="value"
            placeholder="Select Technician"
            [filter]="true"
            filterBy="label"
            appendTo="body"
            styleClass="w-full text-sm"
          ></p-select>
        </div>

        <!-- Reported Issue / Description -->
        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Reported Issue / Customer Complaint</label>
          <textarea
            pTextarea
            formControlName="description"
            rows="3"
            class="w-full text-sm"
          ></textarea>
        </div>

        <!-- Condition at Intake & Visible Damage -->
        <div class="grid grid-cols-12 gap-3">
          <div class="col-span-12 sm:col-span-6">
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Condition at Intake</label>
            <p-select [options]="conditionOptions" formControlName="udF1" appendTo="body" styleClass="w-full text-sm"></p-select>
          </div>
          <div class="col-span-12 sm:col-span-6">
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Approx. Distance Used</label>
            <input pInputText formControlName="udF3" class="w-full text-sm" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Visible Damage / Pre-existing Defects</label>
          <textarea pTextarea formControlName="udF2" rows="2" class="w-full text-sm"></textarea>
        </div>

        <!-- Mechanic Inspection Findings (UDF8) -->
        <div>
          <label class="block text-xs font-semibold text-orange-600 dark:text-orange-400 uppercase mb-1">
            <i class="pi pi-search mr-1"></i> Mechanic Inspection Findings
          </label>
          <textarea
            pTextarea
            formControlName="udF8"
            rows="2"
            placeholder="Observations after initial inspection (chain stretch, brake rotor thickness, bearing play)..."
            class="w-full text-sm"
          ></textarea>
        </div>

        <!-- Repair / Work Performed (UDF9) -->
        <div>
          <label class="block text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase mb-1">
            <i class="pi pi-check-circle mr-1"></i> Work Completed / Performed
          </label>
          <textarea
            pTextarea
            formControlName="udF9"
            rows="2"
            placeholder="Summary of work completed by mechanic..."
            class="w-full text-sm"
          ></textarea>
        </div>

        <!-- Parts Replaced & Work Approval (UDF10) -->
        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Parts Replaced & Customer Approval</label>
          <input
            pInputText
            formControlName="udF10"
            placeholder="e.g. 1x Shimano CN-M8100 Chain [Approved by Customer]"
            class="w-full text-sm"
          />
        </div>

        <!-- Phone & Email -->
        <div class="grid grid-cols-12 gap-3">
          <div class="col-span-12 sm:col-span-6">
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Contact Phone</label>
            <input
              pInputText
              formControlName="contactPhone"
              class="w-full text-sm"
            />
          </div>

          <div class="col-span-12 sm:col-span-6">
            <label class="block text-xs font-semibold text-muted-color uppercase mb-1">Contact Email</label>
            <input
              pInputText
              type="email"
              formControlName="contactEmail"
              class="w-full text-sm"
            />
          </div>
        </div>

        <!-- Dialog Actions -->
        <div class="flex items-center justify-end gap-2 pt-4 border-t border-surface-200 dark:border-surface-700">
          <p-button
            label="Cancel"
            [outlined]="true"
            severity="secondary"
            size="small"
            (click)="editDialogVisible = false"
            [disabled]="isSubmitting"
          ></p-button>
          <p-button
            type="submit"
            label="Save Changes"
            icon="pi pi-check"
            size="small"
            [loading]="isSubmitting"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold"
          ></p-button>
        </div>
      </form>
    </p-dialog>

    <!-- ========================================================= -->
    <!-- 8. VIEW SERVICE DETAILS MODAL (GROUPED SECTIONS)          -->
    <!-- ========================================================= -->
    <p-dialog
      header="Service Ticket & Bicycle Profile"
      [(visible)]="viewDialogVisible"
      [modal]="true"
      [style]="{ width: '780px', maxWidth: '95vw' }"
      [draggable]="false"
      [resizable]="false"
    >
      <div *ngIf="selectedTicketForView" class="space-y-5 pt-2 max-h-[75vh] overflow-y-auto px-1">
        
        <!-- SECTION 1: TICKET INFORMATION -->
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 gap-3">
          <div>
            <div class="text-[11px] text-muted-color uppercase font-semibold">Service Ticket ID</div>
            <div class="font-mono text-base font-bold text-surface-900 dark:text-surface-0 mt-0.5">
              {{ selectedTicketForView.id }}
            </div>
            <div class="text-xs text-muted-color mt-0.5">
              Created: {{ selectedTicketForView.createdAt | date:'medium' }}
              <span *ngIf="selectedTicketForView.updatedAt">• Updated: {{ selectedTicketForView.updatedAt | date:'medium' }}</span>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <p-tag [value]="selectedTicketForView.priority || 'Medium'" [severity]="getPrioritySeverity(selectedTicketForView.priority)"></p-tag>
            <p-tag [value]="selectedTicketForView.status || 'New'" [severity]="getStatusSeverity(selectedTicketForView.status)"></p-tag>
          </div>
        </div>

        <!-- SECTION 2 & 3: CUSTOMER & BICYCLE INFORMATION -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <!-- Customer Information -->
          <div class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700">
            <span class="text-muted-color font-semibold uppercase block mb-1.5 flex items-center gap-1.5">
              <i class="pi pi-user text-orange-500"></i> Customer Information
            </span>
            <div class="font-bold text-sm text-surface-900 dark:text-surface-0">{{ selectedTicketForView.customerName }}</div>
            <div *ngIf="selectedTicketForView.companyName" class="text-muted-color mt-0.5">{{ selectedTicketForView.companyName }}</div>
            <div class="mt-3 space-y-1.5 text-surface-700 dark:text-surface-300">
              <div class="flex items-center gap-2">
                <i class="pi pi-phone text-muted-color text-[11px]"></i>
                <span>{{ selectedTicketForView.contactPhone || 'No phone recorded' }}</span>
              </div>
              <div *ngIf="selectedTicketForView.contactEmail" class="flex items-center gap-2">
                <i class="pi pi-envelope text-muted-color text-[11px]"></i>
                <span>{{ selectedTicketForView.contactEmail }}</span>
              </div>
            </div>
          </div>

          <!-- Bicycle Information -->
          <div class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700">
            <span class="text-muted-color font-semibold uppercase block mb-1.5 flex items-center gap-1.5">
              <i class="pi pi-compass text-orange-500"></i> Bicycle Information
            </span>
            <div class="font-bold text-sm text-surface-900 dark:text-surface-0">{{ getBicycleDisplayName(selectedTicketForView) }}</div>
            <div class="font-mono text-xs text-orange-600 dark:text-orange-400 mt-0.5">
              S/N: {{ getBicycleSerialNumber(selectedTicketForView) }}
            </div>
            <div class="mt-2 text-surface-700 dark:text-surface-300">
              <span class="text-muted-color">Assigned Technician:</span>
              <div class="font-medium mt-0.5 text-surface-900 dark:text-surface-0">
                {{ selectedTicketForView.assigneeName || 'Unassigned' }}
              </div>
            </div>
          </div>
        </div>

        <!-- SECTION: DEDICATED BICYCLE SPECIFICATIONS BREAKDOWN (7 SPECS) -->
        <div *ngIf="viewBicycleSpecs" class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/40 border border-surface-200 dark:border-surface-700 text-xs">
          <span class="text-muted-color font-semibold uppercase block mb-2 text-[11px]">
            Bicycle Technical Specifications
          </span>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="p-2 rounded bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
              <span class="text-muted-color block text-[10px]">Brand / Model</span>
              <span class="font-semibold text-surface-900 dark:text-surface-0">{{ viewBicycleSpecs.brand }} {{ viewBicycleSpecs.model }}</span>
            </div>
            <div class="p-2 rounded bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
              <span class="text-muted-color block text-[10px]">Bicycle Type</span>
              <span class="font-medium text-surface-900 dark:text-surface-0">{{ viewBicycleSpecs.type }}</span>
            </div>
            <div class="p-2 rounded bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
              <span class="text-muted-color block text-[10px]">Brake System Type</span>
              <span class="font-medium text-surface-900 dark:text-surface-0">{{ viewBicycleSpecs.brakeType || 'Hydraulic Disc' }}</span>
            </div>
            <div class="p-2 rounded bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
              <span class="text-muted-color block text-[10px]">Drivetrain / Gear System</span>
              <span class="font-medium text-surface-900 dark:text-surface-0">{{ viewBicycleSpecs.gearSystem || 'Shimano 12-Speed' }}</span>
            </div>
            <div class="p-2 rounded bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 sm:col-span-2">
              <span class="text-muted-color block text-[10px]">Frame & Serial Number</span>
              <span class="font-mono text-orange-600 dark:text-orange-400 font-semibold">
                {{ viewBicycleSpecs.serialNumber }} <span *ngIf="viewBicycleSpecs.frameNumber">({{ viewBicycleSpecs.frameNumber }})</span>
              </span>
            </div>
            <div class="p-2 rounded bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 sm:col-span-2">
              <span class="text-muted-color block text-[10px]">Wheel & Tyre Size</span>
              <span class="font-medium text-surface-900 dark:text-surface-0">
                {{ viewBicycleSpecs.wheelSize || '700c' }} {{ viewBicycleSpecs.tyreSize ? '• ' + viewBicycleSpecs.tyreSize : '' }}
              </span>
            </div>
          </div>
        </div>

        <!-- SECTION 4: REPORTED ISSUE -->
        <div class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 text-xs">
          <span class="text-muted-color font-semibold uppercase block mb-1.5 flex items-center gap-1.5">
            <i class="pi pi-comment text-orange-500"></i> Reported Issue / Symptoms
          </span>
          <p class="text-surface-800 dark:text-surface-200 whitespace-pre-line leading-relaxed text-sm">
            {{ selectedTicketForView.description || 'No detailed issue description provided.' }}
          </p>
        </div>

        <!-- SECTION 5: BICYCLE CONDITION AT INTAKE & DAMAGE -->
        <div *ngIf="selectedTicketForView.udF1 || selectedTicketForView.udF2 || selectedTicketForView.udF3 || selectedTicketForView.udF4" class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 text-xs space-y-3">
          <span class="text-muted-color font-semibold uppercase block flex items-center gap-1.5">
            <i class="pi pi-file-edit text-orange-500"></i> Bicycle Condition at Intake
          </span>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div *ngIf="selectedTicketForView.udF1">
              <span class="text-muted-color block text-[11px]">Condition</span>
              <p-tag [value]="selectedTicketForView.udF1" [severity]="getConditionSeverity(selectedTicketForView.udF1)"></p-tag>
            </div>
            <div *ngIf="selectedTicketForView.udF3">
              <span class="text-muted-color block text-[11px]">Approximate Distance</span>
              <span class="font-medium text-surface-900 dark:text-surface-0">{{ selectedTicketForView.udF3 }}</span>
            </div>
            <div *ngIf="selectedTicketForView.udF4" class="sm:col-span-3">
              <span class="text-muted-color block text-[11px]">Accessories Handed Over</span>
              <span class="font-medium text-surface-900 dark:text-surface-0">{{ selectedTicketForView.udF4 }}</span>
            </div>
          </div>
          <div *ngIf="selectedTicketForView.udF2" class="p-3 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <span class="text-muted-color font-semibold block mb-1">Visible Damage / Pre-existing Defects:</span>
            <span class="text-surface-800 dark:text-surface-200">{{ selectedTicketForView.udF2 }}</span>
          </div>
        </div>

        <!-- SECTION 6 & 7: REQUESTED SERVICES & COMPONENTS -->
        <div *ngIf="selectedTicketForView.udF6 || selectedTicketForView.udF7" class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div *ngIf="selectedTicketForView.udF6" class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700">
            <span class="text-muted-color font-semibold uppercase block mb-1.5 flex items-center gap-1.5">
              <i class="pi pi-list text-orange-500"></i> Requested Service(s)
            </span>
            <div class="font-semibold text-surface-900 dark:text-surface-0 leading-relaxed">{{ selectedTicketForView.udF6 }}</div>
          </div>
          <div *ngIf="selectedTicketForView.udF7" class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700">
            <span class="text-muted-color font-semibold uppercase block mb-1.5 flex items-center gap-1.5">
              <i class="pi pi-cog text-orange-500"></i> Components Requiring Attention
            </span>
            <div class="font-medium text-surface-900 dark:text-surface-0 leading-relaxed">{{ selectedTicketForView.udF7 }}</div>
          </div>
        </div>

        <!-- SECTION 8 & 9: INSPECTION FINDINGS, WORK PERFORMED & PARTS REPLACED -->
        <div *ngIf="selectedTicketForView.udF8 || selectedTicketForView.udF9 || selectedTicketForView.udF10" class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 text-xs space-y-3">
          <span class="text-muted-color font-semibold uppercase block flex items-center gap-1.5">
            <i class="pi pi-wrench text-orange-500"></i> Mechanic Inspection & Completed Work
          </span>

          <div *ngIf="selectedTicketForView.udF8" class="p-3 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <span class="text-orange-600 dark:text-orange-400 font-bold block mb-1">Inspection Findings:</span>
            <p class="text-surface-800 dark:text-surface-200 leading-relaxed">{{ selectedTicketForView.udF8 }}</p>
          </div>

          <div *ngIf="selectedTicketForView.udF9" class="p-3 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <span class="text-emerald-600 dark:text-emerald-400 font-bold block mb-1">Work Performed:</span>
            <p class="text-surface-800 dark:text-surface-200 leading-relaxed">{{ selectedTicketForView.udF9 }}</p>
          </div>

          <div *ngIf="selectedTicketForView.udF10" class="p-3 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 flex items-center justify-between">
            <div>
              <span class="text-muted-color font-semibold block mb-0.5">Parts Replaced & Approval:</span>
              <span class="font-medium text-surface-900 dark:text-surface-0">{{ selectedTicketForView.udF10 }}</span>
            </div>
          </div>
        </div>

        <!-- SECTION 10: INTAKE PHOTOS ATTACHMENT -->
        <div *ngIf="selectedTicketForView.udF5" class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 text-xs">
          <span class="text-muted-color font-semibold uppercase block mb-2 flex items-center gap-1.5">
            <i class="pi pi-image text-orange-500"></i> Intake Photos / Attachments
          </span>
          <img [src]="selectedTicketForView.udF5" alt="Intake Photo" class="max-h-48 rounded-lg border border-surface-200 dark:border-surface-700 shadow-sm object-contain" />
        </div>

        <!-- SECTION 11: QR SERVICE INFORMATION SECTION -->
        <div class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 text-xs">
          <div class="flex items-center justify-between pb-2 mb-2 border-b border-surface-200 dark:border-surface-700">
            <div class="font-bold text-surface-900 dark:text-surface-0 flex items-center gap-1.5 uppercase text-xs">
              <i class="pi pi-qrcode text-orange-500"></i>
              <span>QR Service Information</span>
            </div>
            <p-button
              *ngIf="viewQrDataUrl && selectedTicketForView.cycleId"
              label="Print QR Sticker"
              icon="pi pi-print"
              size="small"
              [outlined]="true"
              severity="secondary"
              (click)="printQrCode()"
              pTooltip="Print 3cm x 3cm bicycle QR code"
            ></p-button>
          </div>

          <div *ngIf="selectedTicketForView.cycleId; else noCycleIdTpl" class="flex flex-col sm:flex-row items-center gap-3.5">
            <!-- QR Preview Image -->
            <div class="bg-white p-2 rounded-lg border border-surface-200 dark:border-surface-700 shadow-sm shrink-0 flex items-center justify-center">
              <img *ngIf="viewQrDataUrl" [src]="viewQrDataUrl" alt="Cycle Service QR" class="w-20 h-20 object-contain" />
              <div *ngIf="!viewQrDataUrl && isGeneratingQr" class="w-20 h-20 flex items-center justify-center text-muted-color">
                <i class="pi pi-spin pi-spinner text-base"></i>
              </div>
            </div>

            <!-- QR Details & URL -->
            <div class="flex-1 text-center sm:text-left space-y-1">
              <div class="font-semibold text-surface-900 dark:text-surface-0">
                Scan to view bicycle service information
              </div>
              <div class="text-[11px] text-muted-color">
                Cycle ID: <span class="font-mono font-medium text-surface-800 dark:text-surface-200">{{ selectedTicketForView.cycleId }}</span>
              </div>
              <div class="p-1.5 rounded bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 font-mono text-[10px] break-all select-all text-surface-700 dark:text-surface-300">
                {{ viewQrUrl }}
              </div>
            </div>
          </div>

          <ng-template #noCycleIdTpl>
            <div class="text-xs text-muted-color italic py-2 text-center">
              No cycle ID associated with this ticket. QR code cannot be generated.
            </div>
          </ng-template>
        </div>

        <!-- Dialog Action -->
        <div class="flex items-center justify-end gap-2 pt-4 border-t border-surface-200 dark:border-surface-700">
          <p-button
            label="Close"
            severity="secondary"
            [outlined]="true"
            size="small"
            (click)="viewDialogVisible = false"
          ></p-button>
          <p-button
            label="Edit Service & Inspection"
            icon="pi pi-pencil"
            size="small"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold"
            (click)="viewDialogVisible = false; openEditDialog(selectedTicketForView)"
          ></p-button>
        </div>
      </div>
    </p-dialog>

    <!-- ========================================================= -->
    <!-- 9. COMPLETE TICKET MODAL (POST /api/tickets/{id}/complete) -->
    <!-- ========================================================= -->
    <p-dialog
      [(visible)]="completeDialogVisible"
      [modal]="true"
      [draggable]="false"
      [resizable]="false"
      header="Complete & Lock Service Ticket"
      [style]="{ width: '520px' }"
    >
      <div class="flex flex-col gap-4 py-2">
        <div class="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
          Completing this ticket permanently locks it and creates an immutable Service History snapshot. This cannot be undone.
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Final Amount (INR) *</label>
          <input
            pInputText
            type="number"
            min="0"
            max="9999999999.99"
            step="0.01"
            [(ngModel)]="completeFormModel.finalAmount"
            class="w-full"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Diagnosis (Optional)</label>
          <textarea pTextarea rows="2" [(ngModel)]="completeFormModel.diagnosis" class="w-full"></textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Work Performed (Optional)</label>
          <textarea pTextarea rows="2" [(ngModel)]="completeFormModel.workPerformed" class="w-full"></textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Completion Notes (Optional)</label>
          <textarea pTextarea rows="2" [(ngModel)]="completeFormModel.completionNotes" class="w-full"></textarea>
        </div>
      </div>
      <ng-template pTemplate="footer">
        <p-button label="Cancel" severity="secondary" [outlined]="true" [disabled]="isSubmitting" (click)="completeDialogVisible = false"></p-button>
        <p-button label="Confirm Complete & Lock" icon="pi pi-lock" severity="success" [loading]="isSubmitting" (click)="submitCompleteTicket()"></p-button>
      </ng-template>
    </p-dialog>

    <!-- ========================================================= -->
    <!-- 10. CANCEL TICKET MODAL (POST /api/tickets/{id}/cancel)   -->
    <!-- ========================================================= -->
    <p-dialog
      [(visible)]="cancelDialogVisible"
      [modal]="true"
      [draggable]="false"
      [resizable]="false"
      header="Cancel Service Ticket"
      [style]="{ width: '460px' }"
    >
      <div class="flex flex-col gap-3 py-2">
        <div class="text-xs text-muted-color">
          Cancelling a ticket is permanent and cannot be reopened.
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Cancellation Reason *</label>
          <textarea pTextarea rows="3" maxlength="1000" [(ngModel)]="cancelReason" placeholder="Enter reason (max 1000 chars)..." class="w-full"></textarea>
        </div>
      </div>
      <ng-template pTemplate="footer">
        <p-button label="Back" severity="secondary" [outlined]="true" [disabled]="isSubmitting" (click)="cancelDialogVisible = false"></p-button>
        <p-button label="Confirm Cancel" icon="pi pi-times" severity="danger" [loading]="isSubmitting" [disabled]="!cancelReason.trim()" (click)="submitCancelTicket()"></p-button>
      </ng-template>
    </p-dialog>
  `
})
export class ServicesListComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private ticketService = inject(TicketService);
  private authService = inject(AuthService);
  private posthogService = inject(PosthogService);
  private miscService = inject(MiscService);
  private catalogService = inject(FreewheelCatalogService);
  private configService = inject(AppConfigService);
  private notificationService = inject(AppNotificationService);
  private destroy$ = new Subject<void>();
  private searchInput$ = new Subject<string>();
  private ticketsRequestSub: Subscription | null = null;

  readonly canonicalStatusNames = [
    'New',
    'Assigned',
    'In Progress',
    'On Hold',
    'Quality Check',
    'Ready for Collection',
    'Delivered',
    'Completed',
    'Cancelled'
  ];

  // Reactive state
  tickets = this.ticketService.tickets;
  isLoading = this.ticketService.isLoading;
  isAdmin = this.authService.isAdmin;
  loadError = signal<boolean>(false);
  loadErrorMessage = signal<string>('');

  // Server pagination & facets
  page = signal<number>(1);
  pageSize = signal<number>(20);
  first = computed(() => (this.page() - 1) * this.pageSize());
  totalCount = signal<number>(0);
  statusCounts = signal<Record<string, number>>({});
  allFacetCount = computed(() =>
    Object.values(this.statusCounts()).reduce((sum, count) => sum + (count || 0), 0)
  );
  sortBy = signal<'createdAt' | 'updatedAt' | 'status' | 'priority'>('createdAt');
  sortDir = signal<'asc' | 'desc'>('desc');
  searchTerm = signal<string>('');

  // Filters state
  selectedStatusFilter: string | null = null;
  selectedTechnicianFilter: string | null = null;
  selectedPriorityFilter: string | null = null;
  private statusNameById = new Map<string, string>();
  private statusIdByName = new Map<string, string>();

  selectedStatusName = computed(() =>
    this.selectedStatusFilter ? (this.statusNameById.get(this.selectedStatusFilter) ?? null) : null
  );

  statusFilterOptions: { label: string; value: string | null }[] = [];
  technicianFilterOptions = signal<{ label: string; value: string | null }[]>([]);
  priorityFilterOptions = signal<{ label: string; value: string | null }[]>([]);

  // Form options
  customerOptions: { label: string; value: string }[] = [];
  cycleOptions: { label: string; value: string }[] = [];
  statusOptions: { label: string; value: string }[] = [];
  priorityOptions: { label: string; value: string }[] = [];
  assigneeOptions: { label: string; value: string }[] = [];
  serviceCatalogueOptions: { label: string; value: string }[] = [];

  conditionOptions = [
    { label: 'Good (Clean & Well Kept)', value: 'Good' },
    { label: 'Fair (Normal Road Wear & Tear)', value: 'Fair' },
    { label: 'Poor (Excessive Grime / Worn Components)', value: 'Poor' },
    { label: 'Severely Damaged (Crash / Structural Damage)', value: 'Severely Damaged' }
  ];

  viewBicycleSpecs: Bicycle | null = null;

  // Dialog Controls
  editDialogVisible = false;
  viewDialogVisible = false;
  completeDialogVisible = false;
  cancelDialogVisible = false;
  isSubmitting = false;

  selectedTicketForComplete: TicketResponseDto | null = null;
  selectedTicketForCancel: TicketResponseDto | null = null;
  completeFormModel = {
    finalAmount: 0 as number | null,
    diagnosis: '',
    workPerformed: '',
    completionNotes: '',
  };
  cancelReason = '';

  // QR Code state for View Details Modal
  viewQrDataUrl: string | null = null;
  viewQrUrl: string = '';
  isGeneratingQr = false;

  selectedTicketForEdit: TicketResponseDto | null = null;
  selectedTicketForView: TicketResponseDto | null = null;

  editForm!: FormGroup;

  // Computed filtered tickets
  filteredTickets = computed(() => {
    const list = this.tickets();
    const statusFilter = this.selectedStatusFilter;
    const techFilter = this.selectedTechnicianFilter;
    const priorityFilter = this.selectedPriorityFilter;

    return list.filter((ticket) => {
      // 1. Status Filter
      if (statusFilter && ticket.statusId !== statusFilter && ticket.status !== statusFilter) {
        return false;
      }

      // 2. Technician Filter
      if (techFilter && ticket.assigneeId !== techFilter) {
        return false;
      }

      // 3. Priority Filter
      if (priorityFilter && ticket.priorityId !== priorityFilter && ticket.priority !== priorityFilter) {
        return false;
      }

      return true;
    });
  });

  // Server-faceted metrics from entire authorized dataset
  metrics = computed(() => {
    const counts = this.statusCounts();
    const total = this.allFacetCount();
    return {
      total,
      newCount: counts['New'] ?? 0,
      assigned: counts['Assigned'] ?? 0,
      inProgress: counts['In Progress'] ?? 0,
      completed: counts['Completed'] ?? 0
    };
  });

  get hasActiveFilters(): boolean {
    return !!(
      this.selectedStatusFilter ||
      this.selectedTechnicianFilter ||
      this.selectedPriorityFilter ||
      this.searchTerm().trim()
    );
  }

  ngOnInit(): void {
    this.initForms();
    this.loadCatalogServices();
    this.loadRequiredLookups();

    this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((term) => {
        this.searchTerm.set(term);
        this.page.set(1);
        this.fetchPagedTickets();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.ticketsRequestSub?.unsubscribe();
  }

  private loadCatalogServices(): void {
    const services = this.catalogService.services();
    this.serviceCatalogueOptions = services.map(s => ({
      label: `${s.name} (${s.department} • ₹${s.basePrice})`,
      value: s.name
    }));
  }

  private initForms(): void {
    this.editForm = this.fb.group({
      statusId: ['', Validators.required],
      priorityId: ['', Validators.required],
      assigneeId: [''],
      contactPhone: [''],
      contactEmail: ['', Validators.email],
      description: [''],
      udF1: ['Good'],
      udF2: [''],
      udF3: [''],
      udF4: [''],
      udF5: [''],
      udF6: [''],
      udF7: [''],
      udF8: [''],
      udF9: [''],
      udF10: ['']
    });
  }

  loadData(): void {
    this.fetchPagedTickets();
  }

  onLazyLoad(event: TableLazyLoadEvent): void {
    const rows = event.rows && event.rows > 0 ? Math.min(event.rows, 100) : 20;
    const nextPage = Math.floor((event.first ?? 0) / rows) + 1;
    const allowedSort = new Set(['createdAt', 'updatedAt', 'status', 'priority']);
    const nextSortBy =
      typeof event.sortField === 'string' && allowedSort.has(event.sortField)
        ? (event.sortField as 'createdAt' | 'updatedAt' | 'status' | 'priority')
        : 'createdAt';
    const nextSortDir: 'asc' | 'desc' = event.sortOrder === 1 ? 'asc' : 'desc';

    const sizeOrSortChanged =
      rows !== this.pageSize() || nextSortBy !== this.sortBy() || nextSortDir !== this.sortDir();
    this.pageSize.set(rows);
    this.sortBy.set(nextSortBy);
    this.sortDir.set(nextSortDir);
    this.page.set(sizeOrSortChanged ? 1 : nextPage);

    this.fetchPagedTickets();
  }

  private fetchPagedTickets(): void {
    this.loadError.set(false);
    this.loadErrorMessage.set('');
    this.ticketsRequestSub?.unsubscribe();

    const currentPage = this.page();
    this.ticketsRequestSub = this.ticketService
      .getTicketsPaged({
        page: currentPage,
        pageSize: this.pageSize(),
        search: this.searchTerm().trim() || undefined,
        statusId: this.selectedStatusFilter || undefined,
        priorityId: this.selectedPriorityFilter || undefined,
        assigneeId: this.isAdmin() ? (this.selectedTechnicianFilter || undefined) : undefined,
        sortBy: this.sortBy(),
        sortDir: this.sortDir(),
      })
      .subscribe({
        next: (res) => {
          this.totalCount.set(res.totalCount ?? 0);
          this.statusCounts.set(res.statusCounts ?? {});
          if ((res.items?.length ?? 0) === 0 && currentPage > 1 && (res.totalCount ?? 0) > 0) {
            const lastValidPage = Math.max(1, Math.ceil(res.totalCount / this.pageSize()));
            if (lastValidPage !== currentPage) {
              this.page.set(lastValidPage);
              this.fetchPagedTickets();
            }
          }
        },
        error: (err) => {
          this.loadError.set(true);
          this.loadErrorMessage.set(err?.message || 'Failed to connect to /api/tickets');
          this.notificationService.handleApiError('load service tickets', err, 'Unable to load service tickets. Please try again.');
        }
      });
  }

  private loadRequiredLookups(): void {
    forkJoin({
      statuses: this.miscService.getStatuses().pipe(catchError(() => of([] as MiscStatus[]))),
      priorities: this.miscService.getPriorities().pipe(catchError(() => of([] as MiscPriority[]))),
      users: this.miscService.getUsers().pipe(catchError(() => of([] as MiscUser[]))),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ statuses, priorities, users }) => {
        this.statusNameById.clear();
        this.statusIdByName.clear();
        if (statuses.length > 0) {
          this.statusOptions = statuses.map((s) => {
            this.statusNameById.set(s.id, s.name);
            this.statusIdByName.set(s.name, s.id);
            return { label: s.name, value: s.id };
          });
          this.statusFilterOptions = [
            { label: 'All Statuses', value: null },
            ...statuses.map((s) => ({ label: s.name, value: s.id })),
          ];
        }

        if (priorities.length > 0) {
          this.priorityOptions = priorities.map((p) => ({ label: p.name, value: p.id }));
          this.priorityFilterOptions.set([
            { label: 'All Priorities', value: null },
            ...priorities.map((p) => ({ label: p.name, value: p.id })),
          ]);
        }

        if (users.length > 0) {
          this.assigneeOptions = users.map((u) => ({
            label: `${(u.firstName ? `${u.firstName} ${u.lastName || ''}`.trim() : u.email)} (${u.email || 'Staff'})`,
            value: u.id,
          }));
          this.technicianFilterOptions.set([
            { label: 'All Technicians', value: null },
            ...users.map((u) => ({
              label: (u.firstName ? `${u.firstName} ${u.lastName || ''}`.trim() : u.email) || u.id,
              value: u.id,
            })),
          ]);
        }
      });
  }

  onSearchChange(term: string): void {
    this.searchInput$.next(term ?? '');
  }

  selectStatusFacet(statusId: string | null): void {
    this.selectedStatusFilter = statusId;
    this.page.set(1);
    this.fetchPagedTickets();
  }

  selectStatusFacetByName(statusName: string): void {
    const id = this.statusIdByName.get(statusName) ?? null;
    this.selectStatusFacet(this.selectedStatusFilter === id ? null : id);
  }

  applyFilters(): void {
    this.page.set(1);
    this.fetchPagedTickets();
  }

  clearFilters(): void {
    this.selectedStatusFilter = null;
    this.selectedTechnicianFilter = null;
    this.selectedPriorityFilter = null;
    this.searchTerm.set('');
    this.page.set(1);
    this.fetchPagedTickets();
  }

  openEditDialog(ticket: TicketResponseDto): void {
    this.selectedTicketForEdit = ticket;

    forkJoin({
      statuses: this.miscService.getStatuses().pipe(catchError(() => of([] as MiscStatus[]))),
      priorities: this.miscService.getPriorities().pipe(catchError(() => of([] as MiscPriority[]))),
      users: this.miscService.getUsers().pipe(catchError(() => of([] as MiscUser[]))),
    }).subscribe({
      next: ({ statuses, priorities, users }) => {
      if (statuses.length > 0) {
        this.statusOptions = statuses.map((s) => ({ label: s.name, value: s.id }));
      }
      if (priorities.length > 0) {
        this.priorityOptions = priorities.map((p) => ({ label: p.name, value: p.id }));
      }
      if (users.length > 0) {
        this.assigneeOptions = users.map((u) => ({
          label: `${(u.firstName ? `${u.firstName} ${u.lastName || ''}`.trim() : u.email)} (${u.email || 'Staff'})`,
          value: u.id,
        }));
      }

        const matchedStatus = this.statusOptions.find(
          s => s.value === ticket.statusId || s.label.toLowerCase() === (ticket.status || '').toLowerCase()
        );
        const statusVal = matchedStatus ? matchedStatus.value : (ticket.statusId || (this.statusOptions[0]?.value ?? ''));

        const matchedPriority = this.priorityOptions.find(
          p => p.value === ticket.priorityId || p.label.toLowerCase() === (ticket.priority || '').toLowerCase()
        );
        const priorityVal = matchedPriority ? matchedPriority.value : (ticket.priorityId || (this.priorityOptions[0]?.value ?? ''));

        const matchedAssignee = this.assigneeOptions.find(
          a => a.value === ticket.assigneeId || (ticket.assigneeName && a.label.toLowerCase().includes(ticket.assigneeName.toLowerCase()))
        );
        const assigneeVal = matchedAssignee ? matchedAssignee.value : (ticket.assigneeId || '');

        this.editForm.patchValue({
          statusId: statusVal,
          priorityId: priorityVal,
          assigneeId: assigneeVal,
          contactPhone: ticket.contactPhone || '',
          contactEmail: ticket.contactEmail || '',
          description: ticket.description || '',
          udF1: ticket.udF1 || 'Good',
          udF2: ticket.udF2 || '',
          udF3: ticket.udF3 || '',
          udF4: ticket.udF4 || '',
          udF5: ticket.udF5 || '',
          udF6: ticket.udF6 || '',
          udF7: ticket.udF7 || '',
          udF8: ticket.udF8 || '',
          udF9: ticket.udF9 || '',
          udF10: ticket.udF10 || ''
        });

        this.editDialogVisible = true;
      },
      error: () => {
        this.editForm.patchValue({
          statusId: ticket.statusId,
          priorityId: ticket.priorityId,
          assigneeId: ticket.assigneeId,
          contactPhone: ticket.contactPhone,
          contactEmail: ticket.contactEmail,
          description: ticket.description,
          udF1: ticket.udF1 || 'Good',
          udF2: ticket.udF2 || '',
          udF3: ticket.udF3 || '',
          udF4: ticket.udF4 || '',
          udF5: ticket.udF5 || '',
          udF6: ticket.udF6 || '',
          udF7: ticket.udF7 || '',
          udF8: ticket.udF8 || '',
          udF9: ticket.udF9 || '',
          udF10: ticket.udF10 || ''
        });
        this.editDialogVisible = true;
      }
    });
  }

  submitEdit(): void {
    if (!this.selectedTicketForEdit) return;

    this.isSubmitting = true;
    const val = this.editForm.value;

    const payload: UpdateTicketRequest = {
      statusId: val.statusId,
      priorityId: val.priorityId,
      assigneeId: val.assigneeId || null,
      contactPhone: val.contactPhone,
      contactEmail: val.contactEmail,
      description: val.description,
      udF1: val.udF1 || null,
      udF2: val.udF2 || null,
      udF3: val.udF3 || null,
      udF4: val.udF4 || null,
      udF5: val.udF5 || null,
      udF6: val.udF6 || null,
      udF7: val.udF7 || null,
      udF8: val.udF8 || null,
      udF9: val.udF9 || null,
      udF10: val.udF10 || null
    };

    this.ticketService.updateTicket(this.selectedTicketForEdit.id, payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.editDialogVisible = false;
        this.notificationService.showApiSuccess(
          'update',
          'Service ticket',
          'Service ticket updated successfully.'
        );
        this.loadData();
      },
      error: (err) => {
        this.isSubmitting = false;
        this.notificationService.handleApiError('update service ticket', err);
        if (err?.status === 409) {
          this.loadData();
        }
      }
    });
  }

  isTerminalTicket(ticket: TicketResponseDto): boolean {
    return !!ticket.isLocked || ticket.status === 'Completed' || ticket.status === 'Cancelled';
  }

  canCompleteTicket(ticket: TicketResponseDto): boolean {
    if (this.isTerminalTicket(ticket) || ticket.status !== 'Ready for Collection') {
      return false;
    }
    if (this.authService.isAdmin()) {
      return true;
    }
    const uid = this.authService.currentUser()?.id;
    return !!uid && ticket.assigneeId === uid;
  }

  canCancelTicket(ticket: TicketResponseDto): boolean {
    return this.authService.isAdmin() && !this.isTerminalTicket(ticket);
  }

  openCompleteDialog(ticket: TicketResponseDto): void {
    this.selectedTicketForComplete = ticket;
    this.completeFormModel = {
      finalAmount: 0,
      diagnosis: '',
      workPerformed: '',
      completionNotes: '',
    };
    this.completeDialogVisible = true;
  }

  submitCompleteTicket(): void {
    if (!this.selectedTicketForComplete || this.isSubmitting) return;
    const amount = Number(this.completeFormModel.finalAmount);
    if (!Number.isFinite(amount) || amount < 0 || amount > 9999999999.99 || Math.round(amount * 100) !== amount * 100) {
      this.notificationService.showError('Validation Error', 'Final amount must be between 0 and 9999999999.99 with at most 2 decimal places.');
      return;
    }
    this.isSubmitting = true;
    this.ticketService
      .completeTicket(this.selectedTicketForComplete.id, {
        finalAmount: amount,
        diagnosis: this.completeFormModel.diagnosis.trim() || null,
        workPerformed: this.completeFormModel.workPerformed.trim() || null,
        completionNotes: this.completeFormModel.completionNotes.trim() || null,
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.completeDialogVisible = false;
          this.notificationService.showSuccess('Ticket Completed', 'Ticket completed, locked, and recorded in Service History.');
          this.loadData();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.notificationService.handleApiError('complete service ticket', err);
          if (err?.status === 409) {
            this.completeDialogVisible = false;
            this.loadData();
          }
        },
      });
  }

  openCancelDialog(ticket: TicketResponseDto): void {
    this.selectedTicketForCancel = ticket;
    this.cancelReason = '';
    this.cancelDialogVisible = true;
  }

  submitCancelTicket(): void {
    const reason = this.cancelReason.trim();
    if (!this.selectedTicketForCancel || !reason || this.isSubmitting) return;
    this.isSubmitting = true;
    this.ticketService.cancelTicket(this.selectedTicketForCancel.id, reason).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.cancelDialogVisible = false;
        this.notificationService.showSuccess('Ticket Cancelled', 'Ticket cancelled permanently.');
        this.loadData();
      },
      error: (err) => {
        this.isSubmitting = false;
        this.notificationService.handleApiError('cancel service ticket', err);
        if (err?.status === 409) {
          this.cancelDialogVisible = false;
          this.loadData();
        }
      },
    });
  }

  openViewDialog(ticket: TicketResponseDto): void {
    this.selectedTicketForView = ticket;
    this.viewBicycleSpecs = null;
    const ctx = this.authService.getAnalyticsContext();
    this.posthogService.capture('service_details_viewed', {
      ...(ctx.isAuthenticated && ctx.userId ? { user_id: ctx.userId } : {}),
      user_role: ctx.userRole,
      is_authenticated: ctx.isAuthenticated,
      application_section: 'Services',
      ticket_status: ticket.status || 'Unknown',
      ticket_priority: ticket.priority || 'Unknown',
    });

    if (ticket.customerId) {
      this.miscService.getCustomerCycles(ticket.customerId).subscribe({
        next: (cycles) => {
          const match = (cycles || []).find(b => (b.cycleId && b.cycleId === ticket.cycleId) || (b.id && b.id === ticket.cycleId));
          if (match) {
            this.viewBicycleSpecs = {
              id: match.cycleId || match.id || '',
              customerId: match.customerId || ticket.customerId,
              customerName: ticket.customerName,
              brand: match.brand || '',
              model: match.model || match.cycleModel || ticket.cycleModel || 'Bicycle',
              name: `${match.brand || ''} ${match.model || match.cycleModel || ticket.cycleModel || 'Bicycle'}`.trim(),
              type: (match.bicycleType || match.type || 'Road') as any,
              serialNumber: match.serialNumber || ticket.serialNumber || 'N/A',
              frameNumber: match.frameNumber || '',
              brakeType: (match.brakeType || match.brakeSystem || 'Hydraulic Disc') as any,
              gearSystem: match.gearSystem || match.drivetrain || 'Standard',
              wheelSize: match.wheelSize || '700c',
              tyreSize: match.tyreSize || '28mm',
              purchaseDate: 'N/A',
              status: 'Good',
              lastServiceDate: ticket.createdAt ? ticket.createdAt.split('T')[0] : 'N/A',
              nextServiceDate: 'N/A'
            };
          }
        },
        error: () => {
          this.viewBicycleSpecs = null;
        }
      });
    }

    this.generateQrCodeForTicket(ticket);
    this.viewDialogVisible = true;
  }

  getBicycleDisplayName(ticket: TicketResponseDto): string {
    return ticket.cycleModel || 'Bicycle';
  }

  getBicycleSerialNumber(ticket: TicketResponseDto): string {
    return ticket.serialNumber || 'N/A';
  }

  getBicycleType(ticket: TicketResponseDto): string {
    return ticket.udF1 || '';
  }

  generateQrCodeForTicket(ticket: TicketResponseDto): void {
    this.viewQrDataUrl = null;
    this.viewQrUrl = '';

    if (!ticket || !ticket.cycleId) {
      return;
    }

    this.isGeneratingQr = true;
    const baseUrl = this.configService.apiUrl.replace(/\/+$/, '');
    this.viewQrUrl = `${baseUrl}/api/cycles/${ticket.cycleId}/service-info`;

    QRCode.toDataURL(this.viewQrUrl, {
      width: 300,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    })
      .then((url) => {
        this.viewQrDataUrl = url;
        this.isGeneratingQr = false;
      })
      .catch((err) => {
        console.error('Failed to generate QR code:', err);
        this.viewQrDataUrl = null;
        this.isGeneratingQr = false;
      });
  }

  printQrCode(): void {
    if (!this.viewQrDataUrl || !this.selectedTicketForView?.cycleId) {
      this.notificationService.showWarning('QR Unavailable', 'No valid QR code available to print.');
      return;
    }

    const cycleId = this.selectedTicketForView.cycleId;
    const cycleModel = this.selectedTicketForView.cycleModel || 'Cycle';
    const qrDataUrl = this.viewQrDataUrl;

    const printWindow = window.open('', '_blank', 'width=450,height=550');
    if (!printWindow) {
      this.notificationService.showWarning('Popup Blocked', 'Please allow popups for printing the QR code.');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Cycle Service QR - ${cycleId}</title>
          <style>
            @page { size: auto; margin: 8mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; text-align: center; margin: 0; padding: 20px; color: #111827; }
            .qr-card { display: inline-block; border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; max-width: 320px; box-sizing: border-box; }
            .brand-title { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #ea580c; margin-bottom: 2px; }
            .qr-code-print { width: 3cm !important; height: 3cm !important; display: block; margin: 0 auto; }
            .cycle-info { font-size: 11px; font-weight: 700; margin-top: 8px; }
          </style>
        </head>
        <body>
          <div class="qr-card">
            <div class="brand-title">FREEWHEEL SERVICE CENTER</div>
            <img src="${qrDataUrl}" alt="QR Code" class="qr-code-print" />
            <div class="cycle-info">${cycleModel}</div>
          </div>
          <script>
            window.onload = function() { window.focus(); window.print(); window.close(); };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  }

  getStatusSeverity(status?: string | null): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    if (!status) return 'info';
    const s = status.toLowerCase();
    if (s.includes('completed') || s.includes('done')) return 'success';
    if (s.includes('progress')) return 'warn';
    if (s.includes('assigned')) return 'info';
    if (s.includes('cancel')) return 'danger';
    if (s.includes('new') || s.includes('waiting')) return 'info';
    return 'secondary';
  }

  getPrioritySeverity(priority?: string | null): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    if (!priority) return 'secondary';
    const p = priority.toLowerCase();
    if (p.includes('urgent')) return 'danger';
    if (p.includes('high')) return 'warn';
    if (p.includes('medium')) return 'info';
    if (p.includes('low')) return 'secondary';
    return 'secondary';
  }

  getConditionSeverity(condition?: string | null): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    if (!condition) return 'secondary';
    const c = condition.toLowerCase();
    if (c.includes('good')) return 'success';
    if (c.includes('fair')) return 'info';
    if (c.includes('poor')) return 'warn';
    if (c.includes('damage')) return 'danger';
    return 'secondary';
  }
}
