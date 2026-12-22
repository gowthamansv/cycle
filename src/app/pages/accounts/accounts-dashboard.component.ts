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
import { TabsModule } from 'primeng/tabs';
import { AppNotificationService } from '../../common/services/notification.service';
import {
  AccountsDashboardDto,
  AccountsFilterParams,
  BalanceSheetDto,
  CashFlowDto,
  ExpenseCategoryDto,
  ExpenseItemDto,
  ProfitLossDto,
  TrialBalanceDto,
} from '../../models/api.models';
import { AccountsService } from '../../services/accounts.service';

@Component({
  selector: 'app-accounts-dashboard',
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
    TabsModule,
  ],
  template: `
    <div class="flex flex-col gap-5">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">Accounts, Finance & GST</h1>
          <p class="text-sm text-muted-color mt-1">Double-entry ledger reports, operating expenses, provisional GST tracking, and XLSX/PDF exports.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <p-button label="Record Expense" icon="pi pi-plus" (click)="openExpenseDialog()" />
          <p-button label="Export XLSX" icon="pi pi-file-excel" [outlined]="true" severity="success" (click)="downloadExport('xlsx')" />
          <p-button label="Export PDF" icon="pi pi-file-pdf" [outlined]="true" severity="secondary" (click)="downloadExport('pdf')" />
        </div>
      </div>

      <!-- Filters -->
      <div class="bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-wrap gap-3 items-end">
        <div class="flex flex-col gap-1">
          <label for="acc-period" class="text-xs font-medium">Period</label>
          <p-select
            inputId="acc-period"
            [options]="periodOptions"
            [(ngModel)]="selectedPeriod"
            (ngModelChange)="onFilterChange()"
            optionLabel="label"
            optionValue="value"
            appendTo="body"
            styleClass="w-44"
          />
        </div>
        @if (selectedPeriod === 'custom') {
          <div class="flex flex-col gap-1">
            <label for="acc-from" class="text-xs font-medium">From (IST)</label>
            <input id="acc-from" type="date" pInputText [(ngModel)]="fromDate" (ngModelChange)="onFilterChange()" />
          </div>
          <div class="flex flex-col gap-1">
            <label for="acc-to" class="text-xs font-medium">To (IST)</label>
            <input id="acc-to" type="date" pInputText [(ngModel)]="toDate" (ngModelChange)="onFilterChange()" />
          </div>
        }
      </div>

      @if (dashboard(); as d) {
        <!-- Completeness Warnings -->
        @if (d.completeness.warnings.length > 0) {
          <div class="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex flex-col gap-1">
            <div class="font-bold text-sm">Completeness & Basis Notices</div>
            @for (w of d.completeness.warnings; track w) {
              <div>• {{ w }}</div>
            }
          </div>
        }

        <!-- KPI Cards -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Recorded Sales (Excl. Tax)</div>
            <div class="text-xl font-bold font-mono mt-1">₹{{ d.recordedSalesExclTax | number:'1.2-2' }}</div>
          </div>
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Posted Purchases</div>
            <div class="text-xl font-bold font-mono mt-1">₹{{ d.recordedPurchases | number:'1.2-2' }}</div>
          </div>
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Recorded Expenses</div>
            <div class="text-xl font-bold font-mono mt-1">₹{{ d.recordedExpenses | number:'1.2-2' }}</div>
          </div>
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Known Stock Value</div>
            <div class="text-xl font-bold font-mono mt-1">
              {{ d.knownStockValue !== null && d.knownStockValue !== undefined ? ('₹' + (d.knownStockValue | number:'1.2-2')) : 'Unavailable (Unknown Cost)' }}
            </div>
          </div>
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Outstanding Receivable</div>
            <div class="text-xl font-bold font-mono mt-1">₹{{ d.outstandingReceivable | number:'1.2-2' }}</div>
          </div>
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Input / Output Tax (Provisional)</div>
            <div class="text-sm font-bold font-mono mt-1">In: ₹{{ d.inputTaxRecorded | number:'1.2-2' }} | Out: ₹{{ d.outputTaxProvisional | number:'1.2-2' }}</div>
          </div>
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Gross Recorded Profit</div>
            <div class="text-xl font-bold font-mono mt-1">
              {{ d.grossRecordedProfit !== null && d.grossRecordedProfit !== undefined ? ('₹' + (d.grossRecordedProfit | number:'1.2-2')) : 'Blocked' }}
            </div>
          </div>
          <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
            <div class="text-xs text-muted-color">Net Recorded Profit</div>
            <div class="text-xl font-bold font-mono mt-1">
              {{ d.netRecordedProfit !== null && d.netRecordedProfit !== undefined ? ('₹' + (d.netRecordedProfit | number:'1.2-2')) : 'Blocked' }}
            </div>
          </div>
        </div>
      }

      <!-- On-Demand Report Tabs -->
      <div class="card p-4 shadow-sm border border-surface-200 dark:border-surface-700">
        <p-tabs [value]="activeTab()" (valueChange)="onTabChange($event)">
          <p-tablist>
            <p-tab value="trial-balance">Trial Balance</p-tab>
            <p-tab value="profit-loss">Profit & Loss</p-tab>
            <p-tab value="balance-sheet">Balance Sheet</p-tab>
            <p-tab value="cash-flow">Cash Flow</p-tab>
            <p-tab value="ledger">General Ledger</p-tab>
            <p-tab value="purchase-register">Purchase Register</p-tab>
            <p-tab value="sales-register">Sales Register</p-tab>
            <p-tab value="stock-valuation">Stock Valuation</p-tab>
            <p-tab value="product-profitability">Product Profitability</p-tab>
            <p-tab value="dues">Customer & Supplier Dues</p-tab>
            <p-tab value="gst">GST Summary</p-tab>
            <p-tab value="expenses">Expenses</p-tab>
          </p-tablist>

          <p-tabpanels>
            <p-tabpanel value="trial-balance">
              @if (trialBalance(); as tb) {
                <div class="mb-2 text-xs font-mono">
                  Balanced: <strong>{{ tb.isBalanced ? 'YES' : 'NO' }}</strong> |
                  Total Dr: ₹{{ tb.totalClosingDebit | number:'1.2-2' }} |
                  Total Cr: ₹{{ tb.totalClosingCredit | number:'1.2-2' }}
                </div>
                <p-table [value]="tb.rows" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Code</th><th>Account</th><th>Type</th><th>Period Dr</th><th>Period Cr</th><th>Closing Dr</th><th>Closing Cr</th></tr>
                  </ng-template>
                  <ng-template #body let-r>
                    <tr>
                      <td class="font-mono text-xs">{{ r.code }}</td>
                      <td>{{ r.name }}</td>
                      <td class="text-xs">{{ r.accountType }}</td>
                      <td class="font-mono text-xs">₹{{ r.periodDebit | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs">₹{{ r.periodCredit | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs">₹{{ r.closingDebit | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs">₹{{ r.closingCredit | number:'1.2-2' }}</td>
                    </tr>
                  </ng-template>
                </p-table>
              }
            </p-tabpanel>

            <p-tabpanel value="profit-loss">
              @if (profitLoss(); as pl) {
                <div class="flex flex-col gap-2 text-sm max-w-xl">
                  <div class="flex justify-between"><span>Service Revenue</span><span class="font-mono">₹{{ pl.serviceRevenue | number:'1.2-2' }}</span></div>
                  <div class="flex justify-between"><span>Parts Revenue</span><span class="font-mono">₹{{ pl.partsRevenue | number:'1.2-2' }}</span></div>
                  <div class="flex justify-between font-bold border-t pt-1"><span>Total Revenue</span><span class="font-mono">₹{{ pl.totalRevenue | number:'1.2-2' }}</span></div>
                  <div class="flex justify-between"><span>COGS</span><span class="font-mono">{{ pl.recordedCogs !== null && pl.recordedCogs !== undefined ? ('₹' + (pl.recordedCogs | number:'1.2-2')) : 'Blocked (Unknown Cost)' }}</span></div>
                  <div class="flex justify-between font-bold border-t pt-1"><span>Gross Profit</span><span class="font-mono">{{ pl.grossProfit !== null && pl.grossProfit !== undefined ? ('₹' + (pl.grossProfit | number:'1.2-2')) : 'Blocked' }}</span></div>
                  <div class="flex justify-between"><span>Operating Expenses</span><span class="font-mono">₹{{ pl.totalOperatingExpenses | number:'1.2-2' }}</span></div>
                  <div class="flex justify-between font-bold text-base border-t pt-2"><span>Net Recorded Profit</span><span class="font-mono">{{ pl.netProfit !== null && pl.netProfit !== undefined ? ('₹' + (pl.netProfit | number:'1.2-2')) : 'Blocked' }}</span></div>
                </div>
              }
            </p-tabpanel>

            <p-tabpanel value="balance-sheet">
              @if (balanceSheet(); as bs) {
                <div class="text-xs text-muted-color mb-3">{{ bs.basisCaveat }} | Balanced: <strong>{{ bs.isBalanced ? 'YES' : 'NO' }}</strong></div>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <h4 class="font-bold mb-2">Assets (₹{{ bs.totalAssets | number:'1.2-2' }})</h4>
                    @for (a of bs.assets; track a.code) {
                      <div class="flex justify-between py-1 border-b border-surface-100 dark:border-surface-800"><span>{{ a.name }}</span><span class="font-mono">₹{{ a.amount | number:'1.2-2' }}</span></div>
                    }
                  </div>
                  <div>
                    <h4 class="font-bold mb-2">Liabilities (₹{{ bs.totalLiabilities | number:'1.2-2' }})</h4>
                    @for (l of bs.liabilities; track l.code) {
                      <div class="flex justify-between py-1 border-b border-surface-100 dark:border-surface-800"><span>{{ l.name }}</span><span class="font-mono">₹{{ l.amount | number:'1.2-2' }}</span></div>
                    }
                  </div>
                  <div>
                    <h4 class="font-bold mb-2">Equity (₹{{ bs.totalEquity | number:'1.2-2' }})</h4>
                    @for (e of bs.equity; track e.code) {
                      <div class="flex justify-between py-1 border-b border-surface-100 dark:border-surface-800"><span>{{ e.name }}</span><span class="font-mono">₹{{ e.amount | number:'1.2-2' }}</span></div>
                    }
                  </div>
                </div>
              }
            </p-tabpanel>

            <p-tabpanel value="cash-flow">
              @if (cashFlow(); as cf) {
                <div class="mb-2 text-xs font-mono">
                  Opening Cash/UPI: ₹{{ cf.openingCashAndUpi | number:'1.2-2' }} |
                  Net Movement: ₹{{ cf.netMovement | number:'1.2-2' }} |
                  Closing Cash/UPI: ₹{{ cf.closingCashAndUpi | number:'1.2-2' }}
                </div>
                <p-table [value]="cf.movements" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Category</th><th>Description</th><th>Inflow</th><th>Outflow</th></tr>
                  </ng-template>
                  <ng-template #body let-m>
                    <tr>
                      <td>{{ m.category }}</td>
                      <td>{{ m.description }}</td>
                      <td class="font-mono text-xs text-emerald-600">₹{{ m.inflow | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs text-red-600">₹{{ m.outflow | number:'1.2-2' }}</td>
                    </tr>
                  </ng-template>
                </p-table>
              }
            </p-tabpanel>

            <p-tabpanel value="gst">
              @if (gstSummary(); as g) {
                <div class="text-xs text-amber-700 dark:text-amber-300 mb-3">{{ g.disclaimer }}</div>
                <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div class="p-3 rounded bg-surface-50 dark:bg-surface-800"><div class="text-xs text-muted-color">Eligible Input Tax</div><div class="font-mono font-bold">₹{{ g.eligibleInputTax | number:'1.2-2' }}</div></div>
                  <div class="p-3 rounded bg-surface-50 dark:bg-surface-800"><div class="text-xs text-muted-color">Ineligible Input Tax</div><div class="font-mono font-bold">₹{{ g.ineligibleInputTax | number:'1.2-2' }}</div></div>
                  <div class="p-3 rounded bg-surface-50 dark:bg-surface-800"><div class="text-xs text-muted-color">Unknown Input Tax</div><div class="font-mono font-bold">₹{{ g.unknownInputTax | number:'1.2-2' }}</div></div>
                  <div class="p-3 rounded bg-surface-50 dark:bg-surface-800"><div class="text-xs text-muted-color">Output Tax (Provisional)</div><div class="font-mono font-bold">₹{{ g.totalOutputTaxProvisional | number:'1.2-2' }}</div></div>
                </div>
              }
            </p-tabpanel>

            <p-tabpanel value="expenses">
              <p-table [value]="expenses()" responsiveLayout="scroll" styleClass="p-datatable-sm">
                <ng-template #header>
                  <tr><th>Expense #</th><th>Date</th><th>Category</th><th>Description</th><th>Method</th><th>Amount</th></tr>
                </ng-template>
                <ng-template #body let-e>
                  <tr>
                    <td class="font-mono text-xs">{{ e.expenseNumber }}</td>
                    <td class="text-xs">{{ e.expenseDate }}</td>
                    <td>{{ e.categoryName }}</td>
                    <td>{{ e.description }}</td>
                    <td>{{ e.paymentMethod }}</td>
                    <td class="font-mono text-xs font-semibold">₹{{ e.amount | number:'1.2-2' }}</td>
                  </tr>
                </ng-template>
                <ng-template #emptymessage>
                  <tr><td colspan="6" class="text-center p-6 text-muted-color">No expenses recorded in this period.</td></tr>
                </ng-template>
              </p-table>
            </p-tabpanel>

            <p-tabpanel value="ledger">
              <div class="flex flex-wrap gap-2 items-end mb-3">
                <div class="flex flex-col gap-1">
                  <label for="ledger-code" class="text-xs font-medium">Filter Account Code</label>
                  <input id="ledger-code" type="text" pInputText [(ngModel)]="ledgerAccountCode" placeholder="e.g. 1010, 4000" (keyup.enter)="loadTab('ledger')" />
                </div>
                <p-button label="Apply" size="small" (click)="loadTab('ledger')" />
              </div>
              @if (ledger(); as l) {
                <div class="text-xs text-muted-color mb-2">
                  Opening: <span class="font-mono font-semibold">₹{{ l.openingBalance | number:'1.2-2' }}</span> |
                  Closing: <span class="font-mono font-semibold">₹{{ l.closingBalance | number:'1.2-2' }}</span> |
                  Entries: {{ l.totalCount }}
                </div>
                <p-table [value]="l.items" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Entry #</th><th>Date</th><th>Account</th><th>Source</th><th>Debit</th><th>Credit</th><th>Balance</th></tr>
                  </ng-template>
                  <ng-template #body let-row>
                    <tr>
                      <td class="font-mono text-xs">{{ row.entryNumber }}</td>
                      <td class="text-xs">{{ row.entryDate }}</td>
                      <td class="text-xs">{{ row.accountCode }} — {{ row.accountName }}</td>
                      <td class="text-xs">{{ row.sourceType }}</td>
                      <td class="font-mono text-xs">₹{{ row.debitAmount | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs">₹{{ row.creditAmount | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs font-semibold">₹{{ row.runningBalance | number:'1.2-2' }}</td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage>
                    <tr><td colspan="7" class="text-center p-6 text-muted-color">No ledger entries in this period.</td></tr>
                  </ng-template>
                </p-table>
              }
            </p-tabpanel>

            <p-tabpanel value="purchase-register">
              @if (purchaseRegister(); as pr) {
                <p-table [value]="pr.items" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Purchase #</th><th>Date</th><th>Supplier</th><th>Base</th><th>Tax</th><th>Total</th><th>Status</th></tr>
                  </ng-template>
                  <ng-template #body let-row>
                    <tr>
                      <td class="font-mono text-xs">{{ row.purchasenumber ?? row.purchaseNumber }}</td>
                      <td class="text-xs">{{ row.purchasedate ?? row.purchaseDate }}</td>
                      <td class="text-xs">{{ row.suppliername ?? row.supplierName }}</td>
                      <td class="font-mono text-xs">₹{{ (row.subtotalbase ?? row.subTotalBase ?? 0) | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs">₹{{ (row.totaltaxamount ?? row.totalTaxAmount ?? 0) | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs font-semibold">₹{{ (row.grandtotal ?? row.grandTotal ?? 0) | number:'1.2-2' }}</td>
                      <td><p-tag [value]="row.status" severity="success" /></td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage>
                    <tr><td colspan="7" class="text-center p-6 text-muted-color">No posted purchases in this period.</td></tr>
                  </ng-template>
                </p-table>
              }
            </p-tabpanel>

            <p-tabpanel value="sales-register">
              @if (salesRegister(); as sr) {
                <p-table [value]="sr.items" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Invoice #</th><th>Issued</th><th>Customer</th><th>Taxable</th><th>Tax</th><th>Grand Total</th><th>Payment</th></tr>
                  </ng-template>
                  <ng-template #body let-row>
                    <tr>
                      <td class="font-mono text-xs">{{ row.invoicenumber ?? row.invoiceNumber }}</td>
                      <td class="text-xs">{{ (row.issuedat ?? row.issuedAt) | date:'shortDate' }}</td>
                      <td class="text-xs">{{ row.customername ?? row.customerName }}</td>
                      <td class="font-mono text-xs">₹{{ (row.taxableamount ?? row.taxableAmount ?? 0) | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs">₹{{ (row.totaltaxamount ?? row.totalTaxAmount ?? 0) | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs font-semibold">₹{{ (row.grandtotal ?? row.grandTotal ?? 0) | number:'1.2-2' }}</td>
                      <td><p-tag [value]="row.paymentstatus ?? row.paymentStatus" /></td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage>
                    <tr><td colspan="7" class="text-center p-6 text-muted-color">No issued invoices in this period.</td></tr>
                  </ng-template>
                </p-table>
              }
            </p-tabpanel>

            <p-tabpanel value="stock-valuation">
              @if (stockValuation(); as sv) {
                <div class="text-xs text-muted-color mb-2">
                  Known Stock Subtotal: <span class="font-mono font-semibold">₹{{ (sv.knownSubtotal ?? 0) | number:'1.2-2' }}</span> |
                  Unknown-Cost Items: <span class="font-mono font-semibold">{{ sv.unknownItems?.length ?? 0 }}</span>
                </div>
                <p-table [value]="sv.knownItems ?? []" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Part</th><th>SKU</th><th>Center</th><th>Qty</th><th>Avg Unit Cost</th><th>Total Value</th><th>Status</th></tr>
                  </ng-template>
                  <ng-template #body let-row>
                    <tr>
                      <td class="text-xs">{{ row.partname ?? row.partName }}</td>
                      <td class="font-mono text-xs">{{ row.sku || '—' }}</td>
                      <td class="text-xs">{{ row.servicecentername ?? row.serviceCenterName }}</td>
                      <td class="font-mono text-xs">{{ row.quantityonhand ?? row.quantityOnHand }}</td>
                      <td class="font-mono text-xs">₹{{ (row.averageunitcost ?? row.averageUnitCost ?? 0) | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs font-semibold">₹{{ (row.totalinventoryvalue ?? row.totalInventoryValue ?? 0) | number:'1.2-2' }}</td>
                      <td><p-tag [value]="row.valuationstatus ?? row.valuationStatus" severity="info" /></td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage>
                    <tr><td colspan="7" class="text-center p-6 text-muted-color">No valued inventory rows.</td></tr>
                  </ng-template>
                </p-table>
              }
            </p-tabpanel>

            <p-tabpanel value="product-profitability">
              @if (productProfitability(); as pp) {
                <p-table [value]="pp.items ?? []" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Part</th><th>Qty Sold</th><th>Net Revenue</th><th>COGS</th><th>Gross Margin</th><th>Status</th></tr>
                  </ng-template>
                  <ng-template #body let-row>
                    <tr>
                      <td class="text-xs">{{ row.partName }}</td>
                      <td class="font-mono text-xs">{{ row.quantitySold }}</td>
                      <td class="font-mono text-xs">₹{{ row.netRevenue | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs">{{ row.cogs !== null && row.cogs !== undefined ? ('₹' + (row.cogs | number:'1.2-2')) : 'Unknown' }}</td>
                      <td class="font-mono text-xs font-semibold">{{ row.grossMargin !== null && row.grossMargin !== undefined ? ('₹' + (row.grossMargin | number:'1.2-2')) : 'Blocked' }}</td>
                      <td><p-tag [value]="row.hasUnknownCost ? 'Blocked (Unknown Cost)' : 'Valued'" [severity]="row.hasUnknownCost ? 'warn' : 'success'" /></td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage>
                    <tr><td colspan="6" class="text-center p-6 text-muted-color">No part sales in this period.</td></tr>
                  </ng-template>
                </p-table>
              }
            </p-tabpanel>

            <p-tabpanel value="dues">
              @if (dues(); as dv) {
                <div class="text-xs text-muted-color mb-3">{{ dv.supplierPolicyNote }}</div>
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <div class="font-semibold text-sm mb-2">Customer Due Invoices</div>
                    <p-table [value]="dv.dueInvoices" responsiveLayout="scroll" styleClass="p-datatable-sm">
                      <ng-template #header><tr><th>Invoice #</th><th>Customer</th><th>Due</th></tr></ng-template>
                      <ng-template #body let-row>
                        <tr>
                          <td class="font-mono text-xs">{{ row.invoicenumber ?? row.invoiceNumber }}</td>
                          <td class="text-xs">{{ row.customername ?? row.customerName }}</td>
                          <td class="font-mono text-xs font-semibold">₹{{ (row.dueamount ?? row.dueAmount ?? 0) | number:'1.2-2' }}</td>
                        </tr>
                      </ng-template>
                      <ng-template #emptymessage><tr><td colspan="3" class="text-center p-4 text-muted-color">No customer dues.</td></tr></ng-template>
                    </p-table>
                  </div>
                  <div>
                    <div class="font-semibold text-sm mb-2">Unapplied Customer Advances</div>
                    <p-table [value]="dv.unappliedAdvances" responsiveLayout="scroll" styleClass="p-datatable-sm">
                      <ng-template #header><tr><th>Ticket #</th><th>Method</th><th>Amount</th></tr></ng-template>
                      <ng-template #body let-row>
                        <tr>
                          <td class="font-mono text-xs">{{ row.ticketnumber ?? row.ticketNumber }}</td>
                          <td class="text-xs">{{ row.paymentmethod ?? row.paymentMethod }}</td>
                          <td class="font-mono text-xs font-semibold">₹{{ (row.amount ?? 0) | number:'1.2-2' }}</td>
                        </tr>
                      </ng-template>
                      <ng-template #emptymessage><tr><td colspan="3" class="text-center p-4 text-muted-color">No unapplied advances.</td></tr></ng-template>
                    </p-table>
                  </div>
                </div>
              }
            </p-tabpanel>
          </p-tabpanels>
        </p-tabs>
      </div>

      <!-- Record Paid Expense Dialog -->
      <p-dialog header="Record Paid Expense" [(visible)]="expenseDialogVisible" [modal]="true" [style]="{ width: 'min(95vw, 30rem)', maxHeight: '90dvh' }">
        <div class="flex flex-col gap-3 pt-2">
          <div class="flex flex-col gap-1.5">
            <label for="exp-cat" class="text-sm font-medium">Category *</label>
            <p-select inputId="exp-cat" [options]="categories()" [(ngModel)]="expCategoryId" optionLabel="name" optionValue="id" appendTo="body" placeholder="Select category" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="exp-date" class="text-sm font-medium">Date</label>
            <input id="exp-date" type="date" pInputText [(ngModel)]="expDate" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="exp-desc" class="text-sm font-medium">Description *</label>
            <input id="exp-desc" type="text" pInputText [(ngModel)]="expDescription" placeholder="e.g. Monthly shop electricity" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="exp-amount" class="text-sm font-medium">Amount (INR) *</label>
            <p-inputNumber inputId="exp-amount" [(ngModel)]="expAmount" [min]="1" [minFractionDigits]="2" [maxFractionDigits]="2" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="exp-method" class="text-sm font-medium">Payment Method</label>
            <p-select inputId="exp-method" [options]="paymentMethods" [(ngModel)]="expMethod" optionLabel="label" optionValue="value" appendTo="body" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="exp-ref" class="text-sm font-medium">Reference</label>
            <input id="exp-ref" type="text" pInputText [(ngModel)]="expRef" placeholder="Optional voucher / UTR" />
          </div>
        </div>
        <ng-template #footer>
          <div class="flex justify-end gap-2">
            <p-button label="Cancel" severity="secondary" [text]="true" (click)="expenseDialogVisible = false" />
            <p-button [label]="savingExpense() ? 'Saving...' : 'Save Expense'" [disabled]="savingExpense() || !expCategoryId || !expDescription.trim() || expAmount <= 0" (click)="saveExpense()" />
          </div>
        </ng-template>
      </p-dialog>
    </div>
  `,
})
export class AccountsDashboardComponent implements OnInit {
  private accountsService = inject(AccountsService);
  private notify = inject(AppNotificationService);

  selectedPeriod: 'weekly' | 'monthly' | 'fy' | 'custom' = 'monthly';
  fromDate = new Date().toISOString().slice(0, 10);
  toDate = new Date().toISOString().slice(0, 10);
  periodOptions = [
    { label: 'Weekly (7d)', value: 'weekly' },
    { label: 'Monthly (MTD)', value: 'monthly' },
    { label: 'Financial Year (Apr-Mar)', value: 'fy' },
    { label: 'Custom Range', value: 'custom' },
  ];

  activeTab = signal<string>('trial-balance');
  dashboard = signal<AccountsDashboardDto | null>(null);
  trialBalance = signal<TrialBalanceDto | null>(null);
  profitLoss = signal<ProfitLossDto | null>(null);
  balanceSheet = signal<BalanceSheetDto | null>(null);
  cashFlow = signal<CashFlowDto | null>(null);
  gstSummary = signal<any | null>(null);
  expenses = signal<ExpenseItemDto[]>([]);
  ledger = signal<any | null>(null);
  ledgerAccountCode = '';
  purchaseRegister = signal<any | null>(null);
  salesRegister = signal<any | null>(null);
  stockValuation = signal<any | null>(null);
  productProfitability = signal<any | null>(null);
  dues = signal<{ dueInvoices: any[]; unappliedAdvances: any[]; supplierPolicyNote: string } | null>(null);
  categories = signal<ExpenseCategoryDto[]>([]);

  expenseDialogVisible = false;
  expCategoryId = '';
  expDate = new Date().toISOString().slice(0, 10);
  expDescription = '';
  expAmount = 0;
  expMethod: 'Cash' | 'UPI' = 'Cash';
  expRef = '';
  savingExpense = signal(false);

  paymentMethods = [
    { label: 'Cash', value: 'Cash' },
    { label: 'UPI', value: 'UPI' },
  ];

  ngOnInit(): void {
    this.accountsService.getExpenseCategories().subscribe({ next: (c) => this.categories.set(c) });
    this.loadDashboardAndActiveTab();
  }

  private getFilter(): AccountsFilterParams {
    return this.selectedPeriod === 'custom'
      ? { period: 'custom', fromDate: this.fromDate, toDate: this.toDate }
      : { period: this.selectedPeriod };
  }

  onFilterChange(): void {
    this.loadDashboardAndActiveTab();
  }

  onTabChange(tab: string | number | undefined): void {
    if (typeof tab === 'string') {
      this.activeTab.set(tab);
      this.loadTab(tab);
    }
  }

  loadDashboardAndActiveTab(): void {
    const f = this.getFilter();
    this.accountsService.getDashboard(f).subscribe({
      next: (d) => this.dashboard.set(d),
      error: (err) => this.notify.showError('Error', err?.error?.detail || 'Failed to load accounts dashboard.'),
    });
    this.loadTab(this.activeTab());
  }

  loadTab(tab: string): void {
    const f = this.getFilter();
    if (tab === 'trial-balance') {
      this.accountsService.getTrialBalance(f).subscribe({ next: (r) => this.trialBalance.set(r) });
    } else if (tab === 'profit-loss') {
      this.accountsService.getProfitLoss(f).subscribe({ next: (r) => this.profitLoss.set(r) });
    } else if (tab === 'balance-sheet') {
      this.accountsService.getBalanceSheet(f).subscribe({ next: (r) => this.balanceSheet.set(r) });
    } else if (tab === 'cash-flow') {
      this.accountsService.getCashFlow(f).subscribe({ next: (r) => this.cashFlow.set(r) });
    } else if (tab === 'gst') {
      this.accountsService.getGstSummary(f).subscribe({ next: (r) => this.gstSummary.set(r) });
    } else if (tab === 'expenses') {
      this.accountsService.getExpenses(f).subscribe({ next: (r) => this.expenses.set(r.items) });
    } else if (tab === 'ledger') {
      this.accountsService.getLedger({ ...f, accountCode: this.ledgerAccountCode.trim() || undefined }).subscribe({ next: (r) => this.ledger.set(r) });
    } else if (tab === 'purchase-register') {
      this.accountsService.getPurchaseRegister(f).subscribe({ next: (r) => this.purchaseRegister.set(r) });
    } else if (tab === 'sales-register') {
      this.accountsService.getSalesRegister(f).subscribe({ next: (r) => this.salesRegister.set(r) });
    } else if (tab === 'stock-valuation') {
      this.accountsService.getStockValuation(f).subscribe({ next: (r) => this.stockValuation.set(r) });
    } else if (tab === 'product-profitability') {
      this.accountsService.getProductProfitability(f).subscribe({ next: (r) => this.productProfitability.set(r) });
    } else if (tab === 'dues') {
      this.accountsService.getCustomerDues(f).subscribe({
        next: (c) => {
          this.accountsService.getSupplierDues(f).subscribe({
            next: (s) => this.dues.set({ dueInvoices: c.dueInvoices ?? [], unappliedAdvances: c.unappliedAdvances ?? [], supplierPolicyNote: s.policyNote ?? '' }),
          });
        },
      });
    }
  }

  openExpenseDialog(): void {
    this.expCategoryId = this.categories()[0]?.id ?? '';
    this.expDate = new Date().toISOString().slice(0, 10);
    this.expDescription = '';
    this.expAmount = 0;
    this.expMethod = 'Cash';
    this.expRef = '';
    this.expenseDialogVisible = true;
  }

  saveExpense(): void {
    if (this.savingExpense()) return;
    this.savingExpense.set(true);
    this.accountsService
      .createExpense({
        categoryId: this.expCategoryId,
        expenseDate: this.expDate,
        description: this.expDescription.trim(),
        amount: this.expAmount,
        paymentMethod: this.expMethod,
        paymentReference: this.expRef.trim() || null,
        idempotencyKey: `ui-exp-${Date.now()}`,
      })
      .subscribe({
        next: () => {
          this.savingExpense.set(false);
          this.expenseDialogVisible = false;
          this.notify.showSuccess('Success', 'Expense recorded and posted to ledger.');
          this.loadDashboardAndActiveTab();
        },
        error: (err) => {
          this.savingExpense.set(false);
          this.notify.showError('Error', err?.error?.detail || 'Failed to record expense.');
        },
      });
  }

  downloadExport(format: 'xlsx' | 'pdf'): void {
    const tab = this.activeTab();
    const report = tab === 'profit-loss' || tab === 'balance-sheet' || tab === 'cash-flow' ? tab : 'trial-balance';
    this.accountsService.exportReport(report, format, this.getFilter()).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${report}.${format}`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.notify.showError('Error', `Failed to export ${format.toUpperCase()}.`),
    });
  }
}
