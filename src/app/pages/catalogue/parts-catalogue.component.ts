import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, takeUntil ,merge } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { TableModule, TablePageEvent } from 'primeng/table';
import { SortEvent } from 'primeng/api';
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
import { PartsService } from '../../services/parts.service';
import { AuthService } from '../../common/services/auth.service';
import { AdminPartDto, PartQueryParams } from '../../models/api.models';

@Component({
  selector: 'app-parts-catalogue',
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
          <h1 class="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">Parts Inventory Catalogue</h1>
          <p class="text-xs sm:text-sm text-muted-color mt-1 mb-0">Manage spare parts reference purchase costs and selling prices (Admin only)</p>
        </div>
        @if (isAdmin()) {
          <button
            pButton
            type="button"
            label="Add Part"
            icon="pi pi-plus"
            (click)="openCreateDialog()"
            class="w-full sm:w-auto min-h-[44px]"
          ></button>
        }
      </div>

      <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 p-3 sm:p-4 mb-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="relative flex-1 max-w-md">
            <input
              pInputText
              type="text"
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchChange($event)"
              placeholder="Search part name..."
              aria-label="Search parts by name"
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
            <label for="mobile-parts-sort" class="text-xs font-semibold text-muted-color whitespace-nowrap">Sort by</label>
            <p-select
              inputId="mobile-parts-sort"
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
          <button pButton type="button" label="Retry" icon="pi pi-refresh" size="small" severity="danger" [outlined]="true" (click)="loadParts()" class="min-h-[40px]"></button>
        </div>
      }

      @if (!isMobile()) {
        <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 overflow-hidden">
          <p-table
            [value]="parts()"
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
                <th>SKU / HSN</th>
                <th pSortableColumn="purchaseCost">Purchase Cost <p-sortIcon field="purchaseCost"></p-sortIcon></th>
                <th pSortableColumn="sellingPrice">Selling Price <p-sortIcon field="sellingPrice"></p-sortIcon></th>
                <th pSortableColumn="isActive">Status <p-sortIcon field="isActive"></p-sortIcon></th>
                <th class="text-right">Actions</th>
              </tr>
            </ng-template>
            <ng-template #body let-part>
              <tr>
                <td class="font-medium break-words">
                  <div>{{ part.name }}</div>
                  @if (part.hasIncompleteIdentifiers) {
                    <p-tag value="Incomplete Codes" severity="warn" styleClass="mt-1"></p-tag>
                  }
                </td>
                <td class="text-xs whitespace-nowrap">
                  <div><span class="text-muted-color">SKU:</span> {{ part.sku || 'Missing' }}</div>
                  <div><span class="text-muted-color">HSN:</span> {{ part.hsnSacCode || 'Missing' }}</div>
                </td>
                <td>{{ part.purchaseCost | currency:'INR':'symbol':'1.2-2' }}</td>
                <td>{{ part.sellingPrice | currency:'INR':'symbol':'1.2-2' }}</td>
                <td>
                  <p-tag
                    [value]="part.isActive ? 'Active' : 'Inactive'"
                    [severity]="part.isActive ? 'success' : 'secondary'"
                  ></p-tag>
                </td>
                <td class="text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-1">
                    <button pButton type="button" icon="pi pi-eye" [text]="true" size="small" aria-label="View part details" (click)="openDetailDialog(part)"></button>
                    @if (isAdmin()) {
                      <button pButton type="button" icon="pi pi-pencil" [text]="true" size="small" aria-label="Edit part" (click)="openEditDialog(part)"></button>
                      @if (part.isActive) {
                        <button pButton type="button" icon="pi pi-ban" [text]="true" severity="danger" size="small" aria-label="Deactivate part" (click)="confirmDeactivate(part)"></button>
                      } @else {
                        <button pButton type="button" icon="pi pi-check-circle" [text]="true" severity="success" size="small" aria-label="Reactivate part" (click)="reactivatePart(part)"></button>
                      }
                    }
                  </div>
                </td>
              </tr>
            </ng-template>
            <ng-template #emptymessage>
              <tr>
                <td colspan="6" class="text-center py-8 text-muted-color">No parts match the current filters.</td>
              </tr>
            </ng-template>
          </p-table>
        </div>
      } @else {
        <div class="flex flex-col gap-3" data-testid="parts-mobile-cards">
          @if (loading()) {
            <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 p-6 text-center text-sm text-muted-color">
              Loading parts catalogue...
            </div>
          } @else if (parts().length === 0) {
            <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 p-6 text-center text-sm text-muted-color">
              No parts match the current filters.
            </div>
          } @else {
            @for (part of parts(); track part.id) {
              <article class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 p-4 flex flex-col gap-3 shadow-xs">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <h2 class="text-base font-bold text-surface-900 dark:text-surface-0 m-0 break-words leading-snug">
                      {{ part.name }}
                    </h2>
                    <div class="text-xs text-muted-color mt-0.5">
                      SKU: {{ part.sku || 'Missing' }} · HSN: {{ part.hsnSacCode || 'Missing' }}
                    </div>
                  </div>
                  <p-tag
                    [value]="part.isActive ? 'Active' : 'Inactive'"
                    [severity]="part.isActive ? 'success' : 'secondary'"
                    class="shrink-0"
                  ></p-tag>
                </div>

                <div class="grid grid-cols-2 gap-3 text-sm pt-1 border-t border-surface-100 dark:border-surface-800">
                  <div class="min-w-0">
                    <div class="text-[11px] uppercase tracking-wide text-muted-color">Purchase Cost</div>
                    <div class="font-semibold text-surface-900 dark:text-surface-0 break-all">
                      {{ part.purchaseCost | currency:'INR':'symbol':'1.2-2' }}
                    </div>
                  </div>
                  <div class="min-w-0">
                    <div class="text-[11px] uppercase tracking-wide text-muted-color">Selling Price</div>
                    <div class="font-semibold text-primary break-all">
                      {{ part.sellingPrice | currency:'INR':'symbol':'1.2-2' }}
                    </div>
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-surface-100 dark:border-surface-800">
                  <button pButton type="button" icon="pi pi-eye" label="View" size="small" severity="secondary" [outlined]="true" class="min-h-[44px]" [attr.aria-label]="'View ' + part.name" (click)="openDetailDialog(part)"></button>
                  @if (isAdmin()) {
                    <button pButton type="button" icon="pi pi-pencil" label="Edit" size="small" [outlined]="true" class="min-h-[44px]" [attr.aria-label]="'Edit ' + part.name" (click)="openEditDialog(part)"></button>
                    @if (part.isActive) {
                      <button pButton type="button" icon="pi pi-ban" label="Deactivate" size="small" severity="danger" [outlined]="true" class="min-h-[44px]" [attr.aria-label]="'Deactivate ' + part.name" (click)="confirmDeactivate(part)"></button>
                    } @else {
                      <button pButton type="button" icon="pi pi-check-circle" label="Reactivate" size="small" severity="success" [outlined]="true" class="min-h-[44px]" [attr.aria-label]="'Reactivate ' + part.name" (click)="reactivatePart(part)"></button>
                    }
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
        [header]="editingPart() ? 'Edit Part' : 'Add Part'"
      >
        <form [formGroup]="partForm" (ngSubmit)="submitForm()" class="flex flex-col gap-4 pt-2">
          @if (formError()) {
            <p-message severity="error" [text]="formError()!"></p-message>
          }
          <div>
            <label for="part-name" class="block text-sm font-medium mb-1">Name <span class="text-red-500">*</span></label>
            <input id="part-name" pInputText formControlName="name" class="w-full min-h-[44px]" maxlength="150" placeholder="e.g. Tyre Tube" />
            @if (partForm.get('name')?.touched && partForm.get('name')?.invalid) {
              <small class="text-red-500 block mt-1">Name is required (1–150 characters).</small>
            }
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="part-sku" class="block text-sm font-medium mb-1">Internal Product Code (SKU) <span class="text-red-500">*</span></label>
              <input id="part-sku" pInputText formControlName="sku" class="w-full min-h-[44px]" maxlength="50" placeholder="e.g. SV009" />
              @if (partForm.get('sku')?.touched && partForm.get('sku')?.invalid) {
                <small class="text-red-500 block mt-1">SKU is required (1–50 characters, manual entry).</small>
              }
            </div>
            <div>
              <label for="part-hsn" class="block text-sm font-medium mb-1">HSN / SAC Code <span class="text-red-500">*</span></label>
              <input id="part-hsn" pInputText formControlName="hsnSacCode" class="w-full min-h-[44px]" maxlength="8" placeholder="e.g. 8714" />
              @if (partForm.get('hsnSacCode')?.touched && partForm.get('hsnSacCode')?.invalid) {
                <small class="text-red-500 block mt-1">HSN/SAC must be 4 to 8 digits.</small>
              }
            </div>
          </div>

          <div>
            <label for="part-purchase-tax" class="block text-sm font-medium mb-1">Default Purchase GST (%)</label>
            <p-inputnumber
              inputId="part-purchase-tax"
              formControlName="purchaseTaxRate"
              mode="decimal"
              [min]="0"
              [max]="100"
              [minFractionDigits]="0"
              [maxFractionDigits]="2"
              placeholder="Optional (defaults to Sales GST)"
              styleClass="w-full"
              inputStyleClass="w-full min-h-[44px]"
            ></p-inputnumber>
          </div>

          <div>
            <label for="part-purchase-cost" class="block text-sm font-medium mb-1">Purchase Cost (INR) <span class="text-red-500">*</span></label>
            <p-inputnumber
              inputId="part-purchase-cost"
              formControlName="purchaseCost"
              mode="decimal"
              [min]="0"
              [max]="9999999999.99"
              [minFractionDigits]="2"
              [maxFractionDigits]="2"
              styleClass="w-full"
              inputStyleClass="w-full min-h-[44px]"
            ></p-inputnumber>
            @if (partForm.get('purchaseCost')?.touched && partForm.get('purchaseCost')?.invalid) {
              <small class="text-red-500 block mt-1">Valid non-negative purchase cost is required.</small>
            }
          </div>
<!-- GST Percentage -->
<div>
  <label
    for="part-gst"
    class="block text-sm font-medium mb-1"
  >
    GST Percentage
    <span class="text-red-500">*</span>
  </label>

  <p-select
    inputId="part-gst"
    formControlName="gstPercentage"
    [options]="gstOptions"
    optionLabel="label"
    optionValue="value"
    placeholder="Select GST"
    styleClass="w-full min-h-[44px]"
    scrollHeight="200px"
    appendTo="body"
  ></p-select>
</div>

<!-- Custom GST Percentage -->
@if (partForm.get('gstPercentage')?.value === 'custom') {
  <div>
    <label
      for="part-custom-gst"
      class="block text-sm font-medium mb-1"
    >
      Custom GST Percentage
      <span class="text-red-500">*</span>
    </label>

    <p-inputnumber
      inputId="part-custom-gst"
      formControlName="customGstPercentage"
      mode="decimal"
      suffix="%"
      [min]="0"
      [max]="100"
      [minFractionDigits]="0"
      [maxFractionDigits]="2"
      placeholder="Enter GST percentage"
      styleClass="w-full"
      inputStyleClass="w-full min-h-[44px]"
    ></p-inputnumber>

    @if (
      partForm.get('customGstPercentage')?.touched &&
      partForm.get('customGstPercentage')?.invalid
    ) {
      <small class="text-red-500 block mt-1">
        Enter a valid GST percentage between 0 and 100.
      </small>
    }
  </div>
}
          <div>
  <label
    for="part-selling-price"
    class="block text-sm font-medium mb-1"
  >
    Selling Price (INR)
    <span class="text-red-500">*</span>
  </label>

  <p-inputnumber
    inputId="part-selling-price"
    formControlName="sellingPrice"
    mode="decimal"
    [minFractionDigits]="2"
    [maxFractionDigits]="2"
    styleClass="w-full"
    inputStyleClass="w-full min-h-[44px]"
  ></p-inputnumber>

  <small class="text-muted-color block mt-1">
    Automatically calculated from purchase cost and GST.
  </small>

  @if (
    partForm.get('sellingPrice')?.touched &&
    partForm.get('sellingPrice')?.invalid
  ) {
    <small class="text-red-500 block mt-1">
      Calculated selling price exceeds the allowed limit
      or is invalid.
    </small>
  }
</div>

          @if (editingPart()) {
            <div class="flex items-center justify-between pt-1">
              <label for="part-active" class="text-sm font-medium">Active</label>
              <p-toggleswitch inputId="part-active" formControlName="isActive"></p-toggleswitch>
            </div>
          }

          <div class="flex flex-wrap justify-end gap-2 pt-3 border-t border-surface-200 dark:border-surface-700">
            <button pButton type="button" label="Cancel" severity="secondary" [outlined]="true" class="min-h-[44px]" (click)="formDialogVisible.set(false)" [disabled]="saving()"></button>
            <button pButton type="submit" [label]="editingPart() ? 'Save Changes' : 'Create Part'" class="min-h-[44px]" [loading]="saving()" [disabled]="saving()"></button>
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
        header="Part Details"
      >
        @if (selectedPart()) {
          <div class="flex flex-col gap-3 text-sm pt-2">
            <div class="flex justify-between gap-3"><span class="text-muted-color">Name</span><span class="font-semibold text-right break-words">{{ selectedPart()!.name }}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">SKU</span><span class="text-right font-mono">{{ selectedPart()!.sku || 'Missing' }}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">HSN / SAC</span><span class="text-right font-mono">{{ selectedPart()!.hsnSacCode || 'Missing' }}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">Purchase Cost</span><span class="text-right break-all">{{ selectedPart()!.purchaseCost | currency:'INR':'symbol':'1.2-2' }}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">Selling Price</span><span class="text-right break-all">{{ selectedPart()!.sellingPrice | currency:'INR':'symbol':'1.2-2' }}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">Sales GST / Purchase GST</span><span class="text-right">{{ selectedPart()!.gstRate ?? 0 }}% / {{ selectedPart()!.purchaseTaxRate ?? selectedPart()!.gstRate ?? 0 }}%</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">Status</span><span>{{ selectedPart()!.isActive ? 'Active' : 'Inactive' }}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted-color">Created</span><span class="text-right">{{ selectedPart()!.createdAt | date:'medium' }}</span></div>
            @if (selectedPart()!.updatedAt) {
              <div class="flex justify-between gap-3"><span class="text-muted-color">Updated</span><span class="text-right">{{ selectedPart()!.updatedAt | date:'medium' }}</span></div>
            }
          </div>
        }
      </p-dialog>
    </div>
  `,
})
export class PartsCatalogueComponent implements OnInit, OnDestroy {
  private partsService = inject(PartsService);
  private fb = inject(FormBuilder);
  private confirmationService = inject(ConfirmationService);
  private messageService = inject(MessageService);
  private destroy$ = new Subject<void>();
  private search$ = new Subject<string>();
  private mediaQueryList?: MediaQueryList;
  private mediaListener?: (e: MediaQueryListEvent) => void;
 readonly gstOptions = [
  { label: '0%', value: 0 },
  { label: '5%', value: 5 },
  { label: '12%', value: 12 },
  { label: '18%', value: 18 },
  { label: '28%', value: 28 },
  { label: 'Custom GST', value: 'custom' },
];

  isMobile = signal<boolean>(typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 767.98px)').matches : false);

  parts = signal<AdminPartDto[]>([]);
  private authService = inject(AuthService);
  isAdmin(): boolean {
    return this.authService.isAdmin();
  }
  totalRecords = signal<number>(0);
  page = signal<number>(1);
  pageSize = signal<number>(20);
  searchTerm = signal<string>('');
  statusFilter = signal<boolean | null>(null);
  sortBy = signal<PartQueryParams['sortBy']>('name');
  sortDirection = signal<'asc' | 'desc'>('asc');

  mobileSortOptions = [
    { label: 'Name (A–Z)', value: 'name:asc' },
    { label: 'Name (Z–A)', value: 'name:desc' },
    { label: 'Purchase Cost (Low–High)', value: 'purchaseCost:asc' },
    { label: 'Purchase Cost (High–Low)', value: 'purchaseCost:desc' },
    { label: 'Selling Price (Low–High)', value: 'sellingPrice:asc' },
    { label: 'Selling Price (High–Low)', value: 'sellingPrice:desc' },
    { label: 'Status (Active first)', value: 'isActive:desc' },
    { label: 'Status (Inactive first)', value: 'isActive:asc' },
  ];

  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  formError = signal<string | null>(null);

  formDialogVisible = signal<boolean>(false);
  detailDialogVisible = signal<boolean>(false);
  editingPart = signal<AdminPartDto | null>(null);
  selectedPart = signal<AdminPartDto | null>(null);

  partForm: FormGroup = this.fb.group({
  name: [
    '',
    [Validators.required, Validators.maxLength(150)]
  ],

  sku: [
    '',
    [Validators.required, Validators.maxLength(50)]
  ],

  hsnSacCode: [
    '',
    [Validators.required, Validators.pattern(/^[0-9]{4,8}$/)]
  ],

  purchaseTaxRate: [
    null,
    [Validators.min(0), Validators.max(100)]
  ],

  purchaseCost: [
    null,
    [
      Validators.required,
      Validators.min(0),
      Validators.max(9999999999.99)
    ]
  ],

  gstPercentage: [5, Validators.required],

  customGstPercentage: [null],

  sellingPrice: [
    null,
    [
      Validators.required,
      Validators.min(0),
      Validators.max(9999999999.99)
    ]
  ],

  isActive: [true],
});

  mobileSortKey(): string {
    return `${this.sortBy()}:${this.sortDirection()}`;
  }

  onMobileSortChange(key: string): void {
    const [field, dir] = (key || 'name:asc').split(':');
    this.sortBy.set((field as PartQueryParams['sortBy']) || 'name');
    this.sortDirection.set(dir === 'desc' ? 'desc' : 'asc');
    this.page.set(1);
    this.loadParts();
  }

  ngOnInit(): void {
    this.initializePriceCalculation();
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
        this.loadParts();
      });

    this.loadParts();
  }

  ngOnDestroy(): void {
    if (this.mediaQueryList && this.mediaListener) {
      this.mediaQueryList.removeEventListener('change', this.mediaListener);
    }
    this.destroy$.next();
    this.destroy$.complete();
  }
  private calculateSellingPrice(): void {
  const purchaseCost =
    this.partForm.get('purchaseCost')!;

  const sellingPrice =
    this.partForm.get('sellingPrice')!;

  const gst = this.getEffectiveGstPercentage();

  if (
    purchaseCost.value == null ||
    purchaseCost.invalid ||
    gst === null
  ) {
    sellingPrice.setValue(null, {
      emitEvent: false
    });

    return;
  }

  const cost = Number(purchaseCost.value);

  const calculatedPrice = Number(
    (cost + (cost * gst) / 100).toFixed(2)
  );

  sellingPrice.setValue(calculatedPrice, {
    emitEvent: false
  });
}

private updateCustomGstValidation(): void {
  const customGst =
    this.partForm.get('customGstPercentage')!;

  const isCustom =
    this.partForm.get('gstPercentage')?.value === 'custom';

  if (isCustom) {
    customGst.setValidators([
      Validators.required,
      Validators.min(0),
      Validators.max(100)
    ]);
  } else {
    customGst.clearValidators();
    customGst.reset(null, { emitEvent: false });
  }

  customGst.updateValueAndValidity({
    emitEvent: false
  });
}
private getEffectiveGstPercentage(): number | null {
  const selectedGst =
    this.partForm.get('gstPercentage')?.value;

  const gst = selectedGst === 'custom'
    ? this.partForm.get('customGstPercentage')?.value
    : selectedGst;

  if (gst == null || gst === '') {
    return null;
  }

  const rate = Number(gst);

  return Number.isFinite(rate) &&
    rate >= 0 &&
    rate <= 100
      ? rate
      : null;
}
private initializePriceCalculation(): void {
  const purchaseCost =
    this.partForm.get('purchaseCost')!;

  const gstPercentage =
    this.partForm.get('gstPercentage')!;

  const customGstPercentage =
    this.partForm.get('customGstPercentage')!;

  gstPercentage.valueChanges
    .pipe(takeUntil(this.destroy$))
    .subscribe(() => {
      this.updateCustomGstValidation();
      this.calculateSellingPrice();
    });

  merge(
    purchaseCost.valueChanges,
    customGstPercentage.valueChanges
  )
    .pipe(takeUntil(this.destroy$))
    .subscribe(() => {
      this.calculateSellingPrice();
    });

  this.updateCustomGstValidation();
}

  onSearchChange(value: string): void {
    this.search$.next(value ?? '');
  }

  setStatusFilter(isActive: boolean | null): void {
    this.statusFilter.set(isActive);
    this.page.set(1);
    this.loadParts();
  }

  onTablePage(event: TablePageEvent): void {
    const rows = event.rows || 20;
    const first = event.first || 0;
    this.pageSize.set(rows);
    this.page.set(Math.floor(first / rows) + 1);
    this.loadParts();
  }

  onTableSort(event: SortEvent): void {
    if (!event.field) return;
    const nextField = event.field as PartQueryParams['sortBy'];
    const nextDir: 'asc' | 'desc' = event.order === -1 ? 'desc' : 'asc';
    if (nextField === this.sortBy() && nextDir === this.sortDirection()) return;
    this.sortBy.set(nextField);
    this.sortDirection.set(nextDir);
    this.page.set(1);
    this.loadParts();
  }

  onMobilePage(event: PaginatorState): void {
    const rows = event.rows ?? this.pageSize();
    const first = event.first ?? 0;
    this.pageSize.set(rows);
    this.page.set(Math.floor(first / rows) + 1);
    this.loadParts();
  }

  loadParts(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.partsService
      .getPartsPaged({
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
            this.loadParts();
            return;
          }
          this.parts.set(items);
          this.totalRecords.set(total);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err?.error?.message || 'Failed to load parts catalogue.');
        },
      });
  }

  openCreateDialog(): void {
  this.editingPart.set(null);
  this.formError.set(null);

  this.partForm.reset({
    name: '',
    sku: '',
    hsnSacCode: '',
    purchaseTaxRate: null,
    purchaseCost: null,
    gstPercentage: 5,
    customGstPercentage: null,
    sellingPrice: null,
    isActive: true,
  }, { emitEvent: false });

  this.updateCustomGstValidation();

  this.formDialogVisible.set(true);
}

 openEditDialog(part: AdminPartDto): void {
  this.editingPart.set(part);
  this.formError.set(null);

  const purchaseCost = Number(part.purchaseCost);
  const sellingPrice = Number(part.sellingPrice);

  const existingGst = part.gstRate ?? (purchaseCost > 0
    ? Number(
        (((sellingPrice - purchaseCost) / purchaseCost) * 100)
          .toFixed(2)
      )
    : sellingPrice === 0 ? 5 : null);

  const matchedGst = existingGst === null
    ? undefined
    : this.gstOptions.find(
        option =>
          typeof option.value === 'number' &&
          (part.gstRate != null
            ? option.value === Number(part.gstRate)
            : Number((purchaseCost * (1 + option.value / 100)).toFixed(2)) === sellingPrice)
      );

  this.partForm.reset({
    name: part.name,
    sku: part.sku ?? '',
    hsnSacCode: part.hsnSacCode ?? '',
    purchaseTaxRate: part.purchaseTaxRate ?? null,
    purchaseCost: part.purchaseCost,
    gstPercentage: matchedGst?.value ?? 'custom',
    customGstPercentage: matchedGst
      ? null
      : existingGst,
    sellingPrice: part.sellingPrice,
    isActive: part.isActive,
  }, { emitEvent: false });

  this.updateCustomGstValidation();

  this.formDialogVisible.set(true);
}

  openDetailDialog(part: AdminPartDto): void {
    this.selectedPart.set(part);
    this.detailDialogVisible.set(true);
    this.partsService
      .getPartById(part.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (detail) => this.selectedPart.set(detail),
      });
  }

  submitForm(): void {
    if (this.saving()) return;
    this.partForm.markAllAsTouched();
    const rawName = (this.partForm.value.name || '').trim();
    const rawSku = (this.partForm.value.sku || '').trim();
    const rawHsn = (this.partForm.value.hsnSacCode || '').trim();
    if (!rawName || !rawSku || !rawHsn || this.partForm.invalid) {
      this.formError.set('Please enter a valid name, SKU, 4-8 digit HSN/SAC code, purchase cost, and selling price.');
      return;
    }

    this.saving.set(true);
    this.formError.set(null);
    const editing = this.editingPart();

    const gstDirty = Boolean(
      this.partForm.get('purchaseCost')?.dirty ||
      this.partForm.get('gstPercentage')?.dirty ||
      this.partForm.get('customGstPercentage')?.dirty
    );
    const effectiveGst = this.getEffectiveGstPercentage();
    const purchaseTaxRateVal = this.partForm.value.purchaseTaxRate;
    const createPayload = {
      name: rawName,
      sku: rawSku,
      hsnSacCode: rawHsn,
      purchaseCost: Number(this.partForm.value.purchaseCost),
      sellingPrice: Number(this.partForm.value.sellingPrice),
      ...(gstDirty && effectiveGst !== null ? { gstRate: effectiveGst } : {}),
      ...(purchaseTaxRateVal !== null && purchaseTaxRateVal !== undefined && purchaseTaxRateVal !== ''
        ? { purchaseTaxRate: Number(purchaseTaxRateVal) }
        : {}),
    };

    const obs$ = editing
      ? this.partsService.updatePart(editing.id, {
          name: rawName,
          sku: rawSku,
          hsnSacCode: rawHsn,
          purchaseCost: Number(this.partForm.value.purchaseCost),
          sellingPrice: Number(this.partForm.value.sellingPrice),
          ...(effectiveGst !== null ? { gstRate: effectiveGst } : {}),
          ...(purchaseTaxRateVal !== null && purchaseTaxRateVal !== undefined && purchaseTaxRateVal !== ''
            ? { purchaseTaxRate: Number(purchaseTaxRateVal) }
            : {}),
          isActive: Boolean(this.partForm.value.isActive),
        })
      : this.partsService.createPart(createPayload);

    obs$.pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.saving.set(false);
        this.formDialogVisible.set(false);
        this.messageService.add({
          severity: 'success',
          summary: editing ? 'Part Updated' : 'Part Created',
          detail: `${rawName} saved successfully.`,
        });
        this.loadParts();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err?.error?.message || 'Unable to save part.');
      },
    });
  }

  confirmDeactivate(part: AdminPartDto): void {
    this.confirmationService.confirm({
      header: 'Deactivate Part',
      message: `Deactivate "${part.name}"? Historical ticket references and prices remain preserved.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Deactivate',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger min-h-[44px]',
      rejectButtonStyleClass: 'min-h-[44px]',
      accept: () => {
        this.partsService
          .deletePart(part.id)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              this.messageService.add({
                severity: 'success',
                summary: 'Part Deactivated',
                detail: `${part.name} is now inactive.`,
              });
              this.loadParts();
            },
            error: (err) => {
              this.errorMessage.set(err?.error?.message || 'Failed to deactivate part.');
            },
          });
      },
    });
  }

  reactivatePart(part: AdminPartDto): void {
    this.partsService
      .updatePart(part.id, {
        name: part.name,
        purchaseCost: part.purchaseCost,
        sellingPrice: part.sellingPrice,
        isActive: true,
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.messageService.add({
            severity: 'success',
            summary: 'Part Reactivated',
            detail: `${part.name} is active again.`,
          });
          this.loadParts();
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Failed to reactivate part.');
        },
      });
  }
}
