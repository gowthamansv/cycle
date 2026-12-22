import { Component, OnInit, computed, inject, signal } from '@angular/core';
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
import { MessageModule } from 'primeng/message';
import { AppNotificationService } from '../../common/services/notification.service';
import {
  IncomingBatchGroupInput,
  MiscLookupItem,
  PurchaseDetailDto,
  PurchaseLineInput,
  PurchaseListItemDto,
  PurchasePaymentMethod,
  PurchaseTaxEligibility,
  PurchaseTaxMode,
  SupplierDto,
} from '../../models/api.models';
import { AuthService } from '../../common/services/auth.service';
import { MiscService } from '../../services/misc.service';
import { PartsService } from '../../services/parts.service';
import { PurchaseService, calculatePurchaseLinePreview } from '../../services/purchase.service';
import { SupplierService } from '../../services/supplier.service';

interface DraftLineState {
  productId: string;
  quantity: number;
  enteredUnitCost: number;
  taxMode: PurchaseTaxMode;
  gstPreset: number | 'custom';
  customGstRate: number;
}

interface IncomingGroupState {
  groupKey: string;
  supplierId: string | null;
  purchaseDate: string;
  supplierReference: string;
  taxEligibility: PurchaseTaxEligibility;
  lines: DraftLineState[];
}

@Component({
  selector: 'app-purchases-list',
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
    MessageModule,
  ],
  template: `
    <div class="flex flex-col gap-5">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">Purchases & Incoming Goods</h1>
          <p class="text-sm text-muted-color mt-1">Record single or multi-vendor incoming goods, optional suppliers, SKU/HSN validation, and GST receipts.</p>
        </div>
        <p-button label="New Incoming Goods" icon="pi pi-plus" (click)="openNewPurchaseDialog()" />
      </div>

      <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <input
          type="text"
          pInputText
          [(ngModel)]="searchTerm"
          (ngModelChange)="onFilterChange()"
          placeholder="Search purchase #, supplier, or reference..."
          aria-label="Search purchases"
          class="flex-1"
        />
        <p-select
          [options]="statusFilterOptions"
          [(ngModel)]="selectedStatus"
          (ngModelChange)="onFilterChange()"
          optionLabel="label"
          optionValue="value"
          appendTo="body"
          ariaLabel="Filter by purchase status"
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
          [value]="purchases()"
          [loading]="loading()"
          [rowHover]="true"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th>Purchase #</th>
              <th>Date</th>
              <th>Supplier</th>
              <th>Base</th>
              <th>Tax</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </ng-template>
          <ng-template #body let-p>
            <tr>
              <td class="font-mono text-xs font-semibold">{{ p.purchaseNumber }}</td>
              <td class="text-xs">{{ p.purchaseDate }}</td>
              <td class="font-medium">{{ p.supplierName || 'Not specified' }}</td>
              <td class="font-mono text-xs">₹{{ p.subTotalBase | number:'1.2-2' }}</td>
              <td class="font-mono text-xs">₹{{ p.totalTaxAmount | number:'1.2-2' }}</td>
              <td class="font-mono text-xs font-bold">₹{{ p.grandTotal | number:'1.2-2' }}</td>
              <td class="text-xs">{{ p.paymentMethod || '—' }}</td>
              <td>
                <p-tag
                  [value]="p.status"
                  [severity]="p.status === 'Posted' ? 'success' : 'warn'"
                  [rounded]="true"
                />
              </td>
              <td class="text-right">
                <div class="flex justify-end gap-2">
                  <p-button
                    icon="pi pi-eye"
                    [text]="true"
                    [rounded]="true"
                    size="small"
                    ariaLabel="View purchase"
                    (click)="openDetail(p.id)"
                  />
                  @if (p.status === 'Draft') {
                    <p-button
                      label="Post"
                      size="small"
                      severity="success"
                      (click)="openPostDialog(p)"
                    />
                  }
                </div>
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr>
              <td colspan="9" class="text-center p-8 text-muted-color">No purchases recorded.</td>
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

      <!-- Multi-Vendor Incoming Goods / Purchase Dialog -->
      <p-dialog
        header="New Incoming Goods / Purchase"
        [(visible)]="createDialogVisible"
        [modal]="true"
        [style]="{ width: 'min(96vw, 64rem)', maxHeight: '90dvh' }"
        contentStyleClass="overflow-y-auto"
      >
        <div class="flex flex-col gap-5 pt-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs text-muted-color">
              Add one or more vendor/receipt groups. Supplier is optional. Posting creates separate purchase records atomically.
            </div>
            <div class="flex items-center gap-2">
              @if (isAdmin()) {
                <p-button label="+ New Product" icon="pi pi-box" size="small" [outlined]="true" severity="secondary" (click)="openInlineProductDialog(0, 0)" />
              }
              <p-button label="Add Vendor Group" icon="pi pi-plus" size="small" [outlined]="true" (click)="addIncomingGroup()" />
            </div>
          </div>

          @for (group of draftGroups; track group.groupKey; let gIdx = $index) {
            <div class="p-4 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50/40 dark:bg-surface-900/40 flex flex-col gap-4">
              <div class="flex items-center justify-between gap-2">
                <div class="text-sm font-semibold">Vendor / Receipt Group #{{ gIdx + 1 }}</div>
                @if (draftGroups.length > 1) {
                  <p-button icon="pi pi-trash" label="Remove Group" severity="danger" [text]="true" size="small" (click)="removeIncomingGroup(gIdx)" />
                }
              </div>

              <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div class="flex flex-col gap-1.5">
                  <label [for]="'purchase-supplier-' + gIdx" class="text-sm font-medium">Supplier (Optional)</label>
                  <p-select
                    [inputId]="'purchase-supplier-' + gIdx"
                    [options]="supplierOptions()"
                    [(ngModel)]="group.supplierId"
                    optionLabel="name"
                    optionValue="id"
                    [filter]="true"
                    [showClear]="true"
                    appendTo="body"
                    placeholder="Not specified"
                  />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label [for]="'purchase-date-' + gIdx" class="text-sm font-medium">Purchase Date</label>
                  <input [id]="'purchase-date-' + gIdx" type="date" pInputText [(ngModel)]="group.purchaseDate" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label [for]="'purchase-ref-' + gIdx" class="text-sm font-medium">Supplier Reference</label>
                  <input [id]="'purchase-ref-' + gIdx" type="text" pInputText [(ngModel)]="group.supplierReference" placeholder="Bill / Ref #" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label [for]="'purchase-eligibility-' + gIdx" class="text-sm font-medium">Tax Eligibility</label>
                  <p-select
                    [inputId]="'purchase-eligibility-' + gIdx"
                    [options]="eligibilityOptions"
                    [(ngModel)]="group.taxEligibility"
                    optionLabel="label"
                    optionValue="value"
                    appendTo="body"
                  />
                </div>
              </div>

              <div class="flex flex-col gap-3">
                <div class="flex items-center justify-between">
                  <h3 class="text-xs font-semibold uppercase tracking-wide text-muted-color">Line Items</h3>
                  <p-button label="Add Item" icon="pi pi-plus" size="small" [outlined]="true" (click)="addDraftLine(gIdx)" />
                </div>

                @for (line of group.lines; track $index; let lIdx = $index) {
                  <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-0 dark:bg-surface-900 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div class="md:col-span-4 flex flex-col gap-1">
                      <div class="flex items-center justify-between">
                        <label class="text-xs font-medium">Product *</label>
                        @if (isAdmin()) {
                          <button type="button" class="text-xs text-primary underline cursor-pointer bg-transparent border-0 p-0" (click)="openInlineProductDialog(gIdx, lIdx)">
                            + New Product
                          </button>
                        }
                      </div>
                      <p-select
                        [options]="productOptions()"
                        [(ngModel)]="line.productId"
                        (ngModelChange)="onProductSelected(line)"
                        optionLabel="displayLabel"
                        optionValue="id"
                        [filter]="true"
                        appendTo="body"
                        placeholder="Select product"
                      />
                    </div>
                    <div class="md:col-span-2 flex flex-col gap-1">
                      <label class="text-xs font-medium">Qty *</label>
                      <p-inputNumber [(ngModel)]="line.quantity" [min]="1" [showButtons]="false" />
                    </div>
                    <div class="md:col-span-2 flex flex-col gap-1">
                      <label class="text-xs font-medium">Unit Cost *</label>
                      <p-inputNumber [(ngModel)]="line.enteredUnitCost" [min]="0" [minFractionDigits]="2" [maxFractionDigits]="2" />
                    </div>
                    <div class="md:col-span-2 flex flex-col gap-1">
                      <label class="text-xs font-medium">Tax Mode</label>
                      <p-select
                        [options]="taxModeOptions"
                        [(ngModel)]="line.taxMode"
                        optionLabel="label"
                        optionValue="value"
                        appendTo="body"
                      />
                    </div>
                    <div class="md:col-span-2 flex flex-col gap-1">
                      <label class="text-xs font-medium">GST %</label>
                      <p-select
                        [options]="gstPresetOptions"
                        [(ngModel)]="line.gstPreset"
                        optionLabel="label"
                        optionValue="value"
                        appendTo="body"
                      />
                    </div>
                    @if (line.gstPreset === 'custom') {
                      <div class="md:col-span-3 flex flex-col gap-1">
                        <label class="text-xs font-medium">Custom GST %</label>
                        <p-inputNumber [(ngModel)]="line.customGstRate" [min]="0" [max]="100" [maxFractionDigits]="2" />
                      </div>
                    }
                    <div class="md:col-span-9 text-xs text-muted-color font-mono">
                      Base: ₹{{ getLinePreview(line).baseAmount | number:'1.2-2' }} |
                      Tax: ₹{{ getLinePreview(line).taxAmount | number:'1.2-2' }} |
                      Total: ₹{{ getLinePreview(line).grossAmount | number:'1.2-2' }}
                    </div>
                    <div class="md:col-span-3 flex justify-end">
                      @if (group.lines.length > 1) {
                        <p-button icon="pi pi-trash" severity="danger" [text]="true" size="small" (click)="removeDraftLine(gIdx, lIdx)" />
                      }
                    </div>
                  </div>
                }
              </div>

              <div class="flex flex-wrap justify-between gap-3 text-xs font-mono text-muted-color border-t border-surface-200 dark:border-surface-700 pt-2">
                <span>Group Base: <strong>₹{{ getGroupTotals(group).base | number:'1.2-2' }}</strong></span>
                <span>Group Tax: <strong>₹{{ getGroupTotals(group).tax | number:'1.2-2' }}</strong></span>
                <span>Group Total: <strong>₹{{ getGroupTotals(group).gross | number:'1.2-2' }}</strong></span>
              </div>
            </div>
          }

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-lg bg-surface-50 dark:bg-surface-800 items-center">
            <div class="flex flex-wrap gap-4 text-sm font-mono">
              <span>Groups: <strong>{{ draftGroups.length }}</strong></span>
              <span>Base: <strong>₹{{ getDraftTotals().base | number:'1.2-2' }}</strong></span>
              <span>Tax: <strong>₹{{ getDraftTotals().tax | number:'1.2-2' }}</strong></span>
              <span>Batch Total: <strong>₹{{ getDraftTotals().gross | number:'1.2-2' }}</strong></span>
            </div>
            <div class="flex items-center gap-2 justify-end">
              <label for="batch-post-method" class="text-xs font-medium whitespace-nowrap">Post Payment:</label>
              <p-select
                inputId="batch-post-method"
                [options]="paymentMethodOptions"
                [(ngModel)]="batchPaymentMethod"
                optionLabel="label"
                optionValue="value"
                appendTo="body"
                styleClass="w-28"
              />
              <input type="text" pInputText [(ngModel)]="batchPaymentRef" placeholder="Ref (optional)" class="w-36" />
            </div>
          </div>
        </div>

        <ng-template #footer>
          <div class="flex flex-wrap justify-end gap-2">
            <p-button label="Cancel" severity="secondary" [text]="true" (click)="createDialogVisible = false" />
            <p-button
              [label]="saving() ? 'Saving...' : (draftGroups.length > 1 ? 'Save Batch Drafts' : 'Save Draft')"
              severity="secondary"
              [outlined]="true"
              [disabled]="saving() || !isDraftValid()"
              (click)="saveDraft(false)"
            />
            <p-button
              [label]="saving() ? 'Posting...' : (draftGroups.length > 1 ? 'Save & Post Batch' : 'Save & Post')"
              severity="success"
              [disabled]="saving() || !isDraftValid()"
              (click)="saveDraft(true)"
            />
          </div>
        </ng-template>
      </p-dialog>

      <!-- Inline Create New Product Dialog (reuses PartsService.createPart) -->
      <p-dialog
        header="Create New Product"
        [(visible)]="inlineProductDialogVisible"
        [modal]="true"
        [style]="{ width: 'min(95vw, 34rem)', maxHeight: '90dvh' }"
        contentStyleClass="overflow-y-auto"
      >
        <div class="flex flex-col gap-3 pt-2">
          @if (inlineProductError()) {
            <p-message severity="error" [text]="inlineProductError()!"></p-message>
          }
          <div class="flex flex-col gap-1">
            <label for="inline-prod-name" class="text-sm font-medium">Product Name *</label>
            <input id="inline-prod-name" type="text" pInputText [(ngModel)]="inlineProduct.name" maxlength="150" placeholder="e.g. Shimano Brake Pad" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="flex flex-col gap-1">
              <label for="inline-prod-sku" class="text-sm font-medium">Internal Code (SKU) *</label>
              <input id="inline-prod-sku" type="text" pInputText [(ngModel)]="inlineProduct.sku" maxlength="50" placeholder="e.g. SV009" />
            </div>
            <div class="flex flex-col gap-1">
              <label for="inline-prod-hsn" class="text-sm font-medium">HSN / SAC Code *</label>
              <input id="inline-prod-hsn" type="text" pInputText [(ngModel)]="inlineProduct.hsnSacCode" maxlength="8" placeholder="e.g. 8714" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="flex flex-col gap-1">
              <label for="inline-prod-cost" class="text-sm font-medium">Purchase Price *</label>
              <p-inputNumber inputId="inline-prod-cost" [(ngModel)]="inlineProduct.purchaseCost" [min]="0" [minFractionDigits]="2" [maxFractionDigits]="2" />
            </div>
            <div class="flex flex-col gap-1">
              <label for="inline-prod-price" class="text-sm font-medium">Selling Price *</label>
              <p-inputNumber inputId="inline-prod-price" [(ngModel)]="inlineProduct.sellingPrice" [min]="0" [minFractionDigits]="2" [maxFractionDigits]="2" />
            </div>
            <div class="flex flex-col gap-1">
              <label for="inline-prod-qty" class="text-sm font-medium">Received Qty *</label>
              <p-inputNumber inputId="inline-prod-qty" [(ngModel)]="inlineProduct.quantity" [min]="1" [showButtons]="false" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="flex flex-col gap-1">
              <label for="inline-prod-sales-gst" class="text-sm font-medium">Sales GST (%)</label>
              <p-inputNumber inputId="inline-prod-sales-gst" [(ngModel)]="inlineProduct.gstRate" [min]="0" [max]="100" [maxFractionDigits]="2" />
            </div>
            <div class="flex flex-col gap-1">
              <label for="inline-prod-purch-gst" class="text-sm font-medium">Default Purchase GST (%)</label>
              <p-inputNumber inputId="inline-prod-purch-gst" [(ngModel)]="inlineProduct.purchaseTaxRate" [min]="0" [max]="100" [maxFractionDigits]="2" />
            </div>
          </div>
        </div>
        <ng-template #footer>
          <div class="flex justify-end gap-2">
            <p-button label="Cancel" severity="secondary" [text]="true" (click)="inlineProductDialogVisible = false" />
            <p-button
              [label]="inlineProductSaving() ? 'Creating...' : 'Create & Select'"
              [disabled]="inlineProductSaving()"
              (click)="saveInlineProduct()"
            />
          </div>
        </ng-template>
      </p-dialog>

      <!-- Post Purchase Full Payment Dialog -->
      <p-dialog
        header="Post Purchase & Record Full Payment"
        [(visible)]="postDialogVisible"
        [modal]="true"
        [style]="{ width: 'min(95vw, 30rem)', maxHeight: '90dvh' }"
        contentStyleClass="overflow-y-auto"
      >
        @if (selectedPurchaseForPost(); as p) {
          <div class="flex flex-col gap-4 pt-2">
            <div class="p-3 rounded-lg bg-surface-50 dark:bg-surface-800 text-sm">
              <div><strong>{{ p.purchaseNumber }}</strong> — {{ p.supplierName }}</div>
              <div class="font-mono mt-1">Full Payment Due: <strong>₹{{ p.grandTotal | number:'1.2-2' }}</strong></div>
            </div>
            <div class="flex flex-col gap-1.5">
              <label for="post-method" class="text-sm font-medium">Payment Method *</label>
              <p-select
                inputId="post-method"
                [options]="paymentMethodOptions"
                [(ngModel)]="postPaymentMethod"
                optionLabel="label"
                optionValue="value"
                appendTo="body"
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label for="post-ref" class="text-sm font-medium">Payment Reference</label>
              <input id="post-ref" type="text" pInputText [(ngModel)]="postPaymentRef" placeholder="UPI UTR / Cash voucher" />
            </div>
          </div>
        }
        <ng-template #footer>
          <div class="flex justify-end gap-2">
            <p-button label="Cancel" severity="secondary" [text]="true" (click)="postDialogVisible = false" />
            <p-button
              [label]="posting() ? 'Posting...' : 'Confirm & Post'"
              severity="success"
              [disabled]="posting()"
              (click)="confirmPost()"
            />
          </div>
        </ng-template>
      </p-dialog>

      <!-- Purchase Detail Dialog -->
      <p-dialog
        header="Purchase Details"
        [(visible)]="detailDialogVisible"
        [modal]="true"
        [style]="{ width: 'min(95vw, 48rem)', maxHeight: '90dvh' }"
        contentStyleClass="overflow-y-auto"
      >
        @if (purchaseDetail(); as d) {
          <div class="flex flex-col gap-4 text-sm">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 rounded-lg bg-surface-50 dark:bg-surface-800">
              <div><div class="text-xs text-muted-color">Purchase #</div><div class="font-mono font-semibold">{{ d.purchaseNumber }}</div></div>
              <div><div class="text-xs text-muted-color">Supplier</div><div class="font-semibold">{{ d.supplierName || 'Not specified' }}</div></div>
              <div><div class="text-xs text-muted-color">Status</div><div class="font-semibold">{{ d.status }}</div></div>
              <div><div class="text-xs text-muted-color">Grand Total</div><div class="font-mono font-bold">₹{{ d.grandTotal | number:'1.2-2' }}</div></div>
            </div>
            <p-table [value]="d.items" styleClass="p-datatable-sm">
              <ng-template #header>
                <tr>
                  <th>Product</th>
                  <th>SKU / HSN</th>
                  <th>Qty</th>
                  <th>Mode</th>
                  <th>Rate</th>
                  <th>Base</th>
                  <th>Tax</th>
                  <th>Gross</th>
                </tr>
              </ng-template>
              <ng-template #body let-item>
                <tr>
                  <td>{{ item.productName }}</td>
                  <td class="font-mono text-xs">{{ item.sku || '—' }} / {{ item.hsnSacCode || '—' }}</td>
                  <td class="font-mono">{{ item.quantity }}</td>
                  <td>{{ item.taxMode }}</td>
                  <td class="font-mono">{{ item.gstRate }}%</td>
                  <td class="font-mono">₹{{ item.baseAmount | number:'1.2-2' }}</td>
                  <td class="font-mono">₹{{ item.taxAmount | number:'1.2-2' }}</td>
                  <td class="font-mono font-semibold">₹{{ item.grossAmount | number:'1.2-2' }}</td>
                </tr>
              </ng-template>
            </p-table>
          </div>
        }
      </p-dialog>
    </div>
  `,
})
export class PurchasesListComponent implements OnInit {
  private purchaseService = inject(PurchaseService);
  private supplierService = inject(SupplierService);
  private miscService = inject(MiscService);
  private partsService = inject(PartsService);
  private authService = inject(AuthService);
  private notify = inject(AppNotificationService);

  purchases = signal<PurchaseListItemDto[]>([]);
  totalCount = signal(0);
  page = signal(1);
  pageSize = signal(20);
  loading = signal(false);
  saving = signal(false);
  posting = signal(false);
  errorMessage = signal<string | null>(null);

  suppliers = signal<SupplierDto[]>([]);
  supplierOptions = computed(() => [
    { id: null as string | null, name: 'Not specified (Optional)' },
    ...this.suppliers().map((s) => ({ id: s.id as string | null, name: s.name })),
  ]);
  products = signal<MiscLookupItem[]>([]);
  productOptions = computed(() =>
    this.products().map((p) => ({
      ...p,
      displayLabel: p.sku
        ? `${p.name} (${p.sku}${p.hsnSacCode ? ` · HSN ${p.hsnSacCode}` : ''})`
        : p.name,
    }))
  );

  searchTerm = '';
  selectedStatus: string | null = null;
  statusFilterOptions = [
    { label: 'All Statuses', value: null },
    { label: 'Draft', value: 'Draft' },
    { label: 'Posted', value: 'Posted' },
  ];

  eligibilityOptions: { label: string; value: PurchaseTaxEligibility }[] = [
    { label: 'Unknown (Provisional — Unconfirmed ITC)', value: 'Unknown' },
    { label: 'Eligible (Recoverable ITC)', value: 'Eligible' },
    { label: 'Ineligible (Non-Recoverable)', value: 'Ineligible' },
  ];

  taxModeOptions: { label: string; value: PurchaseTaxMode }[] = [
    { label: 'Exclusive', value: 'Exclusive' },
    { label: 'Inclusive', value: 'Inclusive' },
  ];

  gstPresetOptions: { label: string; value: number | 'custom' }[] = [
    { label: '0%', value: 0 },
    { label: '5%', value: 5 },
    { label: '12%', value: 12 },
    { label: '18%', value: 18 },
    { label: '28%', value: 28 },
    { label: 'Custom %', value: 'custom' },
  ];

  paymentMethodOptions: { label: string; value: PurchasePaymentMethod }[] = [
    { label: 'Cash', value: 'Cash' },
    { label: 'UPI', value: 'UPI' },
  ];

  createDialogVisible = false;
  draftGroups: IncomingGroupState[] = [this.emptyGroup(1)];
  batchPaymentMethod: PurchasePaymentMethod = 'Cash';
  batchPaymentRef = '';

  inlineProductDialogVisible = false;
  inlineProductSaving = signal(false);
  inlineProductError = signal<string | null>(null);
  inlineTargetGroupIndex = 0;
  inlineTargetLineIndex = 0;
  inlineProduct = {
    name: '',
    sku: '',
    hsnSacCode: '',
    purchaseCost: 0,
    sellingPrice: 0,
    quantity: 1,
    gstRate: 5,
    purchaseTaxRate: null as number | null,
  };

  postDialogVisible = false;
  selectedPurchaseForPost = signal<PurchaseListItemDto | null>(null);
  postPaymentMethod: PurchasePaymentMethod = 'Cash';
  postPaymentRef = '';

  detailDialogVisible = false;
  purchaseDetail = signal<PurchaseDetailDto | null>(null);

  ngOnInit(): void {
    this.loadPurchases();
    this.supplierService.getSuppliersPaged({ page: 1, pageSize: 100, isActive: true }).subscribe({
      next: (res) => this.suppliers.set(res.items),
    });
    this.miscService.getParts().subscribe({
      next: (items) => this.products.set(items),
    });
  }

  isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  emptyLine(): DraftLineState {
    return {
      productId: '',
      quantity: 1,
      enteredUnitCost: 0,
      taxMode: 'Exclusive',
      gstPreset: 0,
      customGstRate: 0,
    };
  }

  emptyGroup(idx: number): IncomingGroupState {
    return {
      groupKey: `group-${idx}-${Date.now()}`,
      supplierId: null,
      purchaseDate: new Date().toISOString().slice(0, 10),
      supplierReference: '',
      taxEligibility: 'Unknown',
      lines: [this.emptyLine()],
    };
  }

  loadPurchases(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.purchaseService
      .getPurchasesPaged({
        page: this.page(),
        pageSize: this.pageSize(),
        search: this.searchTerm,
        status: this.selectedStatus ?? undefined,
      })
      .subscribe({
        next: (res) => {
          this.purchases.set(res.items);
          this.totalCount.set(res.totalCount);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Failed to load purchases.');
          this.loading.set(false);
        },
      });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadPurchases();
  }

  onPageChange(event: { page?: number; rows?: number }): void {
    this.page.set((event.page ?? 0) + 1);
    this.pageSize.set(event.rows ?? 20);
    this.loadPurchases();
  }

  openNewPurchaseDialog(): void {
    this.draftGroups = [this.emptyGroup(1)];
    this.batchPaymentMethod = 'Cash';
    this.batchPaymentRef = '';
    this.createDialogVisible = true;
  }

  addIncomingGroup(): void {
    this.draftGroups.push(this.emptyGroup(this.draftGroups.length + 1));
  }

  removeIncomingGroup(groupIndex: number): void {
    if (this.draftGroups.length > 1) {
      this.draftGroups.splice(groupIndex, 1);
    }
  }

  addDraftLine(groupIndex: number): void {
    this.draftGroups[groupIndex]?.lines.push(this.emptyLine());
  }

  removeDraftLine(groupIndex: number, lineIndex: number): void {
    const group = this.draftGroups[groupIndex];
    if (group && group.lines.length > 1) {
      group.lines.splice(lineIndex, 1);
    }
  }

  onProductSelected(line: DraftLineState): void {
    const prod = this.products().find((p) => p.id === line.productId);
    if (!prod) return;
    const defaultRate = prod.purchaseTaxRate ?? prod.gstRate ?? 0;
    const presetValues = [0, 5, 12, 18, 28];
    if (presetValues.includes(Number(defaultRate))) {
      line.gstPreset = Number(defaultRate);
      line.customGstRate = Number(defaultRate);
    } else {
      line.gstPreset = 'custom';
      line.customGstRate = Number(defaultRate);
    }
  }

  openInlineProductDialog(groupIndex: number, lineIndex: number): void {
    const group = this.draftGroups[groupIndex];
    let targetLineIdx = lineIndex;
    if (group && group.lines[lineIndex]?.productId) {
      this.addDraftLine(groupIndex);
      targetLineIdx = group.lines.length - 1;
    }
    this.inlineTargetGroupIndex = groupIndex;
    this.inlineTargetLineIndex = targetLineIdx;
    this.inlineProductError.set(null);
    this.inlineProduct = {
      name: '',
      sku: '',
      hsnSacCode: '',
      purchaseCost: 0,
      sellingPrice: 0,
      quantity: 1,
      gstRate: 5,
      purchaseTaxRate: null,
    };
    this.inlineProductDialogVisible = true;
  }

  saveInlineProduct(): void {
    if (this.inlineProductSaving()) return;
    const name = this.inlineProduct.name.trim();
    const sku = this.inlineProduct.sku.trim();
    const hsn = this.inlineProduct.hsnSacCode.trim();
    if (!name || !sku || !/^[0-9]{4,8}$/.test(hsn)) {
      this.inlineProductError.set('Name, SKU, and a 4–8 digit HSN/SAC code are required.');
      return;
    }

    this.inlineProductSaving.set(true);
    this.inlineProductError.set(null);

    this.partsService
      .createPart({
        name,
        sku,
        hsnSacCode: hsn,
        purchaseCost: Number(this.inlineProduct.purchaseCost ?? 0),
        sellingPrice: Number(this.inlineProduct.sellingPrice ?? 0),
        gstRate: Number(this.inlineProduct.gstRate ?? 0),
        ...(this.inlineProduct.purchaseTaxRate != null
          ? { purchaseTaxRate: Number(this.inlineProduct.purchaseTaxRate) }
          : {}),
      })
      .subscribe({
        next: (created) => {
          this.miscService.getParts().subscribe({
            next: (items) => {
              this.products.set(items);
              const targetLine = this.draftGroups[this.inlineTargetGroupIndex]?.lines[this.inlineTargetLineIndex];
              if (targetLine) {
                targetLine.productId = created.id;
                targetLine.quantity = Math.max(1, Number(this.inlineProduct.quantity ?? 1));
                targetLine.enteredUnitCost = Number(created.purchaseCost ?? 0);
                this.onProductSelected(targetLine);
              }
              this.inlineProductSaving.set(false);
              this.inlineProductDialogVisible = false;
              this.notify.showSuccess('Product Created', `${created.name} (${created.sku}) added to Parts Catalogue.`);
            },
            error: () => {
              this.inlineProductSaving.set(false);
              this.inlineProductDialogVisible = false;
            },
          });
        },
        error: (err) => {
          this.inlineProductSaving.set(false);
          this.inlineProductError.set(err?.error?.detail || err?.error?.message || 'Unable to create product.');
        },
      });
  }

  getEffectiveRate(line: DraftLineState): number {
    return line.gstPreset === 'custom' ? Number(line.customGstRate ?? 0) : Number(line.gstPreset);
  }

  getLinePreview(line: DraftLineState) {
    return calculatePurchaseLinePreview(
      line.quantity,
      line.enteredUnitCost,
      line.taxMode,
      this.getEffectiveRate(line)
    );
  }

  getGroupTotals(group: IncomingGroupState): { base: number; tax: number; gross: number } {
    return group.lines.reduce(
      (acc, l) => {
        const p = this.getLinePreview(l);
        return {
          base: acc.base + p.baseAmount,
          tax: acc.tax + p.taxAmount,
          gross: acc.gross + p.grossAmount,
        };
      },
      { base: 0, tax: 0, gross: 0 }
    );
  }

  getDraftTotals(): { base: number; tax: number; gross: number } {
    return this.draftGroups.reduce(
      (acc, g) => {
        const gt = this.getGroupTotals(g);
        return {
          base: acc.base + gt.base,
          tax: acc.tax + gt.tax,
          gross: acc.gross + gt.gross,
        };
      },
      { base: 0, tax: 0, gross: 0 }
    );
  }

  isDraftValid(): boolean {
    if (this.draftGroups.length === 0) return false;
    return this.draftGroups.every(
      (g) =>
        g.lines.length > 0 &&
        g.lines.every(
          (l) =>
            Boolean(l.productId) &&
            l.quantity > 0 &&
            l.enteredUnitCost >= 0 &&
            this.getEffectiveRate(l) >= 0 &&
            this.getEffectiveRate(l) <= 100
        )
    );
  }

  saveDraft(andPost = false): void {
    if (this.saving() || !this.isDraftValid()) return;
    this.saving.set(true);

    if (this.draftGroups.length === 1) {
      const g = this.draftGroups[0];
      const items: PurchaseLineInput[] = g.lines.map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
        enteredUnitCost: l.enteredUnitCost,
        taxMode: l.taxMode,
        gstRate: this.getEffectiveRate(l),
      }));

      this.purchaseService
        .createPurchase({
          supplierId: g.supplierId || null,
          supplierReference: g.supplierReference.trim() || null,
          purchaseDate: g.purchaseDate,
          taxEligibility: g.taxEligibility,
          items,
        })
        .subscribe({
          next: (created) => {
            if (!andPost) {
              this.saving.set(false);
              this.createDialogVisible = false;
              this.notify.showSuccess('Success', 'Purchase draft saved.');
              this.loadPurchases();
              return;
            }
            this.purchaseService
              .postPurchase(created.id, {
                paymentMethod: this.batchPaymentMethod,
                paymentReference: this.batchPaymentRef.trim() || null,
                paidAmount: created.grandTotal,
                idempotencyKey: `ui-post-${created.id}-${Date.now()}`,
              })
              .subscribe({
                next: () => {
                  this.saving.set(false);
                  this.createDialogVisible = false;
                  this.notify.showSuccess('Success', `Purchase ${created.purchaseNumber} posted and inventory updated.`);
                  this.loadPurchases();
                },
                error: (err) => {
                  this.saving.set(false);
                  this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Draft saved, but posting failed.');
                  this.loadPurchases();
                },
              });
          },
          error: (err) => {
            this.saving.set(false);
            this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to save purchase.');
          },
        });
      return;
    }

    const groups: IncomingBatchGroupInput[] = this.draftGroups.map((g, idx) => ({
      groupKey: `group-${idx + 1}`,
      supplierId: g.supplierId || null,
      supplierReference: g.supplierReference.trim() || null,
      purchaseDate: g.purchaseDate,
      taxEligibility: g.taxEligibility,
      items: g.lines.map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
        enteredUnitCost: l.enteredUnitCost,
        taxMode: l.taxMode,
        gstRate: this.getEffectiveRate(l),
      })),
    }));

    this.purchaseService
      .createIncomingBatch({
        batchIdempotencyKey: `ui-batch-${Date.now()}`,
        groups,
      })
      .subscribe({
        next: (batch) => {
          if (!andPost) {
            this.saving.set(false);
            this.createDialogVisible = false;
            this.notify.showSuccess('Success', `Saved ${batch.totalGroups} purchase drafts in batch.`);
            this.loadPurchases();
            return;
          }
          this.purchaseService
            .postIncomingBatch({
              incomingBatchId: batch.incomingBatchId,
              paymentMethod: this.batchPaymentMethod,
              paymentReference: this.batchPaymentRef.trim() || null,
              idempotencyKey: `ui-batch-post-${batch.incomingBatchId}`,
            })
            .subscribe({
              next: (posted) => {
                this.saving.set(false);
                this.createDialogVisible = false;
                this.notify.showSuccess('Success', `Posted ${posted.postedCount} purchases and updated inventory.`);
                this.loadPurchases();
              },
              error: (err) => {
                this.saving.set(false);
                this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Batch drafts saved, but posting failed.');
                this.loadPurchases();
              },
            });
        },
        error: (err) => {
          this.saving.set(false);
          this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to save incoming batch.');
        },
      });
  }

  openPostDialog(p: PurchaseListItemDto): void {
    this.selectedPurchaseForPost.set(p);
    this.postPaymentMethod = 'Cash';
    this.postPaymentRef = '';
    this.postDialogVisible = true;
  }

  confirmPost(): void {
    const p = this.selectedPurchaseForPost();
    if (!p || this.posting()) return;
    this.posting.set(true);

    const idempotencyKey = `ui-${p.id}-${Date.now()}`;
    this.purchaseService
      .postPurchase(p.id, {
        paymentMethod: this.postPaymentMethod,
        paymentReference: this.postPaymentRef.trim() || null,
        paidAmount: p.grandTotal,
        idempotencyKey,
      })
      .subscribe({
        next: () => {
          this.posting.set(false);
          this.postDialogVisible = false;
          this.notify.showSuccess('Success', `Purchase ${p.purchaseNumber} posted and inventory updated.`);
          this.loadPurchases();
        },
        error: (err) => {
          this.posting.set(false);
          this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to post purchase.');
        },
      });
  }

  openDetail(id: string): void {
    this.purchaseService.getPurchaseById(id).subscribe({
      next: (detail) => {
        this.purchaseDetail.set(detail);
        this.detailDialogVisible = true;
      },
      error: (err) => {
        this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to load purchase details.');
      },
    });
  }
}
