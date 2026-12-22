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
import {
  BillingPaymentMethod,
  InvoiceDetailDto,
  InvoiceItemInput,
  InvoiceItemType,
  InvoiceListItemDto,
  InvoiceTaxMode,
  MiscLookupItem,
  TicketPartDto,
} from '../../models/api.models';
import { BillingService, calculateBillingLinePreview } from '../../services/billing.service';
import { MiscService } from '../../services/misc.service';
import { TicketService } from '../../services/ticket.service';

@Component({
  selector: 'app-payments-list',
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
          <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">Workshop Billing & Invoices</h1>
          <p class="text-sm text-muted-color mt-1">Prepare draft invoices, record ticket advances, issue official bills, and collect full Cash/UPI settlement.</p>
        </div>
        <div class="flex gap-2 flex-wrap">
          @if (authService.isAdmin()) {
            <p-button label="Record Advance" icon="pi pi-wallet" [outlined]="true" (click)="openAdvanceDialog()" />
          }
          <p-button label="New Draft Invoice" icon="pi pi-plus" (click)="openCreateDialog()" />
        </div>
      </div>

      <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <input
          type="text"
          pInputText
          [(ngModel)]="searchTerm"
          (ngModelChange)="onFilterChange()"
          placeholder="Search invoice #, customer name, or phone..."
          aria-label="Search invoices"
          class="flex-1"
        />
        <p-select
          [options]="statusOptions"
          [(ngModel)]="selectedStatus"
          (ngModelChange)="onFilterChange()"
          optionLabel="label"
          optionValue="value"
          appendTo="body"
          ariaLabel="Filter by invoice status"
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
          [value]="invoices()"
          [loading]="loading()"
          [rowHover]="true"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th>Invoice #</th>
              <th>Ticket</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Paid</th>
              <th>Due</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </ng-template>
          <ng-template #body let-inv>
            <tr>
              <td class="font-mono text-xs font-semibold">
                {{ inv.invoiceNumber }}
                @if (inv.hasUnknownCost) {
                  <span class="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Unknown Cost</span>
                }
              </td>
              <td class="font-mono text-xs">{{ inv.ticketNumber || '—' }}</td>
              <td>
                <div class="font-medium">{{ inv.customerName }}</div>
                <div class="text-xs text-muted-color font-mono">{{ inv.customerPhone }}</div>
              </td>
              <td class="font-mono text-xs font-semibold">₹{{ inv.grandTotal | number:'1.2-2' }}</td>
              <td class="font-mono text-xs text-emerald-600">₹{{ inv.paidAmount | number:'1.2-2' }}</td>
              <td class="font-mono text-xs font-bold" [ngClass]="inv.dueAmount > 0 ? 'text-orange-600' : 'text-muted-color'">
                ₹{{ inv.dueAmount | number:'1.2-2' }}
              </td>
              <td>
                <p-tag
                  [value]="inv.invoiceStatus"
                  [severity]="inv.invoiceStatus === 'Paid' ? 'success' : inv.invoiceStatus === 'Draft' ? 'warn' : inv.invoiceStatus === 'Cancelled' ? 'danger' : 'info'"
                  [rounded]="true"
                />
              </td>
              <td class="text-right">
                <div class="flex justify-end gap-1.5">
                  <p-button icon="pi pi-eye" [text]="true" [rounded]="true" size="small" ariaLabel="View invoice" (click)="openDetail(inv.id)" />
                  @if (inv.invoiceStatus === 'Draft') {
                    <p-button label="Issue" size="small" severity="info" (click)="issue(inv)" [disabled]="submitting()" />
                  }
                  @if (authService.isAdmin() && inv.invoiceStatus !== 'Draft' && inv.invoiceStatus !== 'Cancelled' && inv.dueAmount > 0) {
                    <p-button label="Settle" size="small" severity="success" (click)="openSettleDialog(inv)" />
                  }
                  @if (inv.invoiceStatus !== 'Draft') {
                    <p-button icon="pi pi-file-pdf" [text]="true" [rounded]="true" size="small" ariaLabel="Download A4 PDF" (click)="downloadPdf(inv)" />
                  }
                </div>
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr>
              <td colspan="8" class="text-center p-8 text-muted-color">No invoices found.</td>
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

      <!-- Create Draft Invoice Dialog -->
      <p-dialog
        header="New Draft Invoice"
        [(visible)]="createDialogVisible"
        [modal]="true"
        [style]="{ width: 'min(96vw, 56rem)', maxHeight: '90dvh' }"
        contentStyleClass="overflow-y-auto"
      >
        <div class="flex flex-col gap-4 pt-2">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="flex flex-col gap-1.5">
              <label for="inv-ticket-id" class="text-sm font-medium">Ticket ID (UUID) *</label>
              <input id="inv-ticket-id" type="text" pInputText [(ngModel)]="draftTicketId" (ngModelChange)="onDraftTicketIdChange($event)" placeholder="Paste Ticket UUID" />
            </div>
            <div class="flex flex-col gap-1.5">
              <label for="inv-tax-mode" class="text-sm font-medium">Tax Mode</label>
              <p-select inputId="inv-tax-mode" [options]="taxModeOptions" [(ngModel)]="draftTaxMode" optionLabel="label" optionValue="value" appendTo="body" />
            </div>
          </div>

          @if (authoritativeTicketParts().length > 0) {
            <div class="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 space-y-2">
              <div class="text-xs font-semibold uppercase tracking-wide text-orange-600">
                Authoritative Ticket Parts (Auto-Populated on Draft Save)
              </div>
              @for (tp of authoritativeTicketParts(); track tp.id) {
                <div class="flex items-center justify-between text-xs">
                  <span>{{ tp.productName }} (Qty: {{ tp.consumedQuantity + tp.reservedQuantity }}, Used: {{ tp.consumedQuantity }}, Reserved: {{ tp.reservedQuantity }})</span>
                  <span class="font-mono">₹{{ tp.unitPrice | number:'1.2-2' }} + {{ tp.gstRate }}% GST</span>
                </div>
              }
            </div>
          }

          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold">Line Items</h3>
            <p-button label="Add Line" icon="pi pi-plus" size="small" [outlined]="true" (click)="addDraftLine()" />
          </div>

          @for (line of draftLines; track $index) {
            <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div class="md:col-span-2 flex flex-col gap-1">
                <label class="text-xs font-medium">Type</label>
                <p-select [options]="itemTypeOptions" [(ngModel)]="line.itemType" optionLabel="label" optionValue="value" appendTo="body" />
              </div>
              <div class="md:col-span-3 flex flex-col gap-1">
                <label class="text-xs font-medium">Description *</label>
                <input type="text" pInputText [(ngModel)]="line.description" placeholder="Service or part name" />
              </div>
              @if (line.itemType === 'Part') {
                <div class="md:col-span-2 flex flex-col gap-1">
                  <label class="text-xs font-medium">Part SKU</label>
                  <p-select [options]="parts()" [(ngModel)]="line.productId" optionLabel="name" optionValue="id" [filter]="true" appendTo="body" placeholder="Select part" />
                </div>
              }
              <div class="md:col-span-1 flex flex-col gap-1">
                <label class="text-xs font-medium">Qty</label>
                <p-inputNumber [(ngModel)]="line.quantity" [min]="1" />
              </div>
              <div class="md:col-span-2 flex flex-col gap-1">
                <label class="text-xs font-medium">Unit Price</label>
                <p-inputNumber [(ngModel)]="line.unitPrice" [min]="0" [minFractionDigits]="2" [maxFractionDigits]="2" [disabled]="!authService.canApplyDiscounts()" />
              </div>
              <div class="md:col-span-1 flex flex-col gap-1">
                <label class="text-xs font-medium">Disc</label>
                <p-inputNumber [(ngModel)]="line.discountAmount" [min]="0" [minFractionDigits]="2" [maxFractionDigits]="2" [disabled]="!authService.canApplyDiscounts()" />
              </div>
              <div class="md:col-span-1 flex flex-col gap-1">
                <label class="text-xs font-medium">GST %</label>
                <p-inputNumber [(ngModel)]="line.gstRate" [min]="0" [max]="100" [maxFractionDigits]="2" />
              </div>
              <div class="md:col-span-10 text-xs font-mono text-muted-color">
                Taxable: ₹{{ getLinePreview(line).taxableValue | number:'1.2-2' }} |
                Tax: ₹{{ getLinePreview(line).taxAmount | number:'1.2-2' }} |
                Total: ₹{{ getLinePreview(line).totalAmount | number:'1.2-2' }}
              </div>
              <div class="md:col-span-2 flex justify-end">
                @if (draftLines.length > 1) {
                  <p-button icon="pi pi-trash" severity="danger" [text]="true" size="small" (click)="removeDraftLine($index)" />
                }
              </div>
            </div>
          }
        </div>
        <ng-template #footer>
          <div class="flex justify-end gap-2">
            <p-button label="Cancel" severity="secondary" [text]="true" (click)="createDialogVisible = false" />
            <p-button [label]="submitting() ? 'Saving...' : 'Save Draft'" [disabled]="submitting() || !draftTicketId.trim()" (click)="saveDraft()" />
          </div>
        </ng-template>
      </p-dialog>

      <!-- Record Ticket Advance Dialog -->
      <p-dialog header="Record Ticket Advance" [(visible)]="advanceDialogVisible" [modal]="true" [style]="{ width: 'min(95vw, 30rem)', maxHeight: '90dvh' }">
        <div class="flex flex-col gap-3 pt-2">
          <div class="flex flex-col gap-1.5">
            <label for="adv-ticket-id" class="text-sm font-medium">Ticket ID (UUID) *</label>
            <input id="adv-ticket-id" type="text" pInputText [(ngModel)]="advTicketId" placeholder="Ticket UUID" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="adv-method" class="text-sm font-medium">Payment Method</label>
            <p-select inputId="adv-method" [options]="paymentMethodOptions" [(ngModel)]="advMethod" optionLabel="label" optionValue="value" appendTo="body" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="adv-amount" class="text-sm font-medium">Amount (INR) *</label>
            <p-inputNumber inputId="adv-amount" [(ngModel)]="advAmount" [min]="1" [minFractionDigits]="2" [maxFractionDigits]="2" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="adv-ref" class="text-sm font-medium">Reference</label>
            <input id="adv-ref" type="text" pInputText [(ngModel)]="advRef" placeholder="UPI UTR / Cash receipt" />
          </div>
        </div>
        <ng-template #footer>
          <div class="flex justify-end gap-2">
            <p-button label="Cancel" severity="secondary" [text]="true" (click)="advanceDialogVisible = false" />
            <p-button [label]="submitting() ? 'Saving...' : 'Record Advance'" [disabled]="submitting() || !advTicketId.trim() || advAmount <= 0" (click)="saveAdvance()" />
          </div>
        </ng-template>
      </p-dialog>

      <!-- Full Settlement Dialog -->
      <p-dialog header="Collect Full Settlement" [(visible)]="settleDialogVisible" [modal]="true" [style]="{ width: 'min(95vw, 30rem)', maxHeight: '90dvh' }">
        @if (selectedInvoice(); as inv) {
          <div class="flex flex-col gap-3 pt-2">
            <div class="p-3 rounded-lg bg-surface-50 dark:bg-surface-800 text-sm">
              <div><strong>{{ inv.invoiceNumber }}</strong> — {{ inv.customerName }}</div>
              <div class="font-mono mt-1">Remaining Balance Due: <strong>₹{{ inv.dueAmount | number:'1.2-2' }}</strong></div>
            </div>
            <div class="flex flex-col gap-1.5">
              <label for="settle-method" class="text-sm font-medium">Payment Method</label>
              <p-select inputId="settle-method" [options]="paymentMethodOptions" [(ngModel)]="settleMethod" optionLabel="label" optionValue="value" appendTo="body" />
            </div>
            <div class="flex flex-col gap-1.5">
              <label for="settle-ref" class="text-sm font-medium">Reference</label>
              <input id="settle-ref" type="text" pInputText [(ngModel)]="settleRef" placeholder="UPI UTR / Cash receipt" />
            </div>
          </div>
        }
        <ng-template #footer>
          <div class="flex justify-end gap-2">
            <p-button label="Cancel" severity="secondary" [text]="true" (click)="settleDialogVisible = false" />
            <p-button [label]="submitting() ? 'Settling...' : 'Confirm Full Payment'" severity="success" [disabled]="submitting()" (click)="confirmSettle()" />
          </div>
        </ng-template>
      </p-dialog>

      <!-- Invoice Detail & Print/Share Dialog -->
      <p-dialog header="Invoice Details" [(visible)]="detailDialogVisible" [modal]="true" [style]="{ width: 'min(96vw, 52rem)', maxHeight: '90dvh' }" contentStyleClass="overflow-y-auto">
        @if (detail(); as d) {
          <div class="flex flex-col gap-4 text-sm">
            @if (d.hasUnknownCost) {
              <div class="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 text-amber-800 text-xs">
                <strong>Unknown Cost Warning:</strong> One or more parts on this invoice had unknown historical valuation. Authoritative profit reporting is blocked.
              </div>
            }
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 rounded-lg bg-surface-50 dark:bg-surface-800">
              <div><div class="text-xs text-muted-color">Invoice #</div><div class="font-mono font-semibold">{{ d.invoiceNumber }}</div></div>
              <div><div class="text-xs text-muted-color">Customer</div><div class="font-semibold">{{ d.customerName }}</div></div>
              <div><div class="text-xs text-muted-color">Bicycle</div><div>{{ d.bicycleSnapshot || '—' }}</div></div>
              <div><div class="text-xs text-muted-color">Grand Total</div><div class="font-mono font-bold">₹{{ d.grandTotal | number:'1.2-2' }}</div></div>
            </div>
            <p-table [value]="d.items" styleClass="p-datatable-sm">
              <ng-template #header>
                <tr><th>Type</th><th>Description</th><th>Qty</th><th>Rate</th><th>Tax</th><th>Total</th></tr>
              </ng-template>
              <ng-template #body let-item>
                <tr>
                  <td>{{ item.itemType }}</td>
                  <td>{{ item.description }}</td>
                  <td class="font-mono">{{ item.quantity }}</td>
                  <td class="font-mono">₹{{ item.unitPrice | number:'1.2-2' }}</td>
                  <td class="font-mono">₹{{ item.taxAmount | number:'1.2-2' }}</td>
                  <td class="font-mono font-semibold">₹{{ item.totalAmount | number:'1.2-2' }}</td>
                </tr>
              </ng-template>
            </p-table>
            <div class="flex flex-wrap gap-2 justify-end">
              <p-button label="A4 PDF" icon="pi pi-file-pdf" [outlined]="true" size="small" (click)="downloadPdf(d)" />
              <p-button label="Thermal 80mm" icon="pi pi-print" [outlined]="true" size="small" (click)="downloadReceipt(d)" />
              <p-button label="Share WhatsApp" icon="pi pi-whatsapp" severity="success" [outlined]="true" size="small" (click)="shareWhatsApp(d)" />
            </div>
          </div>
        }
      </p-dialog>
    </div>
  `,
})
export class PaymentsListComponent implements OnInit {
  authService = inject(AuthService);
  private billingService = inject(BillingService);
  private miscService = inject(MiscService);
  private ticketService = inject(TicketService);
  private notify = inject(AppNotificationService);
  authoritativeTicketParts = signal<TicketPartDto[]>([]);

  invoices = signal<InvoiceListItemDto[]>([]);
  totalCount = signal(0);
  page = signal(1);
  pageSize = signal(20);
  loading = signal(false);
  submitting = signal(false);
  errorMessage = signal<string | null>(null);
  parts = signal<MiscLookupItem[]>([]);

  searchTerm = '';
  selectedStatus: string | null = null;
  statusOptions = [
    { label: 'All Statuses', value: null },
    { label: 'Draft', value: 'Draft' },
    { label: 'Issued', value: 'Issued' },
    { label: 'PartiallyPaid', value: 'PartiallyPaid' },
    { label: 'Paid', value: 'Paid' },
  ];

  taxModeOptions: { label: string; value: InvoiceTaxMode }[] = [
    { label: 'Exclusive', value: 'Exclusive' },
    { label: 'Inclusive', value: 'Inclusive' },
  ];
  itemTypeOptions: { label: string; value: InvoiceItemType }[] = [
    { label: 'Service', value: 'Service' },
    { label: 'Part', value: 'Part' },
    { label: 'Fee', value: 'Fee' },
    { label: 'Other', value: 'Other' },
  ];
  paymentMethodOptions: { label: string; value: BillingPaymentMethod }[] = [
    { label: 'Cash', value: 'Cash' },
    { label: 'UPI', value: 'UPI' },
  ];

  createDialogVisible = false;
  draftTicketId = '';
  draftTaxMode: InvoiceTaxMode = 'Exclusive';
  draftLines: InvoiceItemInput[] = [this.emptyLine()];

  advanceDialogVisible = false;
  advTicketId = '';
  advMethod: BillingPaymentMethod = 'Cash';
  advAmount = 0;
  advRef = '';

  settleDialogVisible = false;
  selectedInvoice = signal<InvoiceListItemDto | null>(null);
  settleMethod: BillingPaymentMethod = 'Cash';
  settleRef = '';

  detailDialogVisible = false;
  detail = signal<InvoiceDetailDto | null>(null);

  ngOnInit(): void {
    this.loadInvoices();
    this.miscService.getParts().subscribe({ next: (p) => this.parts.set(p) });
  }

  emptyLine(): InvoiceItemInput {
    return { itemType: 'Service', description: '', quantity: 1, unitPrice: 0, discountAmount: 0, gstRate: 18 };
  }

  loadInvoices(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.billingService
      .getInvoicesPaged({ page: this.page(), pageSize: this.pageSize(), search: this.searchTerm, status: this.selectedStatus ?? undefined })
      .subscribe({
        next: (res) => {
          this.invoices.set(res.items);
          this.totalCount.set(res.totalCount);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Failed to load invoices.');
          this.loading.set(false);
        },
      });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadInvoices();
  }

  onPageChange(event: { page?: number; rows?: number }): void {
    this.page.set((event.page ?? 0) + 1);
    this.pageSize.set(event.rows ?? 20);
    this.loadInvoices();
  }

  openCreateDialog(): void {
    this.draftTicketId = '';
    this.draftTaxMode = 'Exclusive';
    this.draftLines = [this.emptyLine()];
    this.authoritativeTicketParts.set([]);
    this.createDialogVisible = true;
  }

  onDraftTicketIdChange(val: string): void {
    const trimmed = (val || '').trim();
    if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(trimmed)) {
      this.authoritativeTicketParts.set([]);
      return;
    }
    this.ticketService.getTicketParts(trimmed).subscribe({
      next: (res) => this.authoritativeTicketParts.set((res.parts || []).filter((p) => p.consumedQuantity + p.reservedQuantity > 0)),
      error: () => this.authoritativeTicketParts.set([]),
    });
  }

  addDraftLine(): void {
    this.draftLines.push(this.emptyLine());
  }

  removeDraftLine(i: number): void {
    if (this.draftLines.length > 1) this.draftLines.splice(i, 1);
  }

  getLinePreview(line: InvoiceItemInput) {
    return calculateBillingLinePreview(line.quantity, line.unitPrice, line.discountAmount, this.draftTaxMode, line.gstRate);
  }

  saveDraft(): void {
    if (this.submitting() || !this.draftTicketId.trim()) return;
    this.submitting.set(true);
    const hasTicketParts = this.authoritativeTicketParts().length > 0;
    const payloadItems = hasTicketParts
      ? this.draftLines.filter((l) => l.itemType !== 'Part' && l.description.trim().length > 0)
      : this.draftLines;
    this.billingService
      .createInvoice({ ticketId: this.draftTicketId.trim(), taxMode: this.draftTaxMode, items: payloadItems })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.createDialogVisible = false;
          this.notify.showSuccess('Success', 'Draft invoice created.');
          this.loadInvoices();
        },
        error: (err) => {
          this.submitting.set(false);
          this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to create draft.');
        },
      });
  }

  issue(inv: InvoiceListItemDto): void {
    if (this.submitting()) return;
    this.submitting.set(true);
    this.billingService.issueInvoice(inv.id, `ui-issue-${inv.id}-${Date.now()}`).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.notify.showSuccess('Success', `Issued invoice ${res.invoiceNumber}.`);
        this.loadInvoices();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to issue invoice.');
      },
    });
  }

  openAdvanceDialog(): void {
    this.advTicketId = '';
    this.advMethod = 'Cash';
    this.advAmount = 0;
    this.advRef = '';
    this.advanceDialogVisible = true;
  }

  saveAdvance(): void {
    if (this.submitting() || !this.advTicketId.trim() || this.advAmount <= 0) return;
    this.submitting.set(true);
    this.billingService
      .recordTicketAdvance(this.advTicketId.trim(), {
        paymentMethod: this.advMethod,
        amount: this.advAmount,
        paymentReference: this.advRef.trim() || null,
        idempotencyKey: `ui-adv-${Date.now()}`,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.advanceDialogVisible = false;
          this.notify.showSuccess('Success', 'Ticket advance recorded.');
        },
        error: (err) => {
          this.submitting.set(false);
          this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to record advance.');
        },
      });
  }

  openSettleDialog(inv: InvoiceListItemDto): void {
    this.selectedInvoice.set(inv);
    this.settleMethod = 'Cash';
    this.settleRef = '';
    this.settleDialogVisible = true;
  }

  confirmSettle(): void {
    const inv = this.selectedInvoice();
    if (!inv || this.submitting()) return;
    this.submitting.set(true);
    this.billingService
      .payInvoice(inv.id, {
        paymentMethod: this.settleMethod,
        amount: inv.dueAmount,
        transactionReference: this.settleRef.trim() || null,
        idempotencyKey: `ui-pay-${inv.id}-${Date.now()}`,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.settleDialogVisible = false;
          this.notify.showSuccess('Success', `Invoice ${inv.invoiceNumber} settled.`);
          this.loadInvoices();
        },
        error: (err) => {
          this.submitting.set(false);
          this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to settle invoice.');
        },
      });
  }

  openDetail(id: string): void {
    this.billingService.getInvoiceById(id).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.detailDialogVisible = true;
      },
      error: (err) => {
        this.notify.showError('Error', err?.error?.detail || err?.error?.message || 'Failed to load invoice.');
      },
    });
  }

  downloadPdf(inv: { id: string; invoiceNumber: string }): void {
    this.billingService.downloadInvoicePdf(inv.id).subscribe({
      next: (blob) => this.saveBlob(blob, `invoice-${inv.invoiceNumber}.pdf`),
      error: () => this.notify.showError('Error', 'Failed to download PDF.'),
    });
  }

  downloadReceipt(inv: { id: string; invoiceNumber: string }): void {
    this.billingService.downloadThermalReceipt(inv.id).subscribe({
      next: (blob) => this.saveBlob(blob, `receipt-${inv.invoiceNumber}.pdf`),
      error: () => this.notify.showError('Error', 'Failed to download thermal receipt.'),
    });
  }

  shareWhatsApp(d: InvoiceDetailDto): void {
    const msg = encodeURIComponent(
      `Invoice ${d.invoiceNumber} from ${d.serviceCenterName}: Total INR ${d.grandTotal.toFixed(2)}, Paid INR ${d.paidAmount.toFixed(2)}, Balance Due INR ${d.dueAmount.toFixed(2)}.`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
  }

  private saveBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
