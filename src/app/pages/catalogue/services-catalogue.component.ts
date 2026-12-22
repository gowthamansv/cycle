import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { ConfirmationService, MessageService, SortEvent } from 'primeng/api';
import { TableModule, TablePageEvent } from 'primeng/table';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { MessageModule } from 'primeng/message';
import { ServicesCatalogueService } from '../../services/services-catalogue.service';
import { AdminServiceDto, ServiceQueryParams } from '../../models/api.models';

@Component({
  selector: 'app-services-catalogue',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    PaginatorModule,
    SelectModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    DialogModule,
    TagModule,
    ConfirmDialogModule,
    ToggleSwitchModule,
    MessageModule,
    CurrencyPipe,
    DatePipe,
  ],
  providers: [ConfirmationService],
  template: `
    <div class="p-3 sm:p-6 max-w-7xl mx-auto">
      <p-confirmDialog [style]="{ width: 'min(94vw, 28rem)' }"></p-confirmDialog>

      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-5">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">Service Catalogue</h1>
          <p class="text-xs sm:text-sm text-muted-color mt-1 mb-0">Manage workshop labour services and reference costs (Admin only)</p>
        </div>
        <button
          pButton
          type="button"
          label="Add Service"
          icon="pi pi-plus"
          (click)="openCreateDialog()"
          class="w-full sm:w-auto min-h-[44px]"
        ></button>
      </div>

      <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 p-3 sm:p-4 mb-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="relative flex-1 max-w-md">
            <input
              pInputText
              type="text"
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchChange($event)"
              placeholder="Search service name..."
              aria-label="Search services by name"
              class="w-full min-h-[44px]"
            />
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              pButton
              type="button"
              label="All"
              size="small"
              class="min-h-[40px]"
              [severity]="statusFilter() === null ? 'primary' : 'secondary'"
              [outlined]="statusFilter() !== null"
              (click)="setStatusFilter(null)"
            ></button>
            <button
              pButton
              type="button"
              label="Active"
              size="small"
              class="min-h-[40px]"
              [severity]="statusFilter() === true ? 'primary' : 'secondary'"
              [outlined]="statusFilter() !== true"
              (click)="setStatusFilter(true)"
            ></button>
            <button
              pButton
              type="button"
              label="Inactive"
              size="small"
              class="min-h-[40px]"
              [severity]="statusFilter() === false ? 'primary' : 'secondary'"
              [outlined]="statusFilter() !== false"
              (click)="setStatusFilter(false)"
            ></button>
          </div>
        </div>

        @if (isMobile()) {
          <div class="mt-3 pt-3 border-t border-surface-200 dark:border-surface-700 flex items-center gap-2">
            <label for="mobile-services-sort" class="text-xs font-semibold text-muted-color whitespace-nowrap">Sort by</label>
            <p-select
              inputId="mobile-services-sort"
              [options]="mobileSortOptions"
              [ngModel]="mobileSortKey()"
              (ngModelChange)="onMobileSortChange($event)"
              optionLabel="label"
              optionValue="value"
              styleClass="w-full"
              appendTo="body"
            ></p-select>
          </div>
        }
      </div>

      @if (errorMessage()) {
        <div class="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/30 p-4 text-red-700 dark:text-red-300">
          <span class="text-sm break-words">{{ errorMessage() }}</span>
          <button pButton type="button" label="Retry" icon="pi pi-refresh" size="small" severity="danger" [outlined]="true" (click)="loadServices()" class="min-h-[40px]"></button>
        </div>
      }

      @if (!isMobile()) {
        <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 overflow-hidden">
          <p-table
            [value]="services()"
            [lazy]="true"
            [customSort]="true"
            [paginator]="true"
            [rows]="pageSize()"
            [totalRecords]="totalRecords()"
            [first]="(page() - 1) * pageSize()"
            [loading]="loading()"
            [rowsPerPageOptions]="[10, 20, 50]"
            (onPage)="onTablePage($event)"
            (sortFunction)="onTableSort($event)"
            dataKey="id"
            styleClass="p-datatable-sm"
          >
            <ng-template #header>
              <tr>
                <th pSortableColumn="name">Name <p-sortIcon field="name"></p-sortIcon></th>
                <th pSortableColumn="cost">Cost <p-sortIcon field="cost"></p-sortIcon></th>
                <th pSortableColumn="isActive">Status <p-sortIcon field="isActive"></p-sortIcon></th>
                <th class="text-right">Actions</th>
              </tr>
            </ng-template>
            <ng-template #body let-service>
              <tr>
                <td class="font-medium break-words">{{ service.name }}</td>
                <td>{{ service.cost | currency:'INR':'symbol':'1.2-2' }}</td>
                <td>
                  <p-tag
                    [value]="service.isActive ? 'Active' : 'Inactive'"
                    [severity]="service.isActive ? 'success' : 'secondary'"
                  ></p-tag>
                </td>
                <td class="text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-1">
                    <button pButton type="button" icon="pi pi-eye" [text]="true" size="small" aria-label="View service details" (click)="openDetailDialog(service)"></button>
                    <button pButton type="button" icon="pi pi-pencil" [text]="true" size="small" aria-label="Edit service" (click)="openEditDialog(service)"></button>
                    @if (service.isActive) {
                      <button pButton type="button" icon="pi pi-ban" [text]="true" severity="danger" size="small" aria-label="Deactivate service" (click)="confirmDeactivate(service)"></button>
                    } @else {
                      <button pButton type="button" icon="pi pi-check-circle" [text]="true" severity="success" size="small" aria-label="Reactivate service" (click)="reactivateService(service)"></button>
                    }
                  </div>
                </td>
              </tr>
            </ng-template>
            <ng-template #emptymessage>
              <tr>
                <td colspan="4" class="text-center py-8 text-muted-color">No services match the current filters.</td>
              </tr>
            </ng-template>
          </p-table>
        </div>
      } @else {
        <div class="flex flex-col gap-3" data-testid="services-mobile-cards">
          @if (loading()) {
            <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 p-6 text-center text-sm text-muted-color">
              Loading service catalogue...
            </div>
          } @else if (services().length === 0) {
            <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 p-6 text-center text-sm text-muted-color">
              No services match the current filters.
            </div>
          } @else {
            @for (service of services(); track service.id) {
              <article class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 p-4 flex flex-col gap-3 shadow-xs">
                <div class="flex items-start justify-between gap-2">
                  <h2 class="text-base font-bold text-surface-900 dark:text-surface-0 m-0 break-words min-w-0 leading-snug">
                    {{ service.name }}
                  </h2>
                  <p-tag
                    [value]="service.isActive ? 'Active' : 'Inactive'"
                    [severity]="service.isActive ? 'success' : 'secondary'"
                    class="shrink-0"
                  ></p-tag>
                </div>

                <div class="text-sm pt-1 border-t border-surface-100 dark:border-surface-800 min-w-0">
                  <div class="text-[11px] uppercase tracking-wide text-muted-color">Cost</div>
                  <div class="font-semibold text-primary break-all">
                    {{ service.cost | currency:'INR':'symbol':'1.2-2' }}
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-surface-100 dark:border-surface-800">
                  <button pButton type="button" icon="pi pi-eye" label="View" size="small" severity="secondary" [outlined]="true" class="min-h-[44px]" [attr.aria-label]="'View ' + service.name" (click)="openDetailDialog(service)"></button>
                  <button pButton type="button" icon="pi pi-pencil" label="Edit" size="small" [outlined]="true" class="min-h-[44px]" [attr.aria-label]="'Edit ' + service.name" (click)="openEditDialog(service)"></button>
                  @if (service.isActive) {
                    <button pButton type="button" icon="pi pi-ban" label="Deactivate" size="small" severity="danger" [outlined]="true" class="min-h-[44px]" [attr.aria-label]="'Deactivate ' + service.name" (click)="confirmDeactivate(service)"></button>
                  } @else {
                    <button pButton type="button" icon="pi pi-check-circle" label="Reactivate" size="small" severity="success" [outlined]="true" class="min-h-[44px]" [attr.aria-label]="'Reactivate ' + service.name" (click)="reactivateService(service)"></button>
                  }
                </div>
              </article>
            }
          }

          @if (totalRecords() > 0) {
            <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 overflow-hidden">
              <p-paginator
                [rows]="pageSize()"
                [totalRecords]="totalRecords()"
                [first]="(page() - 1) * pageSize()"
                [rowsPerPageOptions]="[10, 20, 50]"
                (onPageChange)="onMobilePage($event)"
              ></p-paginator>
            </div>
          }
        </div>
      }

      <p-dialog
        [visible]="formDialogVisible()"
        (visibleChange)="formDialogVisible.set($event)"
        [modal]="true"
        [draggable]="false"
        [style]="{ width: 'min(94vw, 32rem)', 'max-height': '90dvh' }"
        [contentStyle]="{ 'max-height': '72dvh', 'overflow-y': 'auto' }"
        [header]="editingService() ? 'Edit Service' : 'Add Service'"
      >
        <form [formGroup]="serviceForm" (ngSubmit)="submitForm()" class="flex flex-col gap-4 pt-2">
          @if (formError()) {
            <p-message severity="error" [text]="formError()!"></p-message>
          }
          <div>
            <label for="service-name" class="block text-sm font-medium mb-1">Name <span class="text-red-500">*</span></label>
            <input id="service-name" pInputText formControlName="name" class="w-full min-h-[44px]" maxlength="150" placeholder="e.g. Gear Tuning" />
            @if (serviceForm.get('name')?.touched && serviceForm.get('name')?.invalid) {
              <small class="text-red-500 block mt-1">Name is required (1–150 characters).</small>
            }
          </div>

          <div>
            <label for="service-cost" class="block text-sm font-medium mb-1">Cost (INR) <span class="text-red-500">*</span></label>
            <p-inputnumber
              inputId="service-cost"
              formControlName="cost"
              mode="decimal"
              [min]="0"
              [max]="9999999999.99"
              [minFractionDigits]="2"
              [maxFractionDigits]="2"
              styleClass="w-full"
              inputStyleClass="w-full min-h-[44px]"
            ></p-inputnumber>
            @if (serviceForm.get('cost')?.touched && serviceForm.get('cost')?.invalid) {
              <small class="text-red-500 block mt-1">Valid non-negative cost is required.</small>
            }
          </div>

          @if (editingService()) {
            <div class="flex items-center justify-between pt-1">
              <label for="service-active" class="text-sm font-medium">Active</label>
              <p-toggleswitch inputId="service-active" formControlName="isActive"></p-toggleswitch>
            </div>
          }

          <div class="flex flex-wrap justify-end gap-2 pt-3 border-t border-surface-200 dark:border-surface-700">
            <button pButton type="button" label="Cancel" severity="secondary" [outlined]="true" class="min-h-[44px]" (click)="formDialogVisible.set(false)" [disabled]="saving()"></button>
            <button pButton type="submit" [label]="editingService() ? 'Save Changes' : 'Create Service'" class="min-h-[44px]" [loading]="saving()" [disabled]="saving()"></button>
          </div>
        </form>
      </p-dialog>

      <p-dialog
        [visible]="detailDialogVisible()"
        (visibleChange)="detailDialogVisible.set($event)"
        [modal]="true"
        [draggable]="false"
        [style]="{ width: 'min(94vw, 30rem)', 'max-height': '90dvh' }"
        [contentStyle]="{ 'max-height': '72dvh', 'overflow-y': 'auto' }"
        header="Service Details"
      >
        @if (selectedService()) {
          <div class="flex flex-col gap-3 text-sm pt-2">
            <div class="flex justify-between gap-3"><span class="text-muted-color">Name</span><span class="font-semibold text-right break-words">{{ selectedService()!.name }}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">Cost</span><span class="text-right break-all">{{ selectedService()!.cost | currency:'INR':'symbol':'1.2-2' }}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">Status</span><span>{{ selectedService()!.isActive ? 'Active' : 'Inactive' }}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">Created</span><span class="text-right">{{ selectedService()!.createdAt | date:'medium' }}</span></div>
            @if (selectedService()!.updatedAt) {
              <div class="flex justify-between gap-3"><span class="text-muted-color">Updated</span><span class="text-right">{{ selectedService()!.updatedAt | date:'medium' }}</span></div>
            }
          </div>
        }
      </p-dialog>
    </div>
  `,
})
export class ServicesCatalogueComponent implements OnInit, OnDestroy {
  private servicesCatalogueService = inject(ServicesCatalogueService);
  private fb = inject(FormBuilder);
  private confirmationService = inject(ConfirmationService);
  private messageService = inject(MessageService);
  private destroy$ = new Subject<void>();
  private search$ = new Subject<string>();
  private mediaQueryList?: MediaQueryList;
  private mediaListener?: (e: MediaQueryListEvent) => void;

  isMobile = signal<boolean>(typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 767.98px)').matches : false);

  services = signal<AdminServiceDto[]>([]);
  totalRecords = signal<number>(0);
  page = signal<number>(1);
  pageSize = signal<number>(20);
  searchTerm = signal<string>('');
  statusFilter = signal<boolean | null>(null);
  sortBy = signal<ServiceQueryParams['sortBy']>('name');
  sortDirection = signal<'asc' | 'desc'>('asc');

  mobileSortOptions = [
    { label: 'Name (A–Z)', value: 'name:asc' },
    { label: 'Name (Z–A)', value: 'name:desc' },
    { label: 'Cost (Low–High)', value: 'cost:asc' },
    { label: 'Cost (High–Low)', value: 'cost:desc' },
    { label: 'Status (Active first)', value: 'isActive:desc' },
    { label: 'Status (Inactive first)', value: 'isActive:asc' },
  ];

  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  formError = signal<string | null>(null);

  formDialogVisible = signal<boolean>(false);
  detailDialogVisible = signal<boolean>(false);
  editingService = signal<AdminServiceDto | null>(null);
  selectedService = signal<AdminServiceDto | null>(null);

  serviceForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    cost: [null, [Validators.required, Validators.min(0), Validators.max(9999999999.99)]],
    isActive: [true],
  });

  mobileSortKey(): string {
    return `${this.sortBy()}:${this.sortDirection()}`;
  }

  onMobileSortChange(key: string): void {
    const [field, dir] = (key || 'name:asc').split(':');
    this.sortBy.set((field as ServiceQueryParams['sortBy']) || 'name');
    this.sortDirection.set(dir === 'desc' ? 'desc' : 'asc');
    this.page.set(1);
    this.loadServices();
  }

  ngOnInit(): void {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.mediaQueryList = window.matchMedia('(max-width: 767.98px)');
      this.isMobile.set(this.mediaQueryList.matches);
      this.mediaListener = (e: MediaQueryListEvent) => this.isMobile.set(e.matches);
      this.mediaQueryList.addEventListener('change', this.mediaListener);
    }

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((term) => {
        this.searchTerm.set(term);
        this.page.set(1);
        this.loadServices();
      });

    this.loadServices();
  }

  ngOnDestroy(): void {
    if (this.mediaQueryList && this.mediaListener) {
      this.mediaQueryList.removeEventListener('change', this.mediaListener);
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSearchChange(value: string): void {
    this.search$.next(value ?? '');
  }

  setStatusFilter(isActive: boolean | null): void {
    this.statusFilter.set(isActive);
    this.page.set(1);
    this.loadServices();
  }

  onTablePage(event: TablePageEvent): void {
    const rows = event.rows || 20;
    const first = event.first || 0;
    this.pageSize.set(rows);
    this.page.set(Math.floor(first / rows) + 1);
    this.loadServices();
  }

  onTableSort(event: SortEvent): void {
    if (!event.field) return;
    const nextField = event.field as ServiceQueryParams['sortBy'];
    const nextDir: 'asc' | 'desc' = event.order === -1 ? 'desc' : 'asc';
    if (nextField === this.sortBy() && nextDir === this.sortDirection()) return;
    this.sortBy.set(nextField);
    this.sortDirection.set(nextDir);
    this.page.set(1);
    this.loadServices();
  }

  onMobilePage(event: PaginatorState): void {
    const rows = event.rows ?? this.pageSize();
    const first = event.first ?? 0;
    this.pageSize.set(rows);
    this.page.set(Math.floor(first / rows) + 1);
    this.loadServices();
  }

  loadServices(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.servicesCatalogueService
      .getServicesPaged({
        page: this.page(),
        pageSize: this.pageSize(),
        search: this.searchTerm(),
        isActive: this.statusFilter(),
        sortBy: this.sortBy(),
        sortDirection: this.sortDirection(),
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const items = res.items || [];
          const total = res.totalCount ?? 0;
          if (items.length === 0 && total > 0 && this.page() > 1) {
            this.page.set(Math.max(1, Math.ceil(total / this.pageSize())));
            this.loadServices();
            return;
          }
          this.services.set(items);
          this.totalRecords.set(total);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err?.error?.message || 'Failed to load service catalogue.');
        },
      });
  }

  openCreateDialog(): void {
    this.editingService.set(null);
    this.formError.set(null);
    this.serviceForm.reset({ name: '', cost: null, isActive: true });
    this.formDialogVisible.set(true);
  }

  openEditDialog(service: AdminServiceDto): void {
    this.editingService.set(service);
    this.formError.set(null);
    this.serviceForm.reset({
      name: service.name,
      cost: service.cost,
      isActive: service.isActive,
    });
    this.formDialogVisible.set(true);
  }

  openDetailDialog(service: AdminServiceDto): void {
    this.selectedService.set(service);
    this.detailDialogVisible.set(true);
    this.servicesCatalogueService
      .getServiceById(service.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (detail) => this.selectedService.set(detail),
      });
  }

  submitForm(): void {
    if (this.saving()) return;
    this.serviceForm.markAllAsTouched();
    const rawName = (this.serviceForm.value.name || '').trim();
    if (!rawName || this.serviceForm.invalid) {
      this.formError.set('Please enter a valid name and cost.');
      return;
    }

    this.saving.set(true);
    this.formError.set(null);
    const editing = this.editingService();

    const obs$ = editing
      ? this.servicesCatalogueService.updateService(editing.id, {
          name: rawName,
          cost: Number(this.serviceForm.value.cost),
          isActive: Boolean(this.serviceForm.value.isActive),
        })
      : this.servicesCatalogueService.createService({
          name: rawName,
          cost: Number(this.serviceForm.value.cost),
        });

    obs$.pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.saving.set(false);
        this.formDialogVisible.set(false);
        this.messageService.add({
          severity: 'success',
          summary: editing ? 'Service Updated' : 'Service Created',
          detail: `${rawName} saved successfully.`,
        });
        this.loadServices();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err?.error?.message || 'Unable to save service.');
      },
    });
  }

  confirmDeactivate(service: AdminServiceDto): void {
    this.confirmationService.confirm({
      header: 'Deactivate Service',
      message: `Deactivate "${service.name}"? Historical ticket references and prices remain preserved.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Deactivate',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger min-h-[44px]',
      rejectButtonStyleClass: 'min-h-[44px]',
      accept: () => {
        this.servicesCatalogueService
          .deleteService(service.id)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              this.messageService.add({
                severity: 'success',
                summary: 'Service Deactivated',
                detail: `${service.name} is now inactive.`,
              });
              this.loadServices();
            },
            error: (err) => {
              this.errorMessage.set(err?.error?.message || 'Failed to deactivate service.');
            },
          });
      },
    });
  }

  reactivateService(service: AdminServiceDto): void {
    this.servicesCatalogueService
      .updateService(service.id, {
        name: service.name,
        cost: service.cost,
        isActive: true,
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.messageService.add({
            severity: 'success',
            summary: 'Service Reactivated',
            detail: `${service.name} is active again.`,
          });
          this.loadServices();
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Failed to reactivate service.');
        },
      });
  }
}
