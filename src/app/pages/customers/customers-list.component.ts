import { Component, OnDestroy, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';

import { AuthService } from '../../common/services/auth.service';
import { CustomerService } from '../../services/customer.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { CustomerResponse, CreateCustomerRequest } from '../../models/api.models';

@Component({
  selector: 'app-customers-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DialogModule,
    TooltipModule,
    ProgressSpinnerModule,
    MessageModule
  ],
  template: `
    <div class="flex flex-col gap-6 max-w-[1600px] mx-auto pb-10">

      <!-- ============================================================= -->
      <!-- 1. HEADER                                                     -->
      <!-- ============================================================= -->
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-surface-0 dark:bg-surface-900 p-6 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-sm">
        <div>
          <div class="flex items-center gap-2 text-xs font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider mb-1">
            <i class="pi pi-users"></i> Fleet & CRM
          </div>
          <h1 class="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">
            Customer Directory
          </h1>
        </div>

        <div class="flex items-center gap-3">
          <p-button
            label="Refresh"
            icon="pi pi-refresh"
            [outlined]="true"
            severity="secondary"
            (click)="loadCustomers()"
            [loading]="isLoading()"
            size="small"
          ></p-button>

          <p-button
            label="Add Customer"
            icon="pi pi-user-plus"
            (click)="openAddCustomerDialog()"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold shadow-sm"
            size="small"
          ></p-button>
        </div>
      </div>



      <!-- ============================================================= -->
      <!-- 2. SEARCH & STATUS FILTER TOOLBAR                             -->
      <!-- ============================================================= -->
      <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="relative flex-1 max-w-md">
          <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-muted-color text-xs"></i>
          <input
            pInputText
            type="text"
            aria-label="Search customers"
            placeholder="Search name, phone, email, or code..."
            class="w-full pl-8 pr-3 py-2 text-sm"
            [ngModel]="searchTerm()"
            (ngModelChange)="onSearchChange($event)"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1 bg-surface-100 dark:bg-surface-800 p-1 rounded-lg" role="group" aria-label="Customer status filter">
            <button
              *ngFor="let opt of activeFilterOptions"
              type="button"
              (click)="selectActiveFilter(opt.value)"
              [class]="isActiveFilter() === opt.value
                ? 'px-2.5 py-1 text-xs font-semibold rounded-md bg-surface-0 dark:bg-surface-700 text-surface-900 dark:text-surface-0 shadow-sm'
                : 'px-2.5 py-1 text-xs font-medium rounded-md text-muted-color hover:text-surface-900'"
            >
              {{ opt.label }}
            </button>
          </div>
          <span class="text-xs text-muted-color font-medium px-2">{{ totalCount() }} total</span>
        </div>
      </div>

      <!-- ============================================================= -->
      <!-- 3. ERROR BANNER                                               -->
      <!-- ============================================================= -->
      <div *ngIf="loadError()" class="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-center justify-between">
        <div class="flex items-center gap-3 text-red-700 dark:text-red-300">
          <i class="pi pi-exclamation-triangle text-xl"></i>
          <div>
            <div class="text-xs text-red-600 dark:text-red-400">{{ loadErrorMessage() }}</div>
          </div>
        </div>
        <p-button
          label="Retry"
          icon="pi pi-refresh"
          severity="danger"
          size="small"
          (click)="loadCustomers()"
        ></p-button>
      </div>

      <!-- ============================================================= -->
      <!-- 4. CUSTOMERS TABLE (PAGED /api/customers)                     -->
      <!-- ============================================================= -->
      <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-sm overflow-hidden">
        <p-table
          [value]="customers()"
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
          <ng-template pTemplate="header">
            <tr>
              <th class="w-32 text-xs font-semibold text-muted-color uppercase">Customer ID</th>
              <th class="text-xs font-semibold text-muted-color uppercase">Customer Name</th>
              <th class="text-xs font-semibold text-muted-color uppercase">Phone Number</th>
              <th class="text-xs font-semibold text-muted-color uppercase">Email Address</th>
              <th class="text-xs font-semibold text-muted-color uppercase">Address / Location</th>
              <th class="w-36 text-right text-xs font-semibold text-muted-color uppercase">Actions</th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-customer>
            <tr class="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
              <!-- Customer ID -->
              <td>
                <span
                  class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-surface-100 dark:bg-surface-800 text-surface-800 dark:text-surface-200 border border-surface-200 dark:border-surface-700"
                  [pTooltip]="customer.id"
                >
                  #{{ customer.id ? (customer.id.substring(0, 8) | uppercase) : 'N/A' }}
                </span>
              </td>

              <!-- Name with Avatar -->
              <td>
                <div class="flex items-center gap-2.5">
                  <div class="w-7 h-7 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center text-xs font-bold shrink-0">
                    {{ customer.name ? (customer.name.charAt(0) | uppercase) : 'C' }}
                  </div>
                  <div class="font-semibold text-sm text-surface-900 dark:text-surface-0">
                    {{ customer.name }}
                  </div>
                </div>
              </td>

              <!-- Phone -->
              <td>
                <div class="text-xs font-mono text-surface-800 dark:text-surface-200 flex items-center gap-1.5">
                  <i class="pi pi-phone text-[10px] text-muted-color"></i>
                  <span>{{ customer.phoneNumber || '—' }}</span>
                </div>
              </td>

              <!-- Email -->
              <td>
                <div class="text-xs text-surface-700 dark:text-surface-300 flex items-center gap-1.5">
                  <i class="pi pi-envelope text-[10px] text-muted-color"></i>
                  <span>{{ customer.email || '—' }}</span>
                </div>
              </td>

              <!-- Address -->
              <td>
                <div class="text-xs text-surface-700 dark:text-surface-300 flex items-center gap-1.5 max-w-[280px] truncate">
                  <i class="pi pi-map-marker text-[10px] text-muted-color"></i>
                  <span class="truncate">{{ customer.address || '—' }}</span>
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
                    pTooltip="View Customer"
                    (click)="openViewDialog(customer)"
                  ></p-button>

                  <!-- Create Service for Customer -->
                  <p-button
                    icon="pi pi-wrench"
                    [rounded]="true"
                    [text]="true"
                    severity="primary"
                    size="small"
                    pTooltip="New Service Order"
                    [routerLink]="['/services/new']"
                    [queryParams]="{ customerId: customer.id }"
                  ></p-button>

                  <!-- Admin-only Deactivate Customer -->
                  <p-button
                    *ngIf="isAdmin && customer.isActive !== false"
                    icon="pi pi-ban"
                    [rounded]="true"
                    [text]="true"
                    severity="danger"
                    size="small"
                    pTooltip="Deactivate Customer"
                    (click)="openDeactivateDialog(customer)"
                  ></p-button>
                </div>
              </td>
            </tr>
          </ng-template>

          <!-- Empty State -->
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="6" class="text-center py-12">
                <div class="flex flex-col items-center justify-center gap-3">
                  <div class="w-14 h-14 rounded-2xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center text-surface-400">
                    <i class="pi pi-users text-2xl"></i>
                  </div>
                  <div>
                    <h3 class="text-base font-semibold text-surface-900 dark:text-surface-0">No customers found</h3>
                  </div>
                  <p-button
                    label="Add Customer"
                    icon="pi pi-user-plus"
                    size="small"
                    (click)="openAddCustomerDialog()"
                    styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold mt-1"
                  ></p-button>
                </div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

    </div>

    <!-- ============================================================= -->
    <!-- 5. REGISTER NEW CUSTOMER MODAL (POST /api/customers)          -->
    <!-- ============================================================= -->
    <p-dialog
      header="Register New Customer"
      [(visible)]="addCustomerDialogVisible"
      [modal]="true"
      [style]="{ width: '500px', maxWidth: '95vw' }"
      [draggable]="false"
      [resizable]="false"
    >
      <form [formGroup]="customerForm" (ngSubmit)="submitNewCustomer()" class="space-y-4 pt-2">
        <!-- Full Name -->
        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">
            Full Name <span class="text-red-500">*</span>
          </label>
          <input
            pInputText
            formControlName="name"
            placeholder="e.g. Alex Morgan"
            class="w-full text-sm"
            [ngClass]="{ 'ng-invalid ng-dirty': isFieldInvalid('name') }"
          />
          <small *ngIf="isFieldInvalid('name')" class="text-red-500 text-xs mt-0.5 block">Customer name is required.</small>
        </div>

        <!-- Phone Number -->
        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">
            Phone Number <span class="text-red-500">*</span>
          </label>
          <input
            pInputText
            formControlName="phoneNumber"
            placeholder="+1 (555) 234-5678"
            class="w-full text-sm"
            [ngClass]="{ 'ng-invalid ng-dirty': isFieldInvalid('phoneNumber') }"
          />
          <small *ngIf="isFieldInvalid('phoneNumber')" class="text-red-500 text-xs mt-0.5 block">Phone number is required.</small>
        </div>

        <!-- Email Address -->
        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">
            Email Address
          </label>
          <input
            pInputText
            type="email"
            formControlName="email"
            placeholder="alex.morgan@example.com (optional)"
            class="w-full text-sm"
            [ngClass]="{ 'ng-invalid ng-dirty': isFieldInvalid('email') }"
          />
          <small *ngIf="isFieldInvalid('email')" class="text-red-500 text-xs mt-0.5 block">Valid email address required.</small>
        </div>

        <!-- Address -->
        <div>
          <label class="block text-xs font-semibold text-muted-color uppercase mb-1">
            Address / City
          </label>
          <input
            pInputText
            formControlName="address"
            placeholder="742 Evergreen Terrace, Sector 4 (optional)"
            class="w-full text-sm"
          />
        </div>

        <!-- Dialog Actions -->
        <div class="flex items-center justify-end gap-2 pt-4 border-t border-surface-200 dark:border-surface-700">
          <p-button
            label="Cancel"
            [outlined]="true"
            severity="secondary"
            size="small"
            (click)="addCustomerDialogVisible = false"
            [disabled]="isSubmitting"
          ></p-button>
          <p-button
            type="submit"
            label="Save Customer"
            icon="pi pi-check"
            size="small"
            [loading]="isSubmitting"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold"
          ></p-button>
        </div>
      </form>
    </p-dialog>

    <!-- ============================================================= -->
    <!-- 6. VIEW CUSTOMER DETAILS MODAL                                -->
    <!-- ============================================================= -->
    <p-dialog
      header="Customer Profile Details"
      [(visible)]="viewCustomerDialogVisible"
      [modal]="true"
      [style]="{ width: '480px', maxWidth: '95vw' }"
      [draggable]="false"
      [resizable]="false"
    >
      <div *ngIf="selectedCustomerForView" class="space-y-4 pt-2 text-xs">
        <div class="flex items-center gap-3 p-3.5 rounded-xl bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
          <div class="w-12 h-12 rounded-full bg-orange-500/20 text-orange-600 dark:text-orange-400 font-bold text-lg flex items-center justify-center">
            {{ selectedCustomerForView.name.charAt(0) | uppercase }}
          </div>
          <div>
            <div class="text-base font-bold text-surface-900 dark:text-surface-0">{{ selectedCustomerForView.name }}</div>
            <div class="font-mono text-[11px] text-muted-color">ID: {{ selectedCustomerForView.id }}</div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3">
          <div class="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700">
            <span class="text-muted-color uppercase font-semibold block mb-1">Phone Number</span>
            <div class="font-mono font-medium text-surface-900 dark:text-surface-0 flex items-center gap-1.5 text-sm">
              <i class="pi pi-phone text-xs text-orange-500"></i>
              <span>{{ selectedCustomerForView.phoneNumber || 'No phone recorded' }}</span>
            </div>
          </div>

          <div class="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700">
            <span class="text-muted-color uppercase font-semibold block mb-1">Email Address</span>
            <div class="font-medium text-surface-900 dark:text-surface-0 flex items-center gap-1.5 text-sm">
              <i class="pi pi-envelope text-xs text-orange-500"></i>
              <span>{{ selectedCustomerForView.email || 'No email recorded' }}</span>
            </div>
          </div>

          <div class="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700">
            <span class="text-muted-color uppercase font-semibold block mb-1">Address</span>
            <div class="text-surface-800 dark:text-surface-200 flex items-center gap-1.5">
              <i class="pi pi-map-marker text-xs text-orange-500"></i>
              <span>{{ selectedCustomerForView.address || 'No address provided' }}</span>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-4 border-t border-surface-200 dark:border-surface-700">
          <p-button
            label="Close"
            severity="secondary"
            [outlined]="true"
            size="small"
            (click)="viewCustomerDialogVisible = false"
          ></p-button>
          <p-button
            label="New Service"
            icon="pi pi-wrench"
            size="small"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold"
            [routerLink]="['/services/new']"
            [queryParams]="{ customerId: selectedCustomerForView.id }"
            (click)="viewCustomerDialogVisible = false"
          ></p-button>
        </div>
      </div>
    </p-dialog>

    <!-- ============================================================= -->
    <!-- 7. DEACTIVATE CUSTOMER CONFIRMATION (DELETE /api/customers)   -->
    <!-- ============================================================= -->
    <p-dialog
      header="Deactivate Customer"
      [(visible)]="deactivateDialogVisible"
      [modal]="true"
      [style]="{ width: '26rem' }"
      [draggable]="false"
      [resizable]="false"
    >
      <div *ngIf="customerToDeactivate" class="flex flex-col gap-4 pt-2">
        <p class="text-sm text-surface-700 dark:text-surface-200 m-0">
          Are you sure you want to deactivate <strong>{{ customerToDeactivate.name }}</strong>? Historical records are preserved; customers with open tickets cannot be deactivated.
        </p>
        <div class="flex justify-end gap-2 pt-2">
          <p-button
            label="Cancel"
            severity="secondary"
            [outlined]="true"
            size="small"
            [disabled]="isDeactivating"
            (click)="deactivateDialogVisible = false"
          ></p-button>
          <p-button
            label="Deactivate"
            icon="pi pi-ban"
            severity="danger"
            size="small"
            [loading]="isDeactivating"
            (click)="confirmDeactivateCustomer()"
          ></p-button>
        </div>
      </div>
    </p-dialog>
  `
})
export class CustomersListComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  protected customerService = inject(CustomerService);
  protected authService = inject(AuthService);
  private notificationService = inject(AppNotificationService);
  private router = inject(Router);
  private destroy$ = new Subject<void>();
  private searchInput$ = new Subject<string>();
  private listSub: Subscription | null = null;

  readonly activeFilterOptions: { label: string; value: boolean | null }[] = [
    { label: 'All', value: null },
    { label: 'Active', value: true },
    { label: 'Inactive', value: false },
  ];

  customers = signal<CustomerResponse[]>([]);
  totalCount = signal<number>(0);
  page = signal<number>(1);
  pageSize = signal<number>(20);
  first = computed(() => (this.page() - 1) * this.pageSize());
  searchTerm = signal<string>('');
  isActiveFilter = signal<boolean | null>(null);
  isLoading = signal<boolean>(false);
  loadError = signal<boolean>(false);
  loadErrorMessage = signal<string>('');

  isSubmitting = false;

  addCustomerDialogVisible = false;
  viewCustomerDialogVisible = false;
  selectedCustomerForView: CustomerResponse | null = null;
  deactivateDialogVisible = false;
  customerToDeactivate: CustomerResponse | null = null;
  isDeactivating = false;

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  customerForm!: FormGroup;

  ngOnInit(): void {
    this.initForm();
    this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((term) => {
        this.searchTerm.set(term);
        this.page.set(1);
        this.loadCustomers();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.listSub?.unsubscribe();
  }

  onLazyLoad(event: TableLazyLoadEvent): void {
    const rows = event.rows && event.rows > 0 ? Math.min(event.rows, 100) : 20;
    const nextPage = Math.floor((event.first ?? 0) / rows) + 1;
    const sizeChanged = rows !== this.pageSize();
    this.pageSize.set(rows);
    this.page.set(sizeChanged ? 1 : nextPage);
    this.loadCustomers();
  }

  onSearchChange(term: string): void {
    this.searchInput$.next(term ?? '');
  }

  selectActiveFilter(val: boolean | null): void {
    this.isActiveFilter.set(val);
    this.page.set(1);
    this.loadCustomers();
  }

  private initForm(): void {
    this.customerForm = this.fb.group({
      name: ['', Validators.required],
      phoneNumber: ['', Validators.required],
      email: ['', Validators.email],
      address: ['']
    });
  }

  loadCustomers(): void {
    this.isLoading.set(true);
    this.loadError.set(false);
    this.loadErrorMessage.set('');
    this.listSub?.unsubscribe();

    const currentPage = this.page();
    this.listSub = this.customerService
      .getCustomers({
        page: currentPage,
        pageSize: this.pageSize(),
        search: this.searchTerm().trim() || undefined,
        isActive: this.isActiveFilter(),
      })
      .subscribe({
        next: (res) => {
          this.customers.set(res?.items || []);
          this.totalCount.set(res?.totalCount ?? 0);
          this.isLoading.set(false);
          if ((res?.items?.length ?? 0) === 0 && currentPage > 1 && (res?.totalCount ?? 0) > 0) {
            this.page.set(Math.max(1, Math.ceil(res.totalCount / this.pageSize())));
            this.loadCustomers();
          }
        },
        error: (err) => {
          this.isLoading.set(false);
          this.loadError.set(true);
          this.loadErrorMessage.set(err?.message || 'Failed to load customers');
          this.notificationService.handleApiError('load customers', err, 'Unable to load customers. Please check your connection.');
        }
      });
  }

  openAddCustomerDialog(): void {
    this.customerForm.reset();
    this.addCustomerDialogVisible = true;
  }

  openViewDialog(cust: CustomerResponse): void {
    this.selectedCustomerForView = cust;
    this.viewCustomerDialogVisible = true;
  }

  openDeactivateDialog(cust: CustomerResponse): void {
    this.customerToDeactivate = cust;
    this.deactivateDialogVisible = true;
  }

  confirmDeactivateCustomer(): void {
    if (!this.customerToDeactivate) return;
    this.isDeactivating = true;
    const target = this.customerToDeactivate;
    this.customerService.deleteCustomer(target.id).subscribe({
      next: () => {
        this.isDeactivating = false;
        this.deactivateDialogVisible = false;
        this.customerToDeactivate = null;
        this.notificationService.showApiSuccess('deactivate', 'Customer', `Customer ${target.name} deactivated.`);
        this.loadCustomers();
      },
      error: (err) => {
        this.isDeactivating = false;
        this.notificationService.handleApiError('deactivate customer', err);
      }
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const f = this.customerForm.get(fieldName);
    return !!(f && f.invalid && (f.dirty || f.touched || this.isSubmitting));
  }

  submitNewCustomer(): void {
    if (this.customerForm.invalid) {
      this.customerForm.markAllAsTouched();
      this.notificationService.showWarning(
        'Incomplete Form',
        'Name and Phone Number are required.'
      );
      return;
    }

    this.isSubmitting = true;
    const val = this.customerForm.value;

    const payload: CreateCustomerRequest = {
      name: val.name.trim(),
      phoneNumber: val.phoneNumber.trim(),
      email: val.email?.trim() ? val.email.trim() : null,
      address: val.address?.trim() ? val.address.trim() : null
    };

    this.customerService.createCustomer(payload).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        this.addCustomerDialogVisible = false;
        this.notificationService.showApiSuccess(
          'create',
          'Customer',
          `Customer ${res.name} registered successfully.`
        );
        // Immediately refresh live table from /api/misc/customers
        this.loadCustomers();
      },
      error: (err) => {
        this.isSubmitting = false;
        this.notificationService.handleApiError('create customer', err);
      }
    });
  }
}
