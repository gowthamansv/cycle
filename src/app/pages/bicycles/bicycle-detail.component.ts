import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TabsModule } from 'primeng/tabs';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { Subject, catchError, forkJoin, of, switchMap, takeUntil } from 'rxjs';
import { CycleService } from '../../services/cycle.service';
import { TicketService } from '../../services/ticket.service';
import { ServiceHistoryService } from '../../services/service-history.service';
import {
  CycleServiceInfoResponse,
  ServiceHistoryItemDto,
  TicketResponseDto
} from '../../models/api.models';

@Component({
  selector: 'app-bicycle-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, TabsModule, TableModule, TagModule, ButtonModule],
  template: `
    <div *ngIf="cycleInfo(); else notFoundOrLoading" class="flex flex-col gap-6">
      <!-- Header -->
      <div class="bg-surface-0 dark:bg-surface-900 p-6 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div class="flex items-start gap-4">
          <div class="w-16 h-16 rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold text-2xl border border-orange-500/20">
            <i class="pi pi-compass text-2xl"></i>
          </div>
          <div>
            <div class="flex items-center gap-3">
              <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0">{{ cycleInfo()!.model || 'Bicycle' }}</h1>
              <p-tag value="Fleet Registered" severity="info"></p-tag>
            </div>
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-color mt-1">
              <span><i class="pi pi-id-card mr-1 text-[11px]"></i>ID: #{{ cycleInfo()!.cycleId.substring(0, 8) | uppercase }}</span>
              <span *ngIf="cycleInfo()!.serialNumber"><i class="pi pi-barcode mr-1 text-[11px]"></i>S/N: {{ cycleInfo()!.serialNumber }}</span>
              <span *ngIf="cycleInfo()!.customer?.name">
                <i class="pi pi-user mr-1 text-[11px]"></i>Owner:
                <a [routerLink]="['/customers', cycleInfo()!.customer!.id]" class="text-primary hover:underline font-medium">
                  {{ cycleInfo()!.customer!.name }}
                </a>
              </span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <p-button label="Back" icon="pi pi-arrow-left" severity="secondary" [outlined]="true" size="small" routerLink="/bicycles"></p-button>
          <p-button
            label="New Service"
            icon="pi pi-wrench"
            size="small"
            [routerLink]="['/services/new']"
            [queryParams]="{ customerId: cycleInfo()!.customer?.id, cycleId: cycleInfo()!.cycleId }"
          ></p-button>
        </div>
      </div>

      <!-- Current Service Banner if Active -->
      <div *ngIf="cycleInfo()!.currentService" class="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <i class="pi pi-spin pi-cog text-orange-600 text-2xl"></i>
          <div>
            <div class="text-xs font-semibold text-orange-700 dark:text-orange-400 uppercase tracking-wider">Active Service In Progress</div>
            <div class="text-sm font-bold text-surface-900 dark:text-surface-0">
              {{ cycleInfo()!.currentService!.description || 'Active Service Work Order' }} •
              <span class="text-orange-600 dark:text-orange-400">{{ cycleInfo()!.currentService!.status }}</span>
            </div>
          </div>
        </div>
        <div class="text-xs text-muted-color">
          Status: <strong class="text-surface-900 dark:text-surface-0">{{ cycleInfo()!.currentService!.status || 'Active' }}</strong>
        </div>
      </div>

      <!-- Details & Scoped Tickets / Lazy History -->
      <div class="card p-5 mb-0 shadow-sm border border-surface-200 dark:border-surface-700">
        <p-tabs [value]="activeTab()" (valueChange)="onTabChange($event)">
          <p-tablist>
            <p-tab value="0"><i class="pi pi-wrench mr-2"></i>Tickets ({{ ticketsTotalCount() }})</p-tab>
            <p-tab value="1"><i class="pi pi-history mr-2"></i>Service History</p-tab>
          </p-tablist>

          <p-tabpanels>
            <p-tabpanel value="0">
              <div class="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                <div class="space-y-4">
                  <h4 class="text-sm font-bold text-surface-900 dark:text-surface-0 uppercase tracking-wider">Bicycle &amp; Owner Details</h4>
                  <div class="space-y-2 text-sm">
                    <div class="flex justify-between py-2 border-b border-surface-200 dark:border-surface-700">
                      <span class="text-muted-color">Model</span>
                      <span class="font-medium text-surface-900 dark:text-surface-0">{{ cycleInfo()!.model || '—' }}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-surface-200 dark:border-surface-700">
                      <span class="text-muted-color">Serial Number</span>
                      <span class="font-medium text-surface-900 dark:text-surface-0 font-mono">{{ cycleInfo()!.serialNumber || '—' }}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-surface-200 dark:border-surface-700">
                      <span class="text-muted-color">Owner</span>
                      <span class="font-medium text-surface-900 dark:text-surface-0">{{ cycleInfo()!.customer?.name || '—' }}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-surface-200 dark:border-surface-700">
                      <span class="text-muted-color">Owner Phone</span>
                      <span class="font-medium text-surface-900 dark:text-surface-0">{{ cycleInfo()!.customer?.phoneNumber || '—' }}</span>
                    </div>
                  </div>
                </div>

                <div class="md:col-span-2 space-y-4">
                  <h4 class="text-sm font-bold text-surface-900 dark:text-surface-0 uppercase tracking-wider">Scoped Service Tickets</h4>
                  <p-table
                    [value]="cycleTickets()"
                    [lazy]="true"
                    (onLazyLoad)="onTicketsLazyLoad($event)"
                    [totalRecords]="ticketsTotalCount()"
                    [rows]="20"
                    [paginator]="true"
                    responsiveLayout="scroll"
                    styleClass="p-datatable-sm"
                  >
                    <ng-template #header>
                      <tr>
                        <th>Ticket ID</th>
                        <th>Description</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Created</th>
                      </tr>
                    </ng-template>
                    <ng-template #body let-t>
                      <tr>
                        <td><span class="font-mono text-xs font-bold text-primary">#{{ t.id ? (t.id.substring(0, 8) | uppercase) : 'N/A' }}</span></td>
                        <td><span class="text-xs truncate max-w-[240px] block">{{ t.udF6 || t.description || 'General Service' }}</span></td>
                        <td><span class="text-xs font-medium">{{ t.priority || 'Normal' }}</span></td>
                        <td><p-tag [value]="t.status" [severity]="t.status === 'Completed' ? 'success' : 'warn'"></p-tag></td>
                        <td><span class="text-xs text-muted-color">{{ t.createdAt | date:'short' }}</span></td>
                      </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                      <tr><td colspan="5" class="text-center p-6 text-muted-color">No service tickets recorded for this bicycle.</td></tr>
                    </ng-template>
                  </p-table>
                </div>
              </div>
            </p-tabpanel>

            <p-tabpanel value="1">
              <div class="pt-4">
                <p-table
                  [value]="serviceHistory()"
                  [loading]="historyLoading()"
                  [lazy]="true"
                  (onLazyLoad)="onHistoryLazyLoad($event)"
                  [totalRecords]="historyTotalCount()"
                  [rows]="20"
                  [paginator]="true"
                  responsiveLayout="scroll"
                  styleClass="p-datatable-sm"
                >
                  <ng-template #header>
                    <tr>
                      <th>Service Date</th>
                      <th>Work Performed</th>
                      <th>Completed By</th>
                      <th>Amount</th>
                    </tr>
                  </ng-template>
                  <ng-template #body let-h>
                    <tr>
                      <td><span class="text-xs">{{ h.serviceDate | date:'mediumDate' }}</span></td>
                      <td><span class="text-xs">{{ h.workPerformed || h.serviceDescription }}</span></td>
                      <td>{{ h.completedByName }}</td>
                      <td class="font-mono text-xs font-semibold">₹{{ h.finalAmount }}</td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage>
                    <tr><td colspan="4" class="text-center p-6 text-muted-color">No completed service history records for this bicycle.</td></tr>
                  </ng-template>
                </p-table>
              </div>
            </p-tabpanel>
          </p-tabpanels>
        </p-tabs>
      </div>
    </div>

    <ng-template #notFoundOrLoading>
      <div *ngIf="isLoading()" class="card text-center p-12 text-muted-color">
        <i class="pi pi-spin pi-spinner text-3xl mb-3 block"></i>
        <div>Loading bicycle profile...</div>
      </div>
      <div *ngIf="!isLoading()" class="card text-center p-12">
        <i class="pi pi-exclamation-triangle text-5xl text-surface-400 mb-3"></i>
        <h3 class="text-lg font-bold text-surface-900 dark:text-surface-0">Bicycle Record Not Found</h3>
        <p-button label="Back to Bicycle Fleet" icon="pi pi-arrow-left" routerLink="/bicycles"></p-button>
      </div>
    </ng-template>
  `
})
export class BicycleDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private cycleService = inject(CycleService);
  private ticketService = inject(TicketService);
  private historyService = inject(ServiceHistoryService);
  private destroy$ = new Subject<void>();

  cycleId = signal<string>('');
  cycleInfo = signal<CycleServiceInfoResponse | null>(null);
  isLoading = signal<boolean>(true);

  cycleTickets = signal<TicketResponseDto[]>([]);
  ticketsTotalCount = signal<number>(0);

  activeTab = signal<string>('0');
  serviceHistory = signal<ServiceHistoryItemDto[]>([]);
  historyTotalCount = signal<number>(0);
  historyLoading = signal<boolean>(false);
  private historyLoaded = false;

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = params.get('id') || '';
          this.cycleId.set(id);
          this.isLoading.set(true);
          this.cycleInfo.set(null);
          this.cycleTickets.set([]);
          this.serviceHistory.set([]);
          this.historyLoaded = false;
          this.activeTab.set('0');

          if (!id) {
            this.isLoading.set(false);
            return of(null);
          }

          return forkJoin({
            info: this.cycleService.getCycleServiceInfo(id).pipe(catchError(() => of(null))),
            tickets: this.ticketService.getTicketsPaged({ cycleId: id, page: 1, pageSize: 20 }).pipe(catchError(() => of(null))),
          });
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((res) => {
        this.isLoading.set(false);
        if (!res) return;
        this.cycleInfo.set(res.info);
        this.cycleTickets.set(res.tickets?.items ?? []);
        this.ticketsTotalCount.set(res.tickets?.totalCount ?? 0);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onTabChange(val: unknown): void {
    const tab = String(val ?? '0');
    this.activeTab.set(tab);
    if (tab === '1' && !this.historyLoaded && this.cycleId()) {
      this.loadHistory(1);
    }
  }

  onTicketsLazyLoad(event: { first?: number | null; rows?: number | null }): void {
    const id = this.cycleId();
    if (!id) return;
    const rows = event.rows && event.rows > 0 ? Math.min(event.rows, 100) : 20;
    const page = Math.floor((event.first ?? 0) / rows) + 1;
    if (page === 1 && this.cycleTickets().length > 0) return;
    this.ticketService
      .getTicketsPaged({ cycleId: id, page, pageSize: rows })
      .pipe(catchError(() => of(null)), takeUntil(this.destroy$))
      .subscribe((res) => {
        if (!res) return;
        this.cycleTickets.set(res.items ?? []);
        this.ticketsTotalCount.set(res.totalCount ?? 0);
      });
  }

  onHistoryLazyLoad(event: { first?: number | null; rows?: number | null }): void {
    if (!this.historyLoaded) return;
    const rows = event.rows && event.rows > 0 ? Math.min(event.rows, 100) : 20;
    const page = Math.floor((event.first ?? 0) / rows) + 1;
    this.loadHistory(page, rows);
  }

  private loadHistory(page = 1, pageSize = 20): void {
    const id = this.cycleId();
    if (!id) return;
    this.historyLoading.set(true);
    this.historyLoaded = true;
    this.historyService
      .getCycleServiceHistory(id, page, pageSize)
      .pipe(catchError(() => of(null)), takeUntil(this.destroy$))
      .subscribe((res) => {
        this.historyLoading.set(false);
        this.serviceHistory.set(res?.items ?? []);
        this.historyTotalCount.set(res?.totalCount ?? 0);
      });
  }
}
