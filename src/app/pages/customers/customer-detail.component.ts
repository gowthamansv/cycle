import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TabsModule } from 'primeng/tabs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { CardModule } from 'primeng/card';
import { Subject, catchError, forkJoin, of, switchMap, takeUntil } from 'rxjs';
import { CustomerService } from '../../services/customer.service';
import { CycleService } from '../../services/cycle.service';
import { TicketService } from '../../services/ticket.service';
import { ServiceHistoryService } from '../../services/service-history.service';
import {
  CustomerResponse,
  Cycle,
  ServiceHistoryItemDto,
  TicketResponseDto
} from '../../models/api.models';

@Component({
  selector: 'app-customer-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TabsModule,
    TableModule,
    ButtonModule,
    TagModule,
    CardModule
  ],
  template: `
    <div *ngIf="customer(); else notFoundOrLoading" class="flex flex-col gap-6">
      <!-- Customer Header Profile -->
      <div class="bg-surface-0 dark:bg-surface-900 p-6 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div class="flex items-start gap-4">
          <div class="w-16 h-16 rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold text-2xl border border-orange-500/20">
            {{ getInitials(customer()!.name) }}
          </div>
          <div>
            <div class="flex items-center gap-3">
              <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0">{{ customer()!.name }}</h1>
              <p-tag
                [value]="customer()!.isActive ? 'Active Client' : 'Inactive'"
                [severity]="customer()!.isActive ? 'success' : 'secondary'"
              ></p-tag>
            </div>
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-color mt-1">
              <span><i class="pi pi-id-card mr-1 text-[11px]"></i>#{{ customer()!.id ? (customer()!.id.substring(0, 8) | uppercase) : 'N/A' }}</span>
              <span *ngIf="customer()!.phoneNumber"><i class="pi pi-phone mr-1 text-[11px]"></i>{{ customer()!.phoneNumber }}</span>
              <span *ngIf="customer()!.email"><i class="pi pi-envelope mr-1 text-[11px]"></i>{{ customer()!.email }}</span>
              <span *ngIf="customer()!.address"><i class="pi pi-map-marker mr-1 text-[11px]"></i>{{ customer()!.address }}</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <p-button
            label="Back"
            icon="pi pi-arrow-left"
            severity="secondary"
            [outlined]="true"
            size="small"
            routerLink="/customers"
          ></p-button>
          <p-button
            label="New Service Ticket"
            icon="pi pi-wrench"
            size="small"
            [routerLink]="['/services/new']"
            [queryParams]="{ customerId: customer()!.id }"
          ></p-button>
        </div>
      </div>

      <!-- Summary KPI Strip -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="card p-4 mb-0 border border-surface-200 dark:border-surface-700">
          <div class="text-xs text-muted-color font-medium mb-1">Registered Bicycles</div>
          <div class="text-2xl font-bold text-surface-900 dark:text-surface-0">{{ bicyclesTotalCount() }}</div>
          <div class="text-xs text-muted-color mt-1">Fleet owned (incl. inactive)</div>
        </div>
        <div class="card p-4 mb-0 border border-surface-200 dark:border-surface-700">
          <div class="text-xs text-muted-color font-medium mb-1">Total Service Tickets</div>
          <div class="text-2xl font-bold text-surface-900 dark:text-surface-0">{{ ticketsTotalCount() }}</div>
          <div class="text-xs text-muted-color mt-1">Scoped customer tickets</div>
        </div>
        <div class="card p-4 mb-0 border border-surface-200 dark:border-surface-700">
          <div class="text-xs text-muted-color font-medium mb-1">Open Queue</div>
          <div class="text-2xl font-bold text-orange-600 dark:text-orange-400">{{ openTicketsCount() }}</div>
          <div class="text-xs text-muted-color mt-1">Non-terminal tickets</div>
        </div>
        <div class="card p-4 mb-0 border border-surface-200 dark:border-surface-700">
          <div class="text-xs text-muted-color font-medium mb-1">Completed Services</div>
          <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{{ completedTicketsCount() }}</div>
          <div class="text-xs text-muted-color mt-1">Completed records</div>
        </div>
      </div>

      <!-- Detail Tabs -->
      <div class="card p-5 mb-0 shadow-sm border border-surface-200 dark:border-surface-700">
        <p-tabs [value]="activeTab()" (valueChange)="onTabChange($event)">
          <p-tablist>
            <p-tab value="0"><i class="pi pi-user mr-2"></i>Overview</p-tab>
            <p-tab value="1"><i class="pi pi-compass mr-2"></i>Bicycles ({{ bicyclesTotalCount() }})</p-tab>
            <p-tab value="2"><i class="pi pi-wrench mr-2"></i>Tickets ({{ ticketsTotalCount() }})</p-tab>
            <p-tab value="3"><i class="pi pi-history mr-2"></i>Service History</p-tab>
          </p-tablist>

          <p-tabpanels>
            <p-tabpanel value="0">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                <div class="space-y-4">
                  <h4 class="text-sm font-bold text-surface-900 dark:text-surface-0 uppercase tracking-wider">Contact Information</h4>
                  <div class="space-y-2 text-sm">
                    <div class="flex justify-between py-2 border-b border-surface-200 dark:border-surface-700">
                      <span class="text-muted-color">Full Name</span>
                      <span class="font-medium text-surface-900 dark:text-surface-0">{{ customer()!.name }}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-surface-200 dark:border-surface-700">
                      <span class="text-muted-color">Phone</span>
                      <span class="font-medium text-surface-900 dark:text-surface-0">{{ customer()!.phoneNumber || '—' }}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-surface-200 dark:border-surface-700">
                      <span class="text-muted-color">Email</span>
                      <span class="font-medium text-surface-900 dark:text-surface-0">{{ customer()!.email || '—' }}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-surface-200 dark:border-surface-700">
                      <span class="text-muted-color">Address</span>
                      <span class="font-medium text-surface-900 dark:text-surface-0">{{ customer()!.address || '—' }}</span>
                    </div>
                  </div>
                </div>

                <div class="space-y-4">
                  <h4 class="text-sm font-bold text-surface-900 dark:text-surface-0 uppercase tracking-wider">Scoped API Endpoints</h4>
                  <div class="p-4 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 space-y-2 text-xs text-muted-color">
                    <p>Profile loaded via <code class="font-mono bg-surface-200 dark:bg-surface-700 px-1 py-0.5 rounded">/api/customers/&#123;id&#125;</code>.</p>
                    <p>Bicycles paged via <code class="font-mono bg-surface-200 dark:bg-surface-700 px-1 py-0.5 rounded">/api/cycles?customerId=&#123;id&#125;&amp;paged=true</code>.</p>
                    <p>Tickets paged via <code class="font-mono bg-surface-200 dark:bg-surface-700 px-1 py-0.5 rounded">/api/tickets?customerId=&#123;id&#125;&amp;paged=true</code>.</p>
                    <p>Immutable history lazy-loaded via <code class="font-mono bg-surface-200 dark:bg-surface-700 px-1 py-0.5 rounded">/api/customers/&#123;id&#125;/service-history</code>.</p>
                  </div>
                </div>
              </div>
            </p-tabpanel>

            <p-tabpanel value="1">
              <div class="pt-4">
                <div class="flex justify-between items-center mb-4">
                  <h4 class="text-sm font-bold text-surface-900 dark:text-surface-0 uppercase tracking-wider">Registered Bicycles</h4>
                  <p-button label="+ Register Bicycle" icon="pi pi-plus" size="small" routerLink="/bicycles"></p-button>
                </div>

                <div *ngIf="customerBicycles().length > 0; else noBicycles" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div *ngFor="let bike of customerBicycles()" class="p-4 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 hover:border-orange-400 transition-colors">
                    <div class="flex justify-between items-start mb-2">
                      <div>
                        <h5 class="text-base font-bold text-surface-900 dark:text-surface-0">{{ bike.brand || '' }} {{ bike.model || 'Bicycle' }}</h5>
                        <span class="text-xs px-2 py-0.5 rounded bg-surface-200 dark:bg-surface-700 font-medium">{{ bike.bicycleType || 'Standard' }}</span>
                      </div>
                      <p-tag [value]="bike.isActive ? 'Active' : 'Inactive'" [severity]="bike.isActive ? 'success' : 'secondary'"></p-tag>
                    </div>

                    <div class="text-xs space-y-1 text-muted-color mt-3">
                      <div>Serial Number: <strong class="text-surface-800 dark:text-surface-200 font-mono">{{ bike.serialNumber || 'N/A' }}</strong></div>
                    </div>

                    <div class="mt-4 pt-3 border-t border-surface-200 dark:border-surface-700 flex justify-end">
                      <p-button label="View Bicycle Details" [text]="true" size="small" [routerLink]="['/bicycles', bike.id]"></p-button>
                    </div>
                  </div>
                </div>

                <ng-template #noBicycles>
                  <div class="text-center p-8 text-muted-color">
                    <i class="pi pi-compass text-3xl mb-2 block"></i>
                    <div>No bicycles registered for this customer yet.</div>
                  </div>
                </ng-template>
              </div>
            </p-tabpanel>

            <p-tabpanel value="2">
              <div class="pt-4">
                <p-table
                  [value]="customerTickets()"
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
                      <th>Bicycle</th>
                      <th>Service / Scope</th>
                      <th>Technician</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </ng-template>
                  <ng-template #body let-t>
                    <tr>
                      <td><span class="font-mono text-xs font-bold text-primary">#{{ t.id ? (t.id.substring(0, 8) | uppercase) : 'N/A' }}</span></td>
                      <td>{{ t.cycleModel || 'Bicycle' }}</td>
                      <td><span class="text-xs truncate max-w-[200px] block">{{ t.udF6 || t.description || 'General Service' }}</span></td>
                      <td>{{ t.assigneeName || 'Unassigned' }}</td>
                      <td><p-tag [value]="t.status" [severity]="t.status === 'Completed' ? 'success' : 'warn'"></p-tag></td>
                      <td><span class="text-xs text-muted-color">{{ t.createdAt | date:'short' }}</span></td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage>
                    <tr><td colspan="6" class="text-center p-6 text-muted-color">No service tickets logged for this customer.</td></tr>
                  </ng-template>
                </p-table>
              </div>
            </p-tabpanel>

            <p-tabpanel value="3">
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
                      <th>Bicycle</th>
                      <th>Work Performed</th>
                      <th>Completed By</th>
                      <th>Amount</th>
                    </tr>
                  </ng-template>
                  <ng-template #body let-h>
                    <tr>
                      <td><span class="text-xs">{{ h.serviceDate | date:'mediumDate' }}</span></td>
                      <td>{{ h.cycleBrand ? h.cycleBrand + ' ' : '' }}{{ h.cycleModel }}</td>
                      <td><span class="text-xs">{{ h.workPerformed || h.serviceDescription }}</span></td>
                      <td>{{ h.completedByName }}</td>
                      <td class="font-mono text-xs font-semibold">₹{{ h.finalAmount }}</td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage>
                    <tr><td colspan="5" class="text-center p-6 text-muted-color">No completed service history records for this customer.</td></tr>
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
        <div>Loading customer profile...</div>
      </div>
      <div *ngIf="!isLoading()" class="card text-center p-12">
        <i class="pi pi-user-times text-5xl text-surface-400 mb-3"></i>
        <h3 class="text-lg font-bold text-surface-900 dark:text-surface-0">Customer Not Found</h3>
        <p class="text-sm text-muted-color mb-4">The customer profile you requested does not exist or could not be loaded.</p>
        <p-button label="Back to Customers" icon="pi pi-arrow-left" routerLink="/customers"></p-button>
      </div>
    </ng-template>
  `
})
export class CustomerDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private customerService = inject(CustomerService);
  private cycleService = inject(CycleService);
  private ticketService = inject(TicketService);
  private historyService = inject(ServiceHistoryService);
  private destroy$ = new Subject<void>();

  customerId = signal<string>('');
  customer = signal<CustomerResponse | null>(null);
  isLoading = signal<boolean>(true);

  customerBicycles = signal<Cycle[]>([]);
  bicyclesTotalCount = signal<number>(0);

  customerTickets = signal<TicketResponseDto[]>([]);
  ticketsTotalCount = signal<number>(0);
  ticketStatusCounts = signal<Record<string, number>>({});

  activeTab = signal<string>('0');
  serviceHistory = signal<ServiceHistoryItemDto[]>([]);
  historyTotalCount = signal<number>(0);
  historyLoading = signal<boolean>(false);
  private historyLoaded = false;

  openTicketsCount = computed(() => {
    const counts = this.ticketStatusCounts();
    return Object.entries(counts)
      .filter(([name]) => name !== 'Completed' && name !== 'Cancelled')
      .reduce((sum, [, count]) => sum + (count || 0), 0);
  });

  completedTicketsCount = computed(() => this.ticketStatusCounts()['Completed'] ?? 0);

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = params.get('id') || '';
          this.customerId.set(id);
          this.isLoading.set(true);
          this.customer.set(null);
          this.customerBicycles.set([]);
          this.customerTickets.set([]);
          this.serviceHistory.set([]);
          this.historyLoaded = false;
          this.activeTab.set('0');

          if (!id) {
            this.isLoading.set(false);
            return of(null);
          }

          return forkJoin({
            profile: this.customerService.getCustomerById(id).pipe(catchError(() => of(null))),
            cycles: this.cycleService.getCyclesPaged({ customerId: id, page: 1, pageSize: 20 }).pipe(catchError(() => of(null))),
            tickets: this.ticketService.getTicketsPaged({ customerId: id, page: 1, pageSize: 20 }).pipe(catchError(() => of(null))),
          });
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((res) => {
        this.isLoading.set(false);
        if (!res) return;
        this.customer.set(res.profile);
        this.customerBicycles.set(res.cycles?.items ?? []);
        this.bicyclesTotalCount.set(res.cycles?.totalCount ?? 0);
        this.customerTickets.set(res.tickets?.items ?? []);
        this.ticketsTotalCount.set(res.tickets?.totalCount ?? 0);
        this.ticketStatusCounts.set(res.tickets?.statusCounts ?? {});
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onTabChange(val: unknown): void {
    const tab = String(val ?? '0');
    this.activeTab.set(tab);
    if (tab === '3' && !this.historyLoaded && this.customerId()) {
      this.loadHistory(1);
    }
  }

  onTicketsLazyLoad(event: { first?: number | null; rows?: number | null }): void {
    const id = this.customerId();
    if (!id) return;
    const rows = event.rows && event.rows > 0 ? Math.min(event.rows, 100) : 20;
    const page = Math.floor((event.first ?? 0) / rows) + 1;
    if (page === 1 && this.customerTickets().length > 0) return;
    this.ticketService
      .getTicketsPaged({ customerId: id, page, pageSize: rows })
      .pipe(catchError(() => of(null)), takeUntil(this.destroy$))
      .subscribe((res) => {
        if (!res) return;
        this.customerTickets.set(res.items ?? []);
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
    const id = this.customerId();
    if (!id) return;
    this.historyLoading.set(true);
    this.historyLoaded = true;
    this.historyService
      .getCustomerServiceHistory(id, page, pageSize)
      .pipe(catchError(() => of(null)), takeUntil(this.destroy$))
      .subscribe((res) => {
        this.historyLoading.set(false);
        this.serviceHistory.set(res?.items ?? []);
        this.historyTotalCount.set(res?.totalCount ?? 0);
      });
  }

  getInitials(name?: string | null): string {
    if (!name) return 'C';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }
}
