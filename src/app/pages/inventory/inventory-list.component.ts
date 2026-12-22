import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { PaginatorModule } from 'primeng/paginator';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { InventoryDetailDto, InventoryItemDto, InventorySummaryDto } from '../../models/api.models';
import { InventoryService } from '../../services/inventory.service';

@Component({
  selector: 'app-inventory-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    TagModule,
    DialogModule,
    PaginatorModule,
  ],
  template: `
    <div class="flex flex-col gap-5">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">Workshop Inventory</h1>
          <p class="text-sm text-muted-color mt-1">Live stock levels, low-stock alerts, and moving weighted average valuation.</p>
        </div>
      </div>

      @if (summary(); as s) {
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Active SKUs</div>
            <div class="text-xl font-bold mt-1">{{ s.totalSkus }}</div>
          </div>
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Low Stock Alerts</div>
            <div class="text-xl font-bold text-orange-600 mt-1">{{ s.lowStockCount }}</div>
          </div>
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Out of Stock</div>
            <div class="text-xl font-bold text-red-600 mt-1">{{ s.outOfStockCount }}</div>
          </div>
          @if (authService.isAdmin()) {
            <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
              <div class="text-xs text-muted-color">Inventory Value</div>
              <div class="text-xl font-bold font-mono mt-1">
                @if (s.profitReportingBlocked) {
                  Unknown
                } @else {
                  ₹{{ (s.totalInventoryValue ?? 0) | number:'1.2-2' }}
                }
              </div>
            </div>
          }
        </div>

        @if (s.profitReportingBlocked) {
          <div class="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-sm">
            <strong>Unknown Valuation Warning:</strong> {{ s.unknownValuationCount }} inventory item(s) lack verified historical purchase cost. Authoritative profit reporting is blocked until valuation is established.
          </div>
        }
      }

      <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <input
          type="text"
          pInputText
          [(ngModel)]="searchTerm"
          (ngModelChange)="onFilterChange()"
          placeholder="Search part name or SKU..."
          aria-label="Search inventory"
          class="flex-1"
        />
        <p-select
          [options]="stockFilterOptions"
          [(ngModel)]="selectedStockStatus"
          (ngModelChange)="onFilterChange()"
          optionLabel="label"
          optionValue="value"
          appendTo="body"
          ariaLabel="Filter by stock alert"
          styleClass="w-full sm:w-48"
        />
      </div>

      @if (errorMessage()) {
        <div class="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          {{ errorMessage() }}
        </div>
      }

      <div class="card p-0 shadow-sm border border-surface-200 dark:border-surface-700 overflow-hidden">
        <p-table
          [value]="items()"
          [loading]="loading()"
          [rowHover]="true"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th>Part Name</th>
              <th>Service Centre</th>
              <th class="text-center">On Hand</th>
              <th class="text-center">Reserved</th>
              <th class="text-center">Available</th>
              <th class="text-center">Threshold</th>
              <th>Alert</th>
              <th>Selling Price</th>
              @if (authService.isAdmin()) {
                <th>WAC</th>
                <th>Stock Value</th>
                <th>Valuation</th>
              }
              <th class="text-right">Actions</th>
            </tr>
          </ng-template>
          <ng-template #body let-item>
            <tr>
              <td>
                <div class="font-semibold">{{ item.productName }}</div>
                @if (item.sku) {
                  <div class="text-xs font-mono text-muted-color">{{ item.sku }}</div>
                }
              </td>
              <td class="text-xs">{{ item.serviceCenterName }}</td>
              <td class="text-center font-mono font-bold">{{ item.quantityOnHand }}</td>
              <td class="text-center font-mono text-amber-600 dark:text-amber-400">{{ item.reservedQuantity ?? 0 }}</td>
              <td class="text-center font-mono font-semibold text-emerald-600 dark:text-emerald-400">{{ item.availableQuantity ?? (item.quantityOnHand - (item.reservedQuantity ?? 0)) }}</td>
              <td class="text-center font-mono text-xs">{{ item.reorderThreshold }}</td>
              <td>
                <p-tag
                  [value]="item.stockAlertStatus === 'OutOfStock' ? 'Out of Stock' : item.stockAlertStatus === 'LowStock' ? 'Low Stock' : 'In Stock'"
                  [severity]="item.stockAlertStatus === 'OutOfStock' ? 'danger' : item.stockAlertStatus === 'LowStock' ? 'warn' : 'success'"
                  [rounded]="true"
                />
              </td>
              <td class="font-mono text-xs">₹{{ item.sellingPrice | number:'1.2-2' }}</td>
              @if (authService.isAdmin()) {
                <td class="font-mono text-xs">
                  {{ item.averageUnitCost !== null && item.averageUnitCost !== undefined ? ('₹' + (item.averageUnitCost | number:'1.2-4')) : 'Unknown' }}
                </td>
                <td class="font-mono text-xs">
                  {{ item.totalInventoryValue !== null && item.totalInventoryValue !== undefined ? ('₹' + (item.totalInventoryValue | number:'1.2-2')) : 'Unknown' }}
                </td>
                <td>
                  <p-tag
                    [value]="item.valuationStatus"
                    [severity]="item.valuationStatus === 'Known' ? 'success' : item.valuationStatus === 'Unknown' ? 'danger' : 'secondary'"
                    [rounded]="true"
                  />
                </td>
              }
              <td class="text-right">
                <div class="flex justify-end gap-1">
                  <p-button
                    icon="pi pi-history"
                    [text]="true"
                    [rounded]="true"
                    size="small"
                    ariaLabel="View stock ledger"
                    (click)="openDetail(item.id)"
                  />
                  @if (authService.isAdmin()) {
                    <p-button
                      icon="pi pi-sliders-h"
                      [text]="true"
                      [rounded]="true"
                      size="small"
                      ariaLabel="Edit reorder threshold"
                      (click)="openThresholdDialog(item)"
                    />
                  }
                </div>
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr>
              <td [attr.colspan]="authService.isAdmin() ? 10 : 7" class="text-center p-8 text-muted-color">
                No inventory records found.
              </td>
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
        header="Configure Low-Stock Threshold"
        [(visible)]="thresholdDialogVisible"
        [modal]="true"
        [style]="{ width: 'min(95vw, 26rem)', maxHeight: '90dvh' }"
      >
        @if (selectedItem(); as item) {
          <div class="flex flex-col gap-3 pt-2">
            <div class="text-sm font-medium">{{ item.productName }} ({{ item.serviceCenterName }})</div>
            <div class="flex flex-col gap-1.5">
              <label for="reorder-threshold" class="text-sm">Reorder Threshold *</label>
              <p-inputNumber inputId="reorder-threshold" [(ngModel)]="editThreshold" [min]="0" [max]="1000000" />
            </div>
          </div>
        }
        <ng-template #footer>
          <div class="flex justify-end gap-2">
            <p-button label="Cancel" severity="secondary" [text]="true" (click)="thresholdDialogVisible = false" />
            <p-button [label]="savingThreshold() ? 'Saving...' : 'Save'" [disabled]="savingThreshold()" (click)="saveThreshold()" />
          </div>
        </ng-template>
      </p-dialog>

      <p-dialog
        header="Inventory Ledger"
        [(visible)]="detailDialogVisible"
        [modal]="true"
        [style]="{ width: 'min(95vw, 48rem)', maxHeight: '90dvh' }"
        contentStyleClass="overflow-y-auto"
      >
        @if (detail(); as d) {
          <div class="flex flex-col gap-4 text-sm">
            <div class="font-semibold">{{ d.productName }} — On Hand: {{ d.quantityOnHand }}</div>
            <p-table [value]="d.recentTransactions" styleClass="p-datatable-sm">
              <ng-template #header>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Change</th>
                  <th>After</th>
                  <th>Reference</th>
                  @if (authService.isAdmin()) {
                    <th>Unit Cost</th>
                  }
                </tr>
              </ng-template>
              <ng-template #body let-tx>
                <tr>
                  <td class="text-xs">{{ tx.createdAt | date:'short' }}</td>
                  <td>{{ tx.transactionType }}</td>
                  <td class="font-mono">{{ tx.quantityChange > 0 ? '+' + tx.quantityChange : tx.quantityChange }}</td>
                  <td class="font-mono">{{ tx.quantityAfter }}</td>
                  <td class="font-mono text-xs">{{ tx.referenceNumber || '—' }}</td>
                  @if (authService.isAdmin()) {
                    <td class="font-mono text-xs">{{ tx.unitCost !== null && tx.unitCost !== undefined ? ('₹' + (tx.unitCost | number:'1.2-4')) : '—' }}</td>
                  }
                </tr>
              </ng-template>
            </p-table>
          </div>
        }
      </p-dialog>
    </div>
  `,
})
export class InventoryListComponent implements OnInit {
  authService = inject(AuthService);
  private inventoryService = inject(InventoryService);
  private notify = inject(AppNotificationService);

  items = signal<InventoryItemDto[]>([]);
  summary = signal<InventorySummaryDto | null>(null);
  totalCount = signal(0);
  page = signal(1);
  pageSize = signal(20);
  loading = signal(false);
  errorMessage = signal<string | null>(null);

  searchTerm = '';
  selectedStockStatus: 'all' | 'low' | 'out' | 'in' = 'all';
  stockFilterOptions = [
    { label: 'All Stock', value: 'all' },
    { label: 'Low Stock', value: 'low' },
    { label: 'Out of Stock', value: 'out' },
    { label: 'In Stock', value: 'in' },
  ];

  thresholdDialogVisible = false;
  selectedItem = signal<InventoryItemDto | null>(null);
  editThreshold = 5;
  savingThreshold = signal(false);

  detailDialogVisible = false;
  detail = signal<InventoryDetailDto | null>(null);

  ngOnInit(): void {
    this.loadInventory();
  }

  loadInventory(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.inventoryService
      .getInventoryPaged({
        page: this.page(),
        pageSize: this.pageSize(),
        search: this.searchTerm,
        stockStatus: this.selectedStockStatus,
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.items);
          this.summary.set(res.summary);
          this.totalCount.set(res.totalCount);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Failed to load inventory.');
          this.loading.set(false);
        },
      });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadInventory();
  }

  onPageChange(event: { page?: number; rows?: number }): void {
    this.page.set((event.page ?? 0) + 1);
    this.pageSize.set(event.rows ?? 20);
    this.loadInventory();
  }

  openThresholdDialog(item: InventoryItemDto): void {
    this.selectedItem.set(item);
    this.editThreshold = item.reorderThreshold;
    this.thresholdDialogVisible = true;
  }

  saveThreshold(): void {
    const item = this.selectedItem();
    if (!item || this.savingThreshold()) return;
    this.savingThreshold.set(true);
    this.inventoryService.updateThreshold(item.id, this.editThreshold).subscribe({
      next: () => {
        this.savingThreshold.set(false);
        this.thresholdDialogVisible = false;
        this.notify.showSuccess('Success', 'Reorder threshold updated.');
        this.loadInventory();
      },
      error: (err) => {
        this.savingThreshold.set(false);
        this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to update threshold.');
      },
    });
  }

  openDetail(id: string): void {
    this.inventoryService.getInventoryDetail(id).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.detailDialogVisible = true;
      },
      error: (err) => {
        this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to load inventory ledger.');
      },
    });
  }
}
