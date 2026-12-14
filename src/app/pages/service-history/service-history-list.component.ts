import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ServiceHistoryService } from '../../services/service-history.service';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { ServiceHistoryItemDto } from '../../models/api.models';

@Component({
  selector: 'app-service-history-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    TagModule,
    ProgressSpinnerModule,
  ],
  template: `
    <div class="flex flex-col gap-6 max-w-[1600px] mx-auto pb-10">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-surface-0 dark:bg-surface-900 p-6 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-sm">
        <div>
          <div class="flex items-center gap-2 text-xs font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider mb-1">
            <i class="pi pi-history"></i> Immutable Records
          </div>
          <h1 class="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">
            Service History
          </h1>
          <p class="text-sm text-muted-color mt-1">
            Permanent completed service snapshots from <code class="font-mono text-xs bg-surface-100 dark:bg-surface-800 px-1.5 py-0.5 rounded">/api/service-history</code>.
          </p>
        </div>

        <div class="flex items-center gap-3">
          <p-button
            label="Refresh"
            icon="pi pi-refresh"
            [outlined]="true"
            severity="secondary"
            size="small"
            [loading]="isLoading()"
            (click)="loadHistory()"
          ></p-button>
        </div>
      </div>

      <!-- Filters -->
      <div class="flex flex-wrap items-center gap-3 bg-surface-0 dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-700">
        <span class="p-input-icon-left flex-1 min-w-[220px]">
          <input
            pInputText
            type="text"
            [(ngModel)]="search"
            (keyup.enter)="onSearch()"
            placeholder="Search customer, brand, model, serial, or description..."
            class="w-full text-sm"
          />
        </span>

        <p-select
          [options]="sortOptions"
          [(ngModel)]="sortBy"
          optionLabel="label"
          optionValue="value"
          (onChange)="onSearch()"
          styleClass="w-44 text-sm"
        ></p-select>

        <p-select
          [options]="directionOptions"
          [(ngModel)]="sortDirection"
          optionLabel="label"
          optionValue="value"
          (onChange)="onSearch()"
          styleClass="w-36 text-sm"
        ></p-select>

        <p-button label="Apply" icon="pi pi-search" size="small" (click)="onSearch()"></p-button>
      </div>

      <!-- Error State -->
      <div *ngIf="loadError()" class="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-center justify-between">
        <span class="text-sm text-red-700 dark:text-red-300">{{ loadError() }}</span>
        <p-button label="Retry" icon="pi pi-refresh" size="small" severity="danger" (click)="loadHistory()"></p-button>
      </div>

      <!-- Table -->
      <div class="bg-surface-0 dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-sm overflow-hidden">
        <p-table
          [value]="items()"
          [loading]="isLoading()"
          [paginator]="true"
          [rows]="pageSize"
          [totalRecords]="totalCount()"
          [lazy]="true"
          (onPage)="onPageChange($event)"
          styleClass="p-datatable-sm"
        >
          <ng-template pTemplate="header">
            <tr>
              <th>Service Date</th>
              <th>Customer</th>
              <th>Bicycle</th>
              <th>Description</th>
              <th>Technician</th>
              <th>Final Amount</th>
              <th>Status</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td class="text-xs">{{ row.serviceDate | date:'medium' }}</td>
              <td>
                <div class="font-semibold text-sm">{{ row.customerName }}</div>
                <div class="text-xs text-muted-color">
                  {{ row.customerPhone || (authService.isAdmin() ? '—' : 'Masked') }}
                </div>
              </td>
              <td>
                <div class="text-sm font-medium">
                  {{ row.cycleBrand ? (row.cycleBrand + ' ' + row.cycleModel) : row.cycleModel }}
                </div>
                <div class="text-xs text-muted-color font-mono">
                  {{ row.cycleSerialNumber || 'No Serial' }}
                </div>
              </td>
              <td class="text-xs max-w-[260px]">
                <div class="font-medium">{{ row.serviceDescription }}</div>
                <div *ngIf="row.diagnosis" class="text-muted-color mt-0.5">Diagnosis: {{ row.diagnosis }}</div>
                <div *ngIf="row.workPerformed" class="text-muted-color">Work: {{ row.workPerformed }}</div>
              </td>
              <td class="text-xs">
                <div>{{ row.technicianName || '—' }}</div>
                <div class="text-muted-color">By: {{ row.completedByName }}</div>
              </td>
              <td class="font-semibold text-sm">₹{{ row.finalAmount | number:'1.2-2' }}</td>
              <td><p-tag [value]="row.status" severity="success" styleClass="text-xs"></p-tag></td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="7" class="text-center py-10 text-sm text-muted-color">
                No completed service history records found.
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
})
export class ServiceHistoryListComponent implements OnInit {
  private historyService = inject(ServiceHistoryService);
  protected authService = inject(AuthService);
  private notificationService = inject(AppNotificationService);

  items = signal<ServiceHistoryItemDto[]>([]);
  totalCount = signal(0);
  isLoading = signal(false);
  loadError = signal<string | null>(null);

  page = 1;
  pageSize = 20;
  search = '';
  sortBy: 'serviceDate' | 'finalAmount' | 'createdAt' = 'serviceDate';
  sortDirection: 'asc' | 'desc' = 'desc';

  sortOptions = [
    { label: 'Service Date', value: 'serviceDate' },
    { label: 'Final Amount', value: 'finalAmount' },
    { label: 'Created At', value: 'createdAt' },
  ];

  directionOptions = [
    { label: 'Newest / High', value: 'desc' },
    { label: 'Oldest / Low', value: 'asc' },
  ];

  ngOnInit(): void {
    this.loadHistory();
  }

  onSearch(): void {
    this.page = 1;
    this.loadHistory();
  }

  onPageChange(event: any): void {
    const first = Number(event?.first ?? 0);
    const rows = Number(event?.rows ?? this.pageSize);
    this.pageSize = rows > 0 ? rows : 20;
    this.page = Math.floor(first / this.pageSize) + 1;
    this.loadHistory();
  }

  loadHistory(): void {
    this.isLoading.set(true);
    this.loadError.set(null);

    this.historyService
      .getServiceHistory({
        page: this.page,
        pageSize: this.pageSize,
        search: this.search.trim() || undefined,
        sortBy: this.sortBy,
        sortDirection: this.sortDirection,
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.items || []);
          this.totalCount.set(res.totalCount || 0);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.loadError.set('Unable to load service history.');
          this.notificationService.handleApiError('load service history', err);
        },
      });
  }
}
