import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { Subject, Subscription, forkJoin, of } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, finalize, switchMap, takeUntil } from 'rxjs/operators';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { TicketService } from '../../services/ticket.service';
import { InventoryService } from '../../services/inventory.service';
import { MiscService } from '../../services/misc.service';
import { CycleService } from '../../services/cycle.service';
import { CustomerService } from '../../services/customer.service';
import { FreewheelCatalogService } from '../../services/freewheel-catalog.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { AuthService } from '../../common/services/auth.service';
import { PosthogService } from '../../services/posthog.service';
import {
  CreateTicketRequest,
  UpdateTicketRequest,
  CustomerCycleLookup,
  MiscCustomer,
  MiscUser,
  MiscStatus,
  MiscPriority,
  InventoryItemDto,
  TicketPartDto
} from '../../models/api.models';
import {
  SERVICE_TICKET_UDF_DEFINITIONS,
  buildServiceTicketUdfPayload,
  extractUdfFromTicket,
  ServiceTicketUdfFormValues
} from '../../features/service-ticket/models/service-ticket-udf-mapping';

interface CycleSpecSummary {
  id: string;
  brand: string;
  model: string;
  bicycleType: string;
  serialNumber: string;
  brakeSystem: string;
  drivetrain: string;
  wheelTyreSize: string;
  status?: string;
}

@Component({
  selector: 'app-service-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    MultiSelectModule,
    TextareaModule,
    ButtonModule,
    MessageModule,
    TagModule,
    TooltipModule
  ],
  template: `
    <div class="max-w-6xl mx-auto pb-16 px-4 sm:px-6">
      <!-- Breadcrumb & Header Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pt-2">
        <div>
          <div class="flex items-center gap-2 text-xs text-muted-color mb-1.5">
            <a routerLink="/services" class="hover:text-primary transition-colors flex items-center gap-1 font-medium">
              <i class="pi pi-wrench text-[11px]"></i>
              <span>Services</span>
            </a>
            <i class="pi pi-chevron-right text-[10px]"></i>
            <span class="text-surface-900 dark:text-surface-0 font-semibold">
              {{ isEditMode ? 'Edit Service Ticket' : 'Create Service Ticket' }}
            </span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">
            {{ isEditMode ? 'Edit Service Ticket #' + (editTicketId ? editTicketId.substring(0, 8).toUpperCase() : '') : 'Create Service Ticket' }}
          </h1>
          <p class="text-xs sm:text-sm text-muted-color mt-0.5">
            {{ isEditMode 
              ? 'Update workshop progress, intake conditions, mechanic diagnostic notes, and work logs.' 
              : 'Register customer bicycle intake, log diagnostics, assign technician, and create workshop repair order.' }}
          </p>
        </div>

        <div class="flex items-center gap-2.5">
          <p-button
            label="Cancel"
            icon="pi pi-times"
            [outlined]="true"
            severity="secondary"
            routerLink="/services"
            size="small"
            [disabled]="submitting"
          ></p-button>
          <p-button
            [label]="isEditMode ? 'Save Changes' : 'Create Service Ticket'"
            [icon]="isEditMode ? 'pi pi-check' : 'pi pi-plus'"
            (click)="onSubmit()"
            [loading]="submitting"
            size="small"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none font-semibold text-white px-4 shadow-sm"
          ></p-button>
        </div>
      </div>

      <!-- Main Form Container -->
      <form [formGroup]="serviceForm" (ngSubmit)="onSubmit()" class="space-y-6">

        <!-- ============================================================= -->
        <!-- SECTION 1: CUSTOMER AND BICYCLE                               -->
        <!-- ============================================================= -->
        <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl p-5 sm:p-7 shadow-sm border border-surface-200 dark:border-surface-700">
          <div class="flex items-center gap-3 pb-4 mb-5 border-b border-surface-200 dark:border-surface-700">
            <div class="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
              <i class="pi pi-user text-base"></i>
            </div>
            <div>
              <h2 class="text-base font-bold text-surface-900 dark:text-surface-0">1. Customer and Bicycle</h2>
              <p class="text-xs text-muted-color">Select customer account and the specific bicycle being admitted for service</p>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <!-- Customer Selection -->
            <div>
              <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                Customer <span class="text-red-500">*</span>
              </label>
              <p-select
                [options]="customerOptions()"
                formControlName="customerId"
                optionLabel="label"
                optionValue="value"
                placeholder="Select Customer (Name or Phone)"
                [filter]="true"
                filterBy="label"
                (onShow)="onCustomerDropdownShow()"
                (onFilter)="onCustomerFilter($event)"
                (onChange)="onCustomerChange($event.value)"
                [loading]="isLoadingCustomers()"
                [disabled]="isEditMode"
                appendTo="body"
                styleClass="w-full"
                [ngClass]="{ 'ng-invalid ng-dirty': isFieldInvalid('customerId') }"
              ></p-select>
              <div *ngIf="isFieldInvalid('customerId')" class="text-red-500 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <i class="pi pi-exclamation-circle text-[11px]"></i>
                Customer selection is required.
              </div>
            </div>

            <!-- Bicycle Selection -->
            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider">
                  Bicycle / Fleet Cycle <span class="text-red-500">*</span>
                </label>
                <button
                  *ngIf="serviceForm.get('customerId')?.value && !isEditMode"
                  type="button"
                  (click)="fetchCustomerCycles(serviceForm.get('customerId')?.value, true)"
                  class="text-[11px] text-orange-600 hover:text-orange-700 dark:text-orange-400 font-medium flex items-center gap-1 transition-colors"
                  [disabled]="isLoadingCycles()"
                >
                  <i class="pi pi-refresh text-[10px]" [ngClass]="{ 'pi-spin': isLoadingCycles() }"></i>
                  <span>Reload Cycles</span>
                </button>
              </div>

              <p-select
                [options]="cycleOptions"
                formControlName="cycleId"
                optionLabel="label"
                optionValue="value"
                [placeholder]="isLoadingCycles() ? 'Loading customer cycles...' : (serviceForm.get('customerId')?.value ? 'Select Bicycle' : 'Select Customer first')"
                [filter]="true"
                filterBy="label"
                (onChange)="onCycleChange($event.value)"
                [loading]="isLoadingCycles()"
                [disabled]="!serviceForm.get('customerId')?.value || isLoadingCycles() || isEditMode"
                appendTo="body"
                styleClass="w-full"
                [ngClass]="{ 'ng-invalid ng-dirty': isFieldInvalid('cycleId') }"
              ></p-select>

              <!-- Helper Messages -->
              <div *ngIf="isFieldInvalid('cycleId')" class="text-red-500 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <i class="pi pi-exclamation-circle text-[11px]"></i>
                Bicycle selection is required.
              </div>
              <div *ngIf="noCyclesFound && serviceForm.get('customerId')?.value" class="mt-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs flex items-start gap-2">
                <i class="pi pi-info-circle text-amber-500 mt-0.5"></i>
                <div>
                  <span class="font-semibold">No bicycles registered for this customer.</span>
                  <p class="mt-0.5 text-[11px]">Please register a bicycle for this customer before creating a service ticket.</p>
                </div>
              </div>
            </div>

            <!-- Company / Organization Name (Optional) -->
            <div class="md:col-span-2">
              <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                Company / Organization / Fleet Account (Optional)
              </label>
              <input
                pInputText
                formControlName="companyName"
                placeholder="e.g. Acme Cycling Club, Vance Logistics, Metro Fleet (optional)"
                class="w-full"
              />
            </div>
          </div>

          <!-- Read-Only Bicycle Summary Card (Shown when bicycle is selected) -->
          <div *ngIf="selectedBicycle" class="mt-5 p-4 sm:p-5 rounded-xl bg-gradient-to-br from-surface-50 to-orange-50/30 dark:from-surface-800/80 dark:to-orange-950/20 border border-orange-200/70 dark:border-orange-900/50 shadow-inner">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-orange-200/50 dark:border-orange-900/40">
              <div class="flex items-center gap-2">
                <div class="w-6 h-6 rounded-md bg-orange-500 text-white flex items-center justify-center text-xs">
                  <i class="pi pi-compass"></i>
                </div>
                <h3 class="text-xs sm:text-sm font-bold text-surface-900 dark:text-surface-0 uppercase tracking-wider">
                  Bicycle Information (Read-Only Specs)
                </h3>
              </div>
              <span class="font-mono text-[11px] text-muted-color">ID: {{ selectedBicycle.id }}</span>
            </div>

            <!-- 7 Key Bicycle Specs Grid -->
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 text-xs">
              <!-- Brand -->
              <div class="p-2.5 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
                <span class="text-muted-color font-semibold uppercase text-[10px] block mb-0.5">Brand</span>
                <span class="font-bold text-surface-900 dark:text-surface-0">{{ selectedBicycle.brand || '—' }}</span>
              </div>

              <!-- Model -->
              <div class="p-2.5 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
                <span class="text-muted-color font-semibold uppercase text-[10px] block mb-0.5">Model</span>
                <span class="font-bold text-surface-900 dark:text-surface-0">{{ selectedBicycle.model || '—' }}</span>
              </div>

              <!-- Bicycle Type -->
              <div class="p-2.5 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
                <span class="text-muted-color font-semibold uppercase text-[10px] block mb-0.5">Bicycle Type</span>
                <span class="font-medium text-surface-900 dark:text-surface-0">{{ selectedBicycle.bicycleType || 'Road / Hybrid' }}</span>
              </div>

              <!-- Frame Serial Number -->
              <div class="p-2.5 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
                <span class="text-muted-color font-semibold uppercase text-[10px] block mb-0.5">Frame Serial Number</span>
                <span class="font-mono font-bold text-orange-600 dark:text-orange-400">{{ selectedBicycle.serialNumber || 'N/A' }}</span>
              </div>

              <!-- Brake System -->
              <div class="p-2.5 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
                <span class="text-muted-color font-semibold uppercase text-[10px] block mb-0.5">Brake System</span>
                <span class="font-medium text-surface-900 dark:text-surface-0">{{ selectedBicycle.brakeSystem || 'Hydraulic Disc Brake' }}</span>
              </div>

              <!-- Drivetrain / Gear System -->
              <div class="p-2.5 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
                <span class="text-muted-color font-semibold uppercase text-[10px] block mb-0.5">Drivetrain / Gear System</span>
                <span class="font-medium text-surface-900 dark:text-surface-0">{{ selectedBicycle.drivetrain || 'Shimano 12-Speed' }}</span>
              </div>

              <!-- Wheel / Tyre Size -->
              <div class="p-2.5 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 col-span-2 sm:col-span-1 lg:col-span-2">
                <span class="text-muted-color font-semibold uppercase text-[10px] block mb-0.5">Wheel / Tyre Size</span>
                <span class="font-medium text-surface-900 dark:text-surface-0">{{ selectedBicycle.wheelTyreSize || '700x32c Tubeless Ready' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- ============================================================= -->
        <!-- SECTION 2: SERVICE DETAILS                                    -->
        <!-- ============================================================= -->
        <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl p-5 sm:p-7 shadow-sm border border-surface-200 dark:border-surface-700">
          <div class="flex items-center gap-3 pb-4 mb-5 border-b border-surface-200 dark:border-surface-700">
            <div class="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
              <i class="pi pi-cog text-base"></i>
            </div>
            <div>
              <h2 class="text-base font-bold text-surface-900 dark:text-surface-0">2. Service Details</h2>
              <p class="text-xs text-muted-color">Specify reported symptoms, priority level, service status, and catalogue jobs</p>
            </div>
          </div>

          <div class="space-y-5">
            <!-- Reported Issue (Description) -->
            <div>
              <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                Reported Issue / Customer Complaint <span class="text-red-500">*</span>
              </label>
              <textarea
                pTextarea
                formControlName="description"
                rows="3"
                placeholder="Describe the primary complaint or symptoms reported by customer (e.g. chain skipping on 3rd cog, spongy brake lever, bottom bracket creak)..."
                class="w-full"
                [ngClass]="{ 'ng-invalid ng-dirty': isFieldInvalid('description') }"
              ></textarea>
              <div *ngIf="isFieldInvalid('description')" class="text-red-500 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <i class="pi pi-exclamation-circle text-[11px]"></i>
                Reported issue description is required.
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <!-- Priority -->
              <div>
                <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                  Priority <span class="text-red-500">*</span>
                </label>
                <p-select
                  [options]="priorityOptions"
                  formControlName="priorityId"
                  optionLabel="label"
                  optionValue="value"
                  placeholder="Select Priority"
                  appendTo="body"
                  styleClass="w-full"
                  [ngClass]="{ 'ng-invalid ng-dirty': isFieldInvalid('priorityId') }"
                ></p-select>
                <div *ngIf="isFieldInvalid('priorityId')" class="text-red-500 text-xs mt-1.5 flex items-center gap-1 font-medium">
                  <i class="pi pi-exclamation-circle text-[11px]"></i>
                  Priority is required.
                </div>
              </div>

              <!-- Status -->
              <div>
                <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                  Initial Status <span class="text-red-500">*</span>
                </label>
                <p-select
                  [options]="statusOptions"
                  formControlName="statusId"
                  optionLabel="label"
                  optionValue="value"
                  placeholder="Select Status"
                  appendTo="body"
                  styleClass="w-full"
                  [ngClass]="{ 'ng-invalid ng-dirty': isFieldInvalid('statusId') }"
                ></p-select>
                <div *ngIf="isFieldInvalid('statusId')" class="text-red-500 text-xs mt-1.5 flex items-center gap-1 font-medium">
                  <i class="pi pi-exclamation-circle text-[11px]"></i>
                  Status is required.
                </div>
              </div>

              <!-- Requested Service(s) from Catalogue (UDF6) -->
              <div class="md:col-span-2">
                <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                  Requested Service(s) from Catalogue (Optional)
                </label>
                <p-multiselect
                  [options]="serviceCatalogueOptions()"
                  [(ngModel)]="selectedRequestedServices"
                  [ngModelOptions]="{standalone: true}"
                  optionLabel="label"
                  optionValue="value"
                  placeholder="Select one or more services from catalogue"
                  appendTo="body"
                  styleClass="w-full"
                  display="chip"
                  [filter]="true"
                  (onChange)="syncCatalogueServicesToUdf()"
                ></p-multiselect>
              </div>
            </div>
          </div>
        </div>

        <!-- ============================================================= -->
        <!-- SECTION 3: TICKET ASSIGNMENT                                  -->
        <!-- ============================================================= -->
        <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl p-5 sm:p-7 shadow-sm border border-surface-200 dark:border-surface-700">
          <div class="flex items-center gap-3 pb-4 mb-5 border-b border-surface-200 dark:border-surface-700">
            <div class="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center font-bold">
              <i class="pi pi-id-card text-base"></i>
            </div>
            <div>
              <h2 class="text-base font-bold text-surface-900 dark:text-surface-0">3. Ticket Assignment</h2>
              <p class="text-xs text-muted-color">Assign ticket to certified workshop technician / lead mechanic</p>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="md:col-span-2">
              <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                Assignee / Technician <span class="text-red-500">*</span>
              </label>
              <p-select
                [options]="assigneeOptions"
                formControlName="assigneeId"
                optionLabel="label"
                optionValue="value"
                placeholder="Select Assignee / Technician"
                [filter]="true"
                filterBy="label"
                [loading]="isLoadingAssignees"
                appendTo="body"
                styleClass="w-full"
                [ngClass]="{ 'ng-invalid ng-dirty': isFieldInvalid('assigneeId') }"
              ></p-select>
              <div *ngIf="isFieldInvalid('assigneeId')" class="text-red-500 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <i class="pi pi-exclamation-circle text-[11px]"></i>
                Technician assignment is required.
              </div>
            </div>
          </div>
        </div>
        <!-- ============================================================= -->
        <!-- SECTION 4: BICYCLE INTAKE CONDITION AND ADDITIONAL NOTES (UDF)-->
        <!-- ============================================================= -->
        <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl p-5 sm:p-7 shadow-sm border border-surface-200 dark:border-surface-700">
          <div class="flex items-center gap-3 pb-4 mb-5 border-b border-surface-200 dark:border-surface-700">
            <div class="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
              <i class="pi pi-clipboard text-base"></i>
            </div>
            <div>
              <h2 class="text-base font-bold text-surface-900 dark:text-surface-0">4. Bicycle Intake Condition and Additional Notes</h2>
              <p class="text-xs text-muted-color">Log condition rating, distance travelled, pre-existing damage, accessories, and inspection records</p>
            </div>
          </div>

          <div class="space-y-5">
            <!-- Row 1: Condition (UDF1) & Approx Distance (UDF3) -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                  Bicycle Condition at Intake (UDF1)
                </label>
                <p-select
                  [options]="conditionOptions"
                  formControlName="udF1"
                  placeholder="Select Condition"
                  appendTo="body"
                  styleClass="w-full"
                ></p-select>
              </div>

              <div>
                <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                  Approx. Distance Travelled (UDF3)
                </label>
                <input
                  pInputText
                  formControlName="udF3"
                  placeholder="e.g. 1500 km or 900 miles"
                  class="w-full"
                />
              </div>
            </div>

            <!-- Visible Damage / Pre-existing Defects (UDF2) -->
            <div>
              <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                Visible Damage / Pre-existing Defects (UDF2)
              </label>
              <textarea
                pTextarea
                formControlName="udF2"
                rows="2"
                placeholder="Note any pre-existing scratches, paint chips, frame dents, rim dings, or cracked components..."
                class="w-full"
              ></textarea>
            </div>

            <!-- Components Requiring Attention (UDF7) -->
            <div>
              <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                Components Requiring Attention (UDF7)
              </label>
              <div class="flex flex-wrap gap-1.5 mb-2">
                <button
                  type="button"
                  *ngFor="let comp of commonComponents"
                  (click)="toggleComponent(comp)"
                  [class]="isComponentSelected(comp) 
                    ? 'px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-500 text-white shadow-sm transition-all' 
                    : 'px-2.5 py-1 rounded-full text-xs font-medium bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700 transition-all'"
                >
                  <i class="pi mr-1" [ngClass]="isComponentSelected(comp) ? 'pi-check' : 'pi-plus'"></i>
                  {{ comp }}
                </button>
              </div>
              <input
                pInputText
                formControlName="udF7"
                placeholder="Selected components: Brakes, Chain, Drivetrain..."
                class="w-full text-xs"
              />
            </div>

            <!-- Accessories Received (UDF4) -->
            <div>
              <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                Accessories Received with Bicycle (UDF4)
              </label>
              <div class="flex flex-wrap gap-1.5 mb-2">
                <button
                  type="button"
                  *ngFor="let acc of commonAccessories"
                  (click)="toggleAccessory(acc)"
                  [class]="isAccessorySelected(acc) 
                    ? 'px-2.5 py-1 rounded-full text-xs font-semibold bg-primary text-white shadow-sm transition-all' 
                    : 'px-2.5 py-1 rounded-full text-xs font-medium bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700 transition-all'"
                >
                  <i class="pi mr-1" [ngClass]="isAccessorySelected(acc) ? 'pi-check' : 'pi-plus'"></i>
                  {{ acc }}
                </button>
              </div>
              <input
                pInputText
                formControlName="udF4"
                placeholder="e.g. Pedals, Front Light, Water Bottle Cage, Bike Computer..."
                class="w-full text-xs"
              />
            </div>

            <!-- Intake Photo Reference (UDF5) -->
            <div>
              <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                Intake Photo Reference (UDF5)
              </label>
              <input
                pInputText
                formControlName="udF5"
                placeholder="URL or identifier only if supported by backend (leave blank if unsupported)"
                class="w-full"
              />
              <span class="text-[11px] text-muted-color mt-1 block">
                Note: Backend stores URL/ID references only. Base64 photo payloads are omitted to match API contract.
              </span>
            </div>

            <!-- Collapsible Mechanic Diagnostic & Work Log (UDF8, UDF9, UDF10) -->
            <div class="border border-surface-200 dark:border-surface-700 rounded-xl overflow-hidden bg-surface-50/50 dark:bg-surface-800/30 mt-4">
              <button
                type="button"
                (click)="showMechanicSection = !showMechanicSection"
                class="w-full p-4 flex items-center justify-between text-left hover:bg-surface-100/60 dark:hover:bg-surface-800/60 transition-colors"
              >
                <div class="flex items-center gap-2">
                  <i class="pi pi-wrench text-orange-500"></i>
                  <span class="text-xs sm:text-sm font-bold text-surface-900 dark:text-surface-0">
                    Mechanic Diagnostic Findings & Work Log (UDF8, UDF9, UDF10)
                  </span>
                  <span class="text-[11px] text-muted-color">(Click to expand/collapse)</span>
                </div>
                <i class="pi text-xs text-muted-color" [ngClass]="showMechanicSection ? 'pi-chevron-up' : 'pi-chevron-down'"></i>
              </button>

              <div *ngIf="showMechanicSection" class="p-5 pt-3 space-y-4 border-t border-surface-200 dark:border-surface-700 bg-surface-0 dark:bg-surface-900">
                <!-- Inspection Findings (UDF8) -->
                <div>
                  <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                    Inspection Findings (UDF8)
                  </label>
                  <textarea
                    pTextarea
                    formControlName="udF8"
                    rows="2"
                    placeholder="Mechanic diagnostic findings (e.g. Chain wear at 0.75%, brake fluid darkened, front rim out of true by 1.2mm)..."
                    class="w-full"
                  ></textarea>
                </div>

                <!-- Repair Work Performed (UDF9) -->
                <div>
                  <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                    Repair Work Performed / Work Completed (UDF9)
                  </label>
                  <textarea
                    pTextarea
                    formControlName="udF9"
                    rows="2"
                    placeholder="Summary of repair actions completed (e.g. Flushed hydraulic brakes, tuned gears, trued wheel)..."
                    class="w-full"
                  ></textarea>
                </div>

                <!-- Work Approval & Parts Replaced (UDF10) -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                      Work Approval Status
                    </label>
                    <p-select
                      [options]="approvalOptions"
                      [(ngModel)]="selectedApprovalStatus"
                      [ngModelOptions]="{standalone: true}"
                      placeholder="Select Approval"
                      appendTo="body"
                      styleClass="w-full"
                      (onChange)="syncApprovalToUdf()"
                    ></p-select>
                  </div>
                  <div class="md:col-span-2">
                    <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                      Parts Replaced & Additional Notes (UDF10)
                    </label>
                    <input
                      pInputText
                      formControlName="udF10"
                      placeholder="e.g. [Approval: Approved] 1x Shimano CN-M8100 12s Chain, 2x SwissStop Disc Pads"
                      class="w-full"
                    />
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <!-- Section 6: Spare Parts & Stock Reservation -->
        <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-xs overflow-hidden">
          <div class="px-5 py-3.5 bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-700 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <i class="pi pi-box text-orange-500"></i>
              <h2 class="text-sm font-bold text-surface-900 dark:text-surface-0 m-0 uppercase tracking-wide">
                Spare Parts & Stock Reservation
              </h2>
            </div>
            <span class="text-xs text-muted-color">Reserves on Save · Deducts on Technician Confirm Use</span>
          </div>

          <div class="p-5 space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div class="md:col-span-7">
                <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                  Catalogue Part (Available Stock)
                </label>
                <p-select
                  [options]="availablePartOptions()"
                  [(ngModel)]="selectedPartProductId"
                  [ngModelOptions]="{standalone: true}"
                  optionLabel="label"
                  optionValue="productId"
                  [filter]="true"
                  placeholder="Select part..."
                  appendTo="body"
                  styleClass="w-full"
                ></p-select>
              </div>
              <div class="md:col-span-3">
                <label class="block text-xs font-bold text-surface-700 dark:text-surface-300 uppercase tracking-wider mb-1.5">
                  Qty
                </label>
                <p-inputnumber
                  [(ngModel)]="selectedPartQty"
                  [ngModelOptions]="{standalone: true}"
                  [min]="1"
                  [showButtons]="true"
                  inputStyleClass="w-full"
                  styleClass="w-full"
                ></p-inputnumber>
              </div>
              <div class="md:col-span-2">
                <p-button
                  type="button"
                  label="Add Part"
                  icon="pi pi-plus"
                  severity="secondary"
                  [outlined]="true"
                  styleClass="w-full"
                  (click)="addPlannedPart()"
                ></p-button>
              </div>
            </div>

            @if (partSelectionError()) {
              <p-message severity="error" [text]="partSelectionError()!"></p-message>
            }

            @if (plannedParts().length > 0) {
              <div class="space-y-2">
                @for (p of plannedParts(); track p.productId + '-' + ($index)) {
                  <div class="p-3 rounded-xl border border-surface-200 dark:border-surface-700 flex flex-wrap items-center justify-between gap-3">
                    <div class="min-w-0">
                      <div class="font-semibold text-sm text-surface-900 dark:text-surface-0">{{ p.productName }}</div>
                      <div class="text-xs text-muted-color flex flex-wrap gap-3 mt-0.5">
                        <span>Price: ₹{{ p.unitPrice | number:'1.2-2' }}</span>
                        <span>Available: {{ p.availableStock }}</span>
                        @if (p.id) {
                          <span>Reserved: {{ p.reservedQuantity }}</span>
                          <span>Used: {{ p.consumedQuantity }}</span>
                          <span>Released: {{ p.releasedQuantity }}</span>
                        } @else {
                          <span class="text-amber-600 font-medium">Unsaved (will reserve on save)</span>
                        }
                      </div>
                    </div>
                    <div class="flex items-center gap-2">
                      <p-tag [value]="p.id ? p.lineStatus : 'Unsaved'" [severity]="p.consumedQuantity > 0 ? 'success' : 'info'" [rounded]="true"></p-tag>
                      @if (p.id && authService.isPureTechnician() && p.reservedQuantity > 0 && !isTicketLocked()) {
                        <p-inputnumber
                          [(ngModel)]="confirmQtyByLine[p.id]"
                          [ngModelOptions]="{standalone: true}"
                          [min]="1"
                          [max]="p.reservedQuantity"
                          inputStyleClass="w-16 text-center"
                        ></p-inputnumber>
                        <p-button
                          type="button"
                          label="Confirm Used"
                          size="small"
                          severity="success"
                          [loading]="confirmingUseId() === p.id"
                          (click)="confirmPartUsage(p)"
                        ></p-button>
                      }
                      @if (p.consumedQuantity === 0 && !isTicketLocked()) {
                        <p-button
                          type="button"
                          icon="pi pi-trash"
                          severity="danger"
                          [text]="true"
                          size="small"
                          aria-label="Remove part"
                          (click)="removePlannedPart($index)"
                        ></p-button>
                      }
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="text-xs text-muted-color italic">No spare parts attached to this ticket yet.</div>
            }
          </div>
        </div>

        <!-- Action Footer -->
        <div class="flex items-center justify-end gap-3 pt-4 border-t border-surface-200 dark:border-surface-700">
          <p-button
            label="Cancel"
            icon="pi pi-times"
            severity="secondary"
            [outlined]="true"
            routerLink="/services"
            [disabled]="submitting"
          ></p-button>
          <p-button
            type="submit"
            [label]="isEditMode ? 'Save Changes' : 'Create Service Ticket'"
            [icon]="isEditMode ? 'pi pi-check' : 'pi pi-plus'"
            [loading]="submitting"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none font-semibold text-white px-6 shadow-sm"
          ></p-button>
        </div>

      </form>
    </div>
  `
})
export class ServiceFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private notificationService = inject(AppNotificationService);
  public authService = inject(AuthService);
  private inventoryService = inject(InventoryService);

  plannedParts = signal<TicketPartDto[]>([]);
  availablePartOptions = signal<Array<{ productId: string; label: string; productName: string; unitPrice: number; availableStock: number }>>([]);
  selectedPartProductId: string | null = null;
  selectedPartQty = 1;
  partSelectionError = signal<string | null>(null);
  confirmQtyByLine: Record<string, number> = {};
  confirmingUseId = signal<string | null>(null);
  isTicketLocked = signal<boolean>(false);
  private posthogService = inject(PosthogService);
  protected ticketService = inject(TicketService);
  protected miscService = inject(MiscService);
  protected cycleService = inject(CycleService);
  private customerService = inject(CustomerService);
  private destroy$ = new Subject<void>();
  private customerSearch$ = new Subject<string>();
  protected catalogService = inject(FreewheelCatalogService);

  serviceForm!: FormGroup;
  submitting = false;
  isEditMode = false;
  editTicketId: string | null = null;
  showMechanicSection = false;

  // Dropdown states & Loading flags
  isLoadingCustomers = signal<boolean>(false);
  isLoadingCycles = signal<boolean>(false);
  isLoadingAssignees = false;
  noCyclesFound = false;

  private cycleFetchSubscription?: Subscription;

  // Selected cycle model for 7 key specifications display
  selectedBicycle: CycleSpecSummary | null = null;

  // Dropdown options
  customerOptions = signal<{ label: string; value: string; data?: MiscCustomer }[]>([]);
  cycleOptions: { label: string; value: string; data?: CustomerCycleLookup }[] = [];
  statusOptions: { label: string; value: string }[] = [];
  priorityOptions: { label: string; value: string }[] = [];
  assigneeOptions: { label: string; value: string; data?: MiscUser }[] = [];
  serviceCatalogueOptions = signal<{ label: string; value: string }[]>([]);

  conditionOptions = SERVICE_TICKET_UDF_DEFINITIONS.find(d => d.field === 'udF1')?.options || [
    { label: 'Good (Clean & Well Kept)', value: 'Good' },
    { label: 'Fair (Normal Wear & Tear)', value: 'Fair' },
    { label: 'Poor (Excessive Grime / Heavy Wear)', value: 'Poor' },
    { label: 'Severely Damaged (Crash / Structural)', value: 'Severely Damaged' }
  ];

  approvalOptions = [
    { label: 'Approved by Customer', value: 'Approved' },
    { label: 'Pending Customer Approval', value: 'Pending Approval' },
    { label: 'Declined', value: 'Declined' },
    { label: 'Not Applicable', value: 'Not Applicable' }
  ];

  selectedApprovalStatus = 'Approved';
  selectedRequestedServices: string[] = [];
  selectedComponentsList: string[] = [];
  selectedAccessoriesList: string[] = [];

  commonComponents = [
    'Brakes',
    'Chain',
    'Cassette',
    'Wheels & Spokes',
    'Tyres & Tubes',
    'Suspension / Fork',
    'Electrical / Battery',
    'Bottom Bracket / Bearings',
    'Handlebars / Cockpit',
    'Pedals'
  ];

  commonAccessories = [
    'Pedals',
    'Front Light',
    'Rear Light',
    'Water Bottle Cage',
    'Lock / Chain',
    'Bike Computer / GPS',
    'Saddle Bag',
    'Bell',
    'Helmet',
    'None'
  ];

  ngOnInit(): void {
    this.initForm();
    this.loadCatalogServices();
    this.loadInventoryParts();
    this.setupCustomerTypeahead();
    this.loadMiscLookups();
    this.checkEditModeAndParams();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.cycleFetchSubscription) {
      this.cycleFetchSubscription.unsubscribe();
    }
  }

  private setupCustomerTypeahead(): void {
    this.customerSearch$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((query) => {
          this.isLoadingCustomers.set(true);
          return this.miscService.searchCustomers(query, 50).pipe(
            catchError(() => of([] as MiscCustomer[])),
            finalize(() => this.isLoadingCustomers.set(false))
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((customers) => {
        this.isLoadingCustomers.set(false);
        const selectedId = this.serviceForm.get('customerId')?.value;
        const currentOpts = this.customerOptions();
        const selectedOpt = selectedId ? currentOpts.find((o) => o.value === selectedId) : undefined;
        const nextOpts: { label: string; value: string; data?: MiscCustomer }[] = (customers || []).map((c:any) => ({
          label: `${c.name} (${c.phoneNumber || 'No Phone'})`,
          value: c.id,
          data: c,
        }));
        if (selectedOpt && !nextOpts.some((o) => o.value === selectedOpt.value)) {
          nextOpts.unshift(selectedOpt);
        }
        this.customerOptions.set(nextOpts);
      });
  }

  onCustomerDropdownShow(): void {
    if (this.customerOptions().length === 0) {
      this.customerSearch$.next('');
    }
  }

  onCustomerFilter(event: { filter?: string }): void {
    this.customerSearch$.next((event?.filter ?? '').trim());
  }

  private hydrateSelectedCustomer(customerId: string): void {
    if (!customerId || this.customerOptions().some((o) => o.value === customerId)) {
      return;
    }
    this.customerService
      .getCustomerById(customerId)
      .pipe(catchError(() => of(null)), takeUntil(this.destroy$))
      .subscribe((cust) => {
        if (!cust) return;
        const option = {
          label: `${cust.name} (${cust.phoneNumber || 'No Phone'})`,
          value: cust.id,
          data: {
            id: cust.id,
            name: cust.name,
            phoneNumber: cust.phoneNumber,
            email: cust.email,
            address: cust.address,
          } as MiscCustomer,
        };
        if (!this.customerOptions().some((o) => o.value === cust.id)) {
          this.customerOptions.update((prev) => [option, ...prev]);
        }
        if (!this.isEditMode && !this.serviceForm.get('contactPhone')?.value) {
          this.serviceForm.patchValue({
            contactPhone: cust.phoneNumber || '',
            contactEmail: cust.email || '',
          });
        }
      });
  }

  private initForm(): void {
    this.serviceForm = this.fb.group({
      customerId: ['', Validators.required],
      cycleId: ['', Validators.required],
      companyName: [''],
      statusId: ['', Validators.required],
      priorityId: ['', Validators.required],
      assigneeId: ['', Validators.required],
      contactPhone: ['', Validators.required],
      contactEmail: ['', [Validators.email]],
      description: ['', [Validators.required, Validators.minLength(3)]],
      // UDF fields (Single Source of Truth)
      udF1: ['Good'], // Bicycle Condition at Intake
      udF2: [''],     // Visible Damage / Defects
      udF3: [''],     // Approx Distance Travelled
      udF4: [''],     // Accessories Received
      udF5: [''],     // Intake Photo Reference
      udF6: [''],     // Bicycle Type / Requested Services
      udF7: [''],     // Components Requiring Attention
      udF8: [''],     // Inspection Findings
      udF9: [''],     // Repair Work Performed
      udF10: ['']     // Work Approval & Parts Replaced
    });
  }

  private loadCatalogServices(): void {
    this.miscService
      .getServices()
      .pipe(
        catchError(() => of([])),
        takeUntil(this.destroy$)
      )
      .subscribe((services) => {
        if (services && services.length > 0) {
          this.serviceCatalogueOptions.set(services.map((s) => ({
            label: s.name,
            value: s.name,
          })));
        } else {
          this.serviceCatalogueOptions.set(this.catalogService.services().map((s) => ({
            label: s.name,
            value: s.name,
          })));
        }
      });
  }

  private loadMiscLookups(): void {
    this.isLoadingAssignees = true;

    forkJoin({
      statuses: this.miscService.getStatuses().pipe(catchError(() => of([] as MiscStatus[]))),
      priorities: this.miscService.getPriorities().pipe(catchError(() => of([] as MiscPriority[]))),
      users: this.miscService.getUsers().pipe(catchError(() => of([] as MiscUser[]))),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (lookups) => {
          this.isLoadingAssignees = false;

          if (lookups.statuses && lookups.statuses.length > 0) {
            this.statusOptions = lookups.statuses.map(s => ({
              label: s.name,
              value: s.id
            }));
          } else {
            this.statusOptions = [];
          }
          if (!this.serviceForm.get('statusId')?.value && this.statusOptions.length > 0) {
            this.serviceForm.patchValue({ statusId: this.statusOptions[0].value });
          }

          if (lookups.priorities && lookups.priorities.length > 0) {
            this.priorityOptions = lookups.priorities.map(p => ({
              label: p.name,
              value: p.id
            }));
          } else {
            this.priorityOptions = [];
          }
          if (!this.serviceForm.get('priorityId')?.value && this.priorityOptions.length > 0) {
            const medium = this.priorityOptions.find(p => p.label.toLowerCase().includes('medium')) || this.priorityOptions[0];
            this.serviceForm.patchValue({ priorityId: medium.value });
          }

          if (lookups.users && lookups.users.length > 0) {
            this.assigneeOptions = lookups.users.map(u => ({
              label: `${(u.firstName ? `${u.firstName} ${u.lastName || ''}`.trim() : u.email)} (${u.email || 'Staff'})`,
              value: u.id,
              data: u
            }));
          } else {
            this.assigneeOptions = [];
          }
          if (!this.serviceForm.get('assigneeId')?.value && this.assigneeOptions.length > 0) {
            this.serviceForm.patchValue({ assigneeId: this.assigneeOptions[0].value });
          }

          this.processInitialParameters();
        },
        error: () => {
          this.isLoadingAssignees = false;
          this.assigneeOptions = [];
          this.notificationService.showError('Lookup Notice', 'Unable to retrieve dropdown options from API.');
          this.processInitialParameters();
        }
      });
  }

  private checkEditModeAndParams(): void {
    const idFromRoute = this.route.snapshot.paramMap.get('id');
    const editIdFromQuery = this.route.snapshot.queryParamMap.get('editTicketId') || this.route.snapshot.queryParamMap.get('id');
    const ticketId = idFromRoute || editIdFromQuery;

    if (ticketId) {
      this.isEditMode = true;
      this.editTicketId = ticketId;
      this.loadExistingTicket(ticketId);
    }
  }

  private processInitialParameters(): void {
    if (this.isEditMode) return;

    this.route.queryParams.subscribe(params => {
      const customerId = params['customerId'];
      const cycleId = params['cycleId'];
      const desc = params['description'];

      if (customerId) {
        this.hydrateSelectedCustomer(customerId);
        this.serviceForm.patchValue({ customerId });
        this.onCustomerChange(customerId, cycleId);
      }
      if (desc) {
        this.serviceForm.patchValue({ description: desc });
      }
    });
  }

  private loadExistingTicket(ticketId: string): void {
    if (!this.authService.isAdmin()) {
      this.notificationService.showWarning('Restricted', 'Ticket details are restricted to Administrators.');
      this.router.navigateByUrl('/services');
      return;
    }
    this.ticketService.getTicketById(ticketId).subscribe({
      next: (ticket) => {
        if (!ticket) return;

        const udfValues = extractUdfFromTicket(ticket);

        this.serviceForm.patchValue({
          customerId: ticket.customerId,
          cycleId: ticket.cycleId,
          companyName: ticket.companyName || '',
          statusId: ticket.statusId,
          priorityId: ticket.priorityId,
          assigneeId: ticket.assigneeId,
          contactPhone: ticket.contactPhone,
          contactEmail: ticket.contactEmail,
          description: ticket.description || '',
          udF1: udfValues.udF1 || 'Good',
          udF2: udfValues.udF2 || '',
          udF3: udfValues.udF3 || '',
          udF4: udfValues.udF4 || '',
          udF5: udfValues.udF5 || '',
          udF6: udfValues.udF6 || '',
          udF7: udfValues.udF7 || '',
          udF8: udfValues.udF8 || '',
          udF9: udfValues.udF9 || '',
          udF10: udfValues.udF10 || ''
        });

        // Parse accessories and components lists
        if (udfValues.udF4) {
          this.selectedAccessoriesList = udfValues.udF4.split(',').map(s => s.trim()).filter(Boolean);
        }
        if (udfValues.udF7) {
          this.selectedComponentsList = udfValues.udF7.split(',').map(s => s.trim()).filter(Boolean);
        }
        if (udfValues.udF6) {
          this.selectedRequestedServices = udfValues.udF6.split(',').map(s => s.trim()).filter(Boolean);
        }
        if (udfValues.udF8 || udfValues.udF9 || udfValues.udF10) {
          this.showMechanicSection = true;
        }
        this.isTicketLocked.set(Boolean(ticket.isLocked));
        this.ticketService.getTicketParts(ticketId).pipe(takeUntil(this.destroy$)).subscribe({
          next: (res) => {
            this.plannedParts.set(res.parts || []);
            for (const p of res.parts || []) {
              if (p.id && p.reservedQuantity > 0) {
                this.confirmQtyByLine[p.id] = p.reservedQuantity;
              }
            }
          }
        });

        // Hydrate selected customer and fetch customer cycles for bicycle details
        if (ticket.customerId) {
          this.hydrateSelectedCustomer(ticket.customerId);
          this.fetchCustomerCycles(ticket.customerId, false, ticket.cycleId);
        }
      },
      error: (err) => {
        this.notificationService.handleApiError('load ticket details', err, 'Unable to load ticket details for editing.');
      }
    });
  }

  /**
   * Called when Customer selection changes:
   * 1. Prepopulates contact phone and email from customer data.
   * 2. Clears previous cycle selection and options immediately.
   * 3. Fetches cycles via GET /api/misc/customers/{customerId}/cycles.
   */
  onCustomerChange(customerId: string, targetCycleId?: string): void {
    if (!customerId || !customerId.trim()) {
      this.serviceForm.patchValue({
        cycleId: '',
        contactPhone: '',
        contactEmail: '',
        companyName: ''
      });
      this.cycleOptions = [];
      this.selectedBicycle = null;
      this.noCyclesFound = false;
      return;
    }

    // Prepopulate contact details from customer records
    const custOption = this.customerOptions().find(c => c.value === customerId);
    const backendCust = custOption?.data || this.miscService.customers().find(c => c.id === customerId);

    const phone = backendCust?.phoneNumber || '';
    const email = backendCust?.email || '';

    this.serviceForm.patchValue({
      contactPhone: phone,
      contactEmail: email,
      companyName: this.serviceForm.get('companyName')?.value || ''
    });

    // Fetch cycles for customer
    this.fetchCustomerCycles(customerId, true, targetCycleId);
  }

  /**
   * Fetches cycles specifically registered for the given customer ID.
   * Cancels any in-flight requests and handles empty / error states.
   */
  fetchCustomerCycles(customerId: string, autoSelectFirst = true, targetCycleId?: string): void {
    if (!customerId || !customerId.trim()) return;

    // 1. Clear previous cycle selections immediately
    this.serviceForm.patchValue({ cycleId: '' });
    this.cycleOptions = [];
    this.selectedBicycle = null;
    this.noCyclesFound = false;
    this.isLoadingCycles.set(true);

    // 2. Cancel any pending request
    if (this.cycleFetchSubscription) {
      this.cycleFetchSubscription.unsubscribe();
    }

    // 3. Call GET /api/misc/customers/{customerId}/cycles
    this.cycleFetchSubscription = this.miscService.getCustomerCycles(customerId).pipe(
      catchError((err) => {
        this.isLoadingCycles.set(false);
        this.notificationService.showWarning(
          'Cycles API Notice',
          `Could not retrieve cycles from /api/misc/customers/${customerId}/cycles.`
        );
        return of([] as CustomerCycleLookup[]);
      })
    ).subscribe({
      next: (cycles) => {
        this.isLoadingCycles.set(false);

        const mappedCycles: CustomerCycleLookup[] = cycles || [];

        if (mappedCycles.length > 0) {
          this.noCyclesFound = false;
          this.cycleOptions = mappedCycles.map(c => {
            const cycleId = c.id || c.cycleId || '';
            const brand = c.brand ? `${c.brand} ` : '';
            const model = c.model || c.cycleModel || 'Bicycle';
            const sn = c.serialNumber || c.frameNumber ? ` [S/N: ${c.serialNumber || c.frameNumber}]` : '';
            const type = c.bicycleType || c.type ? ` • ${c.bicycleType || c.type}` : '';
            return {
              label: `${brand}${model}${type}${sn}`,
              value: cycleId,
              data: c
            };
          });

          // Determine cycle to select
          let selectedId = '';
          if (targetCycleId && this.cycleOptions.some(o => o.value === targetCycleId)) {
            selectedId = targetCycleId;
          } else if (autoSelectFirst && this.cycleOptions.length > 0) {
            selectedId = this.cycleOptions[0].value;
          }

          if (selectedId) {
            this.serviceForm.patchValue({ cycleId: selectedId });
            this.onCycleChange(selectedId);
          }
        } else {
          this.noCyclesFound = true;
          this.cycleOptions = [];
          this.selectedBicycle = null;
        }
      },
      error: () => {
        this.isLoadingCycles.set(false);
        this.noCyclesFound = true;
        this.cycleOptions = [];
        this.selectedBicycle = null;
      }
    });
  }

  /**
   * Called when bicycle is selected in the dropdown.
   * Updates the read-only 7-spec summary card.
   */
  onCycleChange(cycleId: string): void {
    if (!cycleId) {
      this.selectedBicycle = null;
      return;
    }

    const selectedOption = this.cycleOptions.find(o => o.value === cycleId);
    const cycleData = selectedOption?.data;

    const brand = cycleData?.brand || '';
    const model = cycleData?.model || cycleData?.cycleModel || 'Bicycle';
    const bicycleType = cycleData?.bicycleType || cycleData?.type || 'Road';
    const serialNumber = cycleData?.serialNumber || cycleData?.frameNumber || 'N/A';
    const brakeSystem = cycleData?.brakeSystem || cycleData?.brakeType || 'Standard';
    const drivetrain = cycleData?.drivetrain || cycleData?.gearSystem || 'Standard';
    const wheelSize = cycleData?.wheelSize || '';
    const tyreSize = cycleData?.tyreSize || '';
    const wheelTyreSize = wheelSize && tyreSize ? `${wheelSize} • ${tyreSize}` : (wheelSize || tyreSize || 'Standard');

    this.selectedBicycle = {
      id: cycleId,
      brand,
      model,
      bicycleType,
      serialNumber,
      brakeSystem,
      drivetrain,
      wheelTyreSize,
      status: cycleData?.status || 'Active'
    };

    // Auto populate UDF6 bicycle type if empty
    if (!this.serviceForm.get('udF6')?.value) {
      this.serviceForm.patchValue({
        udF6: `${brand} ${model} (${bicycleType})`
      });
    }
  }

  toggleComponent(comp: string): void {
    const idx = this.selectedComponentsList.indexOf(comp);
    if (idx >= 0) {
      this.selectedComponentsList.splice(idx, 1);
    } else {
      this.selectedComponentsList.push(comp);
    }
    this.serviceForm.patchValue({
      udF7: this.selectedComponentsList.join(', ')
    });
  }

  isComponentSelected(comp: string): boolean {
    return this.selectedComponentsList.includes(comp);
  }

  toggleAccessory(acc: string): void {
    if (acc === 'None') {
      this.selectedAccessoriesList = ['None'];
    } else {
      this.selectedAccessoriesList = this.selectedAccessoriesList.filter(a => a !== 'None');
      const idx = this.selectedAccessoriesList.indexOf(acc);
      if (idx >= 0) {
        this.selectedAccessoriesList.splice(idx, 1);
      } else {
        this.selectedAccessoriesList.push(acc);
      }
    }
    this.serviceForm.patchValue({
      udF4: this.selectedAccessoriesList.join(', ')
    });
  }

  isAccessorySelected(acc: string): boolean {
    return this.selectedAccessoriesList.includes(acc);
  }

  syncCatalogueServicesToUdf(): void {
    if (this.selectedRequestedServices.length > 0) {
      this.serviceForm.patchValue({
        udF6: this.selectedRequestedServices.join(', ')
      });
    }
  }

  syncApprovalToUdf(): void {
    let current = this.serviceForm.get('udF10')?.value || '';
    if (this.selectedApprovalStatus && !current.includes(this.selectedApprovalStatus)) {
      current = current ? `[Approval: ${this.selectedApprovalStatus}] ${current}` : `[Approval: ${this.selectedApprovalStatus}]`;
      this.serviceForm.patchValue({ udF10: current });
    }
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.serviceForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched || this.submitting));
  }

  onSubmit(): void {
    if (this.serviceForm.invalid) {
      this.serviceForm.markAllAsTouched();
      this.notificationService.showWarning(
        'Form Incomplete',
        'Please complete all required fields marked with *.'
      );
      return;
    }

    this.submitting = true;
    const formVal = this.serviceForm.value;

    // Build centralized UDF payload through mapping helper
    const udfPayload = buildServiceTicketUdfPayload({
      udF1: formVal.udF1,
      udF2: formVal.udF2,
      udF3: formVal.udF3,
      udF4: formVal.udF4,
      udF5: formVal.udF5,
      udF6: this.selectedRequestedServices.length > 0 ? this.selectedRequestedServices.join(', ') : formVal.udF6,
      udF7: formVal.udF7,
      udF8: formVal.udF8,
      udF9: formVal.udF9,
      udF10: formVal.udF10
    });

    if (this.isEditMode && this.editTicketId) {
      // UPDATE TICKET
      const updatePayload: UpdateTicketRequest = {
        statusId: formVal.statusId,
        priorityId: formVal.priorityId,
        assigneeId: formVal.assigneeId,
        contactPhone: formVal.contactPhone,
        contactEmail: formVal.contactEmail,
        description: formVal.description,
        ...udfPayload,
        parts: this.plannedParts().map((p) => ({
          ticketPartId: p.id || null,
          productId: p.productId,
          quantity: p.quantity,
          notes: p.notes ?? null
        }))
      };

      this.ticketService.updateTicket(this.editTicketId, updatePayload).subscribe({
        next: () => {
          this.submitting = false;
          this.notificationService.showApiSuccess(
            'update',
            'Service ticket',
            `Ticket #${this.editTicketId?.substring(0, 8).toUpperCase()} updated successfully.`
          );
          setTimeout(() => {
            this.router.navigate(['/services']);
          }, 800);
        },
        error: (err) => {
          this.submitting = false;
          this.notificationService.handleApiError('update service ticket', err);
        }
      });
    } else {
      // CREATE TICKET
      const createPayload: CreateTicketRequest = {
        customerId: formVal.customerId,
        cycleId: formVal.cycleId,
        companyName: formVal.companyName?.trim() ? formVal.companyName.trim() : null,
        statusId: formVal.statusId,
        priorityId: formVal.priorityId,
        assigneeId: formVal.assigneeId,
        contactPhone: formVal.contactPhone,
        contactEmail: formVal.contactEmail,
        description: formVal.description,
        ...udfPayload,
        parts: this.plannedParts().map((p) => ({
          productId: p.productId,
          quantity: p.quantity,
          notes: p.notes ?? null
        }))
      };

      this.ticketService.createTicket(createPayload).subscribe({
        next: (res) => {
          this.submitting = false;
          const ctx = this.authService.getAnalyticsContext();
          this.posthogService.capture('service_booking_completed', {
            ...(ctx.isAuthenticated && ctx.userId ? { user_id: ctx.userId } : {}),
            user_role: ctx.userRole,
            is_authenticated: ctx.isAuthenticated,
            application_section: 'Services',
            selected_services_count: this.selectedRequestedServices.length,
          });
          this.notificationService.showApiSuccess(
            'create',
            'Service ticket',
            `Service Ticket #${res.id ? res.id.substring(0, 8).toUpperCase() : 'NEW'} created successfully in backend database!`
          );
          setTimeout(() => {
            this.router.navigate(['/services']);
          }, 800);
        },
        error: (err) => {
          this.submitting = false;
          this.notificationService.handleApiError('create service ticket', err);
        }
      });
    }
  }

  private loadInventoryParts(): void {
    this.inventoryService
      .getInventoryPaged({ page: 1, pageSize: 100 })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const opts = (res.items || []).map((item: InventoryItemDto) => {
            const avail = item.availableQuantity ?? Math.max(0, item.quantityOnHand - (item.reservedQuantity ?? 0));
            return {
              productId: item.productId,
              productName: item.productName,
              unitPrice: item.sellingPrice,
              availableStock: avail,
              label: `${item.productName}${item.sku ? ` (${item.sku})` : ''} — ₹${item.sellingPrice.toFixed(2)} (Avail: ${avail})`
            };
          });
          this.availablePartOptions.set(opts);
        },
        error: () => {}
      });
  }

  addPlannedPart(): void {
    this.partSelectionError.set(null);
    if (!this.selectedPartProductId || !this.selectedPartQty || this.selectedPartQty <= 0) {
      this.partSelectionError.set('Select a part and enter a valid positive quantity.');
      return;
    }

    const opt = this.availablePartOptions().find((o) => o.productId === this.selectedPartProductId);
    if (!opt) return;

    const existingIdx = this.plannedParts().findIndex((p) => p.productId === opt.productId);
    const existingReserved = existingIdx >= 0 ? this.plannedParts()[existingIdx].reservedQuantity : 0;
    const currentQty = existingIdx >= 0 ? this.plannedParts()[existingIdx].quantity : 0;
    const addQty = Number(this.selectedPartQty);
    const maxAdditional = opt.availableStock;

    if (currentQty + addQty - (existingIdx >= 0 ? this.plannedParts()[existingIdx].consumedQuantity + existingReserved : 0) > maxAdditional) {
      this.partSelectionError.set(`Insufficient available stock for ${opt.productName}. Available: ${opt.availableStock}.`);
      return;
    }

    this.plannedParts.update((list) => {
      if (existingIdx >= 0) {
        return list.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: item.quantity + addQty } : item
        );
      }
      return [
        ...list,
        {
          id: '',
          ticketId: this.editTicketId || '',
          productId: opt.productId,
          productName: opt.productName,
          unitPrice: opt.unitPrice,
          gstRate: 0,
          quantity: addQty,
          reservedQuantity: 0,
          consumedQuantity: 0,
          releasedQuantity: 0,
          lineStatus: 'Unsaved',
          physicalStock: opt.availableStock,
          totalReservedStock: 0,
          availableStock: opt.availableStock
        }
      ];
    });
    this.selectedPartQty = 1;
  }

  removePlannedPart(index: number): void {
    this.plannedParts.update((list) => list.filter((_, i) => i !== index));
  }

  confirmPartUsage(part: TicketPartDto): void {
    if (!this.editTicketId || !part.id || this.confirmingUseId()) return;
    const qty = Number(this.confirmQtyByLine[part.id] || part.reservedQuantity);
    if (qty <= 0 || qty > part.reservedQuantity) {
      this.partSelectionError.set(`Confirmed quantity must be between 1 and ${part.reservedQuantity}.`);
      return;
    }

    this.confirmingUseId.set(part.id);
    this.partSelectionError.set(null);
    const idempotencyKey = `ui-${part.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    this.ticketService
      .confirmPartUse(this.editTicketId, part.id, qty, idempotencyKey)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.confirmingUseId.set(null);
          this.plannedParts.set(res.parts || []);
          for (const p of res.parts || []) {
            if (p.id && p.reservedQuantity > 0) {
              this.confirmQtyByLine[p.id] = p.reservedQuantity;
            }
          }
          this.loadInventoryParts();
          this.notificationService.showApiSuccess('update', 'Part consumption', `Confirmed ${qty} unit(s) used.`);
        },
        error: (err) => {
          this.confirmingUseId.set(null);
          this.notificationService.handleApiError('confirm part usage', err);
        }
      });
  }
}
