import { Component, OnInit, computed, inject, signal , effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { PaginatorModule } from 'primeng/paginator';
import { AppNotificationService } from '../../common/services/notification.service';
import { SupplierDto } from '../../models/api.models';
import { SupplierService } from '../../services/supplier.service';

@Component({
  selector: 'app-suppliers-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    SelectModule,
    TagModule,
    DialogModule,
    PaginatorModule,
  ],
  template: `
    <div class="flex flex-col gap-5">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">Suppliers</h1>
          <p class="text-sm text-muted-color mt-1">Manage parts suppliers (name, phone, and address).</p>
        </div>
        <p-button
          label="Add Supplier"
          icon="pi pi-plus"
          (click)="openCreateDialog()"
        />
      </div>

      <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <input
          type="text"
          pInputText
          [(ngModel)]="searchTerm"
          (ngModelChange)="onFilterChange()"
          placeholder="Search supplier name or phone..."
          aria-label="Search suppliers"
          class="flex-1"
        />
        <p-select
          [options]="statusOptions"
          [(ngModel)]="selectedStatus"
          (ngModelChange)="onFilterChange()"
          optionLabel="label"
          optionValue="value"
          appendTo="body"
          ariaLabel="Filter by status"
          styleClass="w-full sm:w-44"
        />
      </div>

      @if (errorMessage()) {
        <div class="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          {{ errorMessage() }}
        </div>
      }

      <div class="card p-0 shadow-sm border border-surface-200 dark:border-surface-700 overflow-hidden">
        <p-table
          [value]="suppliers()"
          [loading]="loading()"
          [rowHover]="true"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th>Supplier Name</th>
              <th>Phone</th>
              <th>Address</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </ng-template>
          <ng-template #body let-sup>
            <tr>
              <td class="font-semibold">{{ sup.name }}</td>
              <td class="font-mono text-xs">{{ sup.phone }}</td>
              <td class="text-sm text-muted-color">{{ sup.address || '—' }}</td>
              <td>
                <p-tag
                  [value]="sup.isActive ? 'Active' : 'Inactive'"
                  [severity]="sup.isActive ? 'success' : 'secondary'"
                  [rounded]="true"
                />
              </td>
              <td class="text-right">
                <div class="flex justify-end gap-2">
                  <p-button
                    icon="pi pi-pencil"
                    [text]="true"
                    [rounded]="true"
                    size="small"
                    ariaLabel="Edit supplier"
                    (click)="openEditDialog(sup)"
                  />
                  @if (sup.isActive) {
                    <p-button
                      icon="pi pi-ban"
                      [text]="true"
                      [rounded]="true"
                      severity="danger"
                      size="small"
                      ariaLabel="Deactivate supplier"
                      (click)="deactivate(sup)"
                    />
                  }
                </div>
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr>
              <td colspan="5" class="text-center p-8 text-muted-color">No suppliers found.</td>
            </tr>
          </ng-template>
        </p-table>

        <p-paginator
          [rows]="pageSize()"
          [totalRecords]="totalCount()"
          [first]="(page() - 1) * pageSize()"
          [rowsPerPageOptions]="[10, 20, 50]"
          (onPageChange)="onPageChange($event)"
        />
      </div>

      <p-dialog
        [header]="editingSupplier() ? 'Edit Supplier' : 'Add Supplier'"
        [(visible)]="dialogVisible"
        [modal]="true"
        [style]="{ width: 'min(95vw, 32rem)', maxHeight: '90dvh' }"
        contentStyleClass="overflow-y-auto"
      >
        <div class="flex flex-col gap-4 pt-2">
          <div class="flex flex-col gap-1.5">
            <label for="supplier-name" class="text-sm font-medium">Supplier Name *</label>
            <input id="supplier-name" type="text" pInputText [(ngModel)]="formName" placeholder="e.g. Metro Cycle Spares" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="supplier-phone" class="text-sm font-medium">Phone *</label>
            <input id="supplier-phone" type="text" pInputText [(ngModel)]="formPhone" placeholder="e.g. +91 98765 43210" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="supplier-address" class="text-sm font-medium">Address</label>
            <textarea id="supplier-address" pTextarea [(ngModel)]="formAddress" rows="3" placeholder="Optional address"></textarea>
          </div>
        </div>
        <ng-template #footer>
          <div class="flex justify-end gap-2">
            <p-button label="Cancel" severity="secondary" [text]="true" (click)="dialogVisible = false" />
            <p-button
              [label]="saving() ? 'Saving...' : 'Save'"
              [disabled]="saving() || !canSave()"
              (click)="save()"
            />
          </div>
        </ng-template>
      </p-dialog>
    </div>
  `,
})
export class SuppliersListComponent implements OnInit {
  private supplierService = inject(SupplierService);
  private notify = inject(AppNotificationService);

  suppliers = signal<SupplierDto[]>([]);
  totalCount = signal(0);
  page = signal(1);
  pageSize = signal(20);
  loading = signal(false);
  saving = signal(false);
  errorMessage = signal<string | null>(null);

  searchTerm = '';
  selectedStatus: boolean | null = null;
  statusOptions = [
    { label: 'All Statuses', value: null },
    { label: 'Active', value: true },
    { label: 'Inactive', value: false },
  ];

  dialogVisible = false;
  editingSupplier = signal<SupplierDto | null>(null);
  formName = signal('');
  formPhone = signal('');
  formAddress = signal('');

  canSave = computed(() => this.formName().trim().length > 0 && this.formPhone().trim().length >= 7);

  ngOnInit(): void {
    this.loadSuppliers();
  }


  c = effect(()=>{
    if(this.formName()){
      console.log(this.formName() , this.formName().trim().length > 0 , this.formName().trim().length);
      console.log(this.formPhone() , this.formPhone().trim().length , this.formPhone().trim().length >= 7);
      console.log(this.formAddress());
    }
  })
  loadSuppliers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.supplierService
      .getSuppliersPaged({
        page: this.page(),
        pageSize: this.pageSize(),
        search: this.searchTerm,
        isActive: this.selectedStatus,
      })
      .subscribe({
        next: (res) => {
          this.suppliers.set(res.items);
          this.totalCount.set(res.totalCount);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Failed to load suppliers.');
          this.loading.set(false);
        },
      });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadSuppliers();
  }

  onPageChange(event: { page?: number; rows?: number }): void {
    this.page.set((event.page ?? 0) + 1);
    this.pageSize.set(event.rows ?? 20);
    this.loadSuppliers();
  }

  openCreateDialog(): void {
    this.editingSupplier.set(null);
    this.formName.set('');
    this.formPhone.set('');
    this.formAddress.set('');
    this.dialogVisible = true;
  }

  openEditDialog(sup: SupplierDto): void {
    this.editingSupplier.set(sup);
    this.formName.set(sup.name);
    this.formPhone.set(sup.phone);
    this.formAddress.set(sup.address ?? '');
    this.dialogVisible = true;
  }

  save(): void {
    if (this.saving()) return;
    const name = this.formName().trim();
    const phone = this.formPhone().trim();
    const address = this.formAddress().trim() || null;
    if (!name || phone.length < 7) return;

    this.saving.set(true);
    const current = this.editingSupplier();
    const req$ = current
      ? this.supplierService.updateSupplier(current.id, { name, phone, address, isActive: current.isActive })
      : this.supplierService.createSupplier({ name, phone, address });

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogVisible = false;
        this.notify.showSuccess('Success', current ? 'Supplier updated.' : 'Supplier created.');
        this.loadSuppliers();
      },
      error: (err) => {
        this.saving.set(false);
        this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to save supplier.');
      },
    });
  }

  deactivate(sup: SupplierDto): void {
    this.supplierService.deactivateSupplier(sup.id).subscribe({
      next: () => {
        this.notify.showSuccess('Success', `Supplier "${sup.name}" deactivated.`);
        this.loadSuppliers();
      },
      error: (err) => {
        this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to deactivate supplier.');
      },
    });
  }
}
