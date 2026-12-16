import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { Subject, catchError, of, switchMap, takeUntil } from 'rxjs';
import { ServiceTodayJobsWidget } from './service-today-jobs.component';
import { ServiceActivityWidget } from './service-activity.component';
import { TodayScheduleWidget } from './today-schedule.component';
import { DashboardService } from '../../services/dashboard.service';
import {
  DashboardPreset,
  DashboardSummaryResponse,
  DashboardTicketDto,
} from '../../models/api.models';
import { AuthService } from '../../common/services/auth.service';
import { PosthogService } from '../../services/posthog.service';

interface SummaryQuery {
  preset: DashboardPreset;
  from?: string;
  to?: string;
}

@Component({
  selector: 'app-service-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    TooltipModule,
    SkeletonModule,
    ServiceTodayJobsWidget,
    ServiceActivityWidget,
    TodayScheduleWidget,
  ],
  template: `
    <div class="flex flex-col gap-6">
      <!-- Operational Header -->
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-surface-0 dark:bg-surface-900 p-5 sm:p-6 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 tracking-tight">
            Workshop Operations Dashboard
          </h1>
          <p class="text-xs text-muted-color mt-1">
            Snapshot KPIs &amp; intake queue are current; activity trend reflects selected IST period.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 sm:gap-3">
          <!-- Period Preset Selector -->
          <div class="flex flex-wrap items-center gap-1 bg-surface-100 dark:bg-surface-800 p-1 rounded-lg" role="group" aria-label="Activity date range">
            <button
              *ngFor="let p of presetOptions"
              type="button"
              (click)="selectPreset(p.value)"
              [class]="selectedPreset() === p.value
                ? 'px-2.5 py-1.5 text-xs font-semibold rounded-md bg-surface-0 dark:bg-surface-700 text-surface-900 dark:text-surface-0 shadow-sm'
                : 'px-2.5 py-1.5 text-xs font-medium rounded-md text-muted-color hover:text-surface-900 dark:hover:text-surface-0'"
            >
              {{ p.label }}
            </button>
          </div>

          <div *ngIf="selectedPreset() === 'custom'" class="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="Custom range start date"
              class="px-2.5 py-1.5 text-xs rounded-md border border-surface-300 dark:border-surface-600 bg-surface-0 dark:bg-surface-800 text-surface-900 dark:text-surface-0"
              [ngModel]="customFrom()"
              (ngModelChange)="customFrom.set($event)"
            />
            <span class="text-xs text-muted-color">to</span>
            <input
              type="date"
              aria-label="Custom range end date"
              class="px-2.5 py-1.5 text-xs rounded-md border border-surface-300 dark:border-surface-600 bg-surface-0 dark:bg-surface-800 text-surface-900 dark:text-surface-0"
              [ngModel]="customTo()"
              (ngModelChange)="customTo.set($event)"
            />
            <p-button
              label="Apply"
              size="small"
              severity="secondary"
              [outlined]="true"
              (onClick)="applyCustomRange()"
            ></p-button>
          </div>

          <p-button
            label="Refresh Data"
            icon="pi pi-refresh"
            [outlined]="true"
            severity="secondary"
            size="small"
            [loading]="summaryLoading() || recentLoading()"
            (click)="refreshAll()"
          ></p-button>

          <p-button
            label="+ Add Service"
            icon="pi pi-wrench"
            routerLink="/services/new"
            (onClick)="trackDashboardNav('Add Service', '/services/new')"
            size="small"
            styleClass="bg-orange-500 hover:bg-orange-600 border-none text-white font-semibold"
          ></p-button>
        </div>
      </div>

      <!-- Custom Range Validation / Refresh Error Banner -->
      <div *ngIf="rangeError()" class="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-xs flex items-center justify-between gap-2">
        <span><i class="pi pi-exclamation-triangle mr-2"></i>{{ rangeError() }}</span>
      </div>

      <div *ngIf="summaryError()" class="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200 text-xs flex items-center justify-between gap-2">
        <span><i class="pi pi-times-circle mr-2"></i>{{ summaryError() }}</span>
        <p-button label="Retry" size="small" severity="danger" [outlined]="true" (onClick)="refreshAll()"></p-button>
      </div>

      <div *ngIf="(dashboardSummary()?.unexpectedStatusTickets ?? 0) > 0" class="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-xs">
        <i class="pi pi-info-circle mr-2"></i>
        {{ dashboardSummary()!.unexpectedStatusTickets }} ticket(s) have an unrecognized status and are excluded from status buckets.
      </div>

      <!-- Single 4-Card KPI Strip (Loading Skeletons or Live Snapshot) -->
      <div *ngIf="summaryLoading() && !dashboardSummary()" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div *ngFor="let i of [1,2,3,4]" class="bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-700">
          <p-skeleton width="50%" height="0.85rem" styleClass="mb-3"></p-skeleton>
          <p-skeleton width="35%" height="1.75rem" styleClass="mb-2"></p-skeleton>
          <p-skeleton width="65%" height="0.75rem"></p-skeleton>
        </div>
      </div>

      <div *ngIf="dashboardSummary()" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-medium text-muted-color uppercase tracking-wide">Total Tickets</span>
            <span class="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center">
              <i class="pi pi-ticket text-blue-600 dark:text-blue-400 text-sm"></i>
            </span>
          </div>
          <div class="text-2xl font-bold text-surface-900 dark:text-surface-0">{{ dashboardSummary()!.totalTickets }}</div>
          <div class="text-xs text-muted-color mt-1">Lifetime authorized</div>
        </div>

        <div class="bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-medium text-muted-color uppercase tracking-wide">Open Queue</span>
            <span class="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center">
              <i class="pi pi-clock text-orange-600 dark:text-orange-400 text-sm"></i>
            </span>
          </div>
          <div class="text-2xl font-bold text-orange-600 dark:text-orange-400">{{ openQueueCount() }}</div>
          <div class="text-xs text-muted-color mt-1">Current non-terminal</div>
        </div>

        <div class="bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-medium text-muted-color uppercase tracking-wide">Completed</span>
            <span class="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center">
              <i class="pi pi-check-circle text-emerald-600 dark:text-emerald-400 text-sm"></i>
            </span>
          </div>
          <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{{ dashboardSummary()!.completedTickets }}</div>
          <div class="text-xs text-muted-color mt-1">Lifetime completed</div>
        </div>

        <div class="bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-medium text-muted-color uppercase tracking-wide">Fleet &amp; Clients</span>
            <span class="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/60 flex items-center justify-center">
              <i class="pi pi-users text-purple-600 dark:text-purple-400 text-sm"></i>
            </span>
          </div>
          <div class="text-2xl font-bold text-surface-900 dark:text-surface-0">
            {{ dashboardSummary()!.totalCycles }} <span class="text-sm font-normal text-muted-color">cycles</span>
          </div>
          <div class="text-xs text-muted-color mt-1">{{ dashboardSummary()!.totalCustomers }} active customers</div>
        </div>
      </div>

      <!-- Bottom Split: Service Activity Chart + Current Intake Queue -->
      <div class="grid grid-cols-12 gap-6">
        <div class="col-span-12 xl:col-span-7">
          <app-service-activity-widget
            [activity]="dashboardSummary()?.activity ?? []"
            [period]="dashboardSummary()?.period ?? null"
            [loading]="summaryLoading()"
          ></app-service-activity-widget>
        </div>
        <div class="col-span-12 xl:col-span-5">
          <app-today-schedule-widget
            [intakeItems]="dashboardSummary()?.intakeQueue ?? []"
            [loading]="summaryLoading()"
          ></app-today-schedule-widget>
        </div>
      </div>

      <!-- Recent Service Tickets (Top 10 via GET /api/dashboard/tickets) -->
      <app-service-today-jobs
        [tickets]="recentTickets()"
        [loading]="recentLoading()"
        (refreshRequested)="refreshRecentTickets()"
      ></app-service-today-jobs>
    </div>
  `,
})
export class ServiceDashboardComponent implements OnInit, OnDestroy {
  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);
  private posthogService = inject(PosthogService);
  private destroy$ = new Subject<void>();
  private summaryTrigger$ = new Subject<SummaryQuery>();

  readonly presetOptions: { label: string; value: DashboardPreset }[] = [
    { label: 'Today', value: 'today' },
    { label: 'Last 7 Days', value: '7d' },
    { label: 'This Month', value: 'month' },
    { label: 'Custom', value: 'custom' },
  ];

  selectedPreset = signal<DashboardPreset>('7d');
  customFrom = signal<string>(this.formatLocalDateOffset(-6));
  customTo = signal<string>(this.formatLocalDateOffset(0));
  rangeError = signal<string | null>(null);

  dashboardSummary = signal<DashboardSummaryResponse | null>(null);
  summaryLoading = signal<boolean>(false);
  summaryError = signal<string | null>(null);

  recentTickets = signal<DashboardTicketDto[]>([]);
  recentLoading = signal<boolean>(false);

  openQueueCount = computed(() => {
    const s = this.dashboardSummary();
    if (!s) return 0;
    if (typeof s.openQueueTickets === 'number') return s.openQueueTickets;
    return s.newTickets + s.assignedTickets + s.inProgressTickets + (s.otherOpenTickets ?? 0);
  });

  ngOnInit(): void {
    this.summaryTrigger$
      .pipe(
        switchMap((query) => {
          this.summaryLoading.set(true);
          this.summaryError.set(null);
          return this.dashboardService.getSummary(query.preset, query.from, query.to).pipe(
            catchError(() => {
              this.summaryError.set('Unable to load dashboard summary. Showing last known snapshot.');
              this.summaryLoading.set(false);
              return of(null);
            })
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((summary) => {
        if (summary) {
          this.dashboardSummary.set(summary);
          this.summaryLoading.set(false);
        }
      });

    this.dashboardService.consumeSummaryDirty();
    this.refreshAll();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  selectPreset(preset: DashboardPreset): void {
    this.selectedPreset.set(preset);
    this.rangeError.set(null);
    if (preset !== 'custom') {
      this.summaryTrigger$.next({ preset });
    }
  }

  applyCustomRange(): void {
    const from = this.customFrom();
    const to = this.customTo();
    if (!from || !to) {
      this.rangeError.set('Both start and end dates are required for a custom range.');
      return;
    }
    if (from > to) {
      this.rangeError.set('Start date must be on or before end date.');
      return;
    }
    const diffDays = this.inclusiveDaySpan(from, to);
    if (diffDays > 90) {
      this.rangeError.set('Custom date range cannot exceed 90 inclusive days.');
      return;
    }
    this.rangeError.set(null);
    this.summaryTrigger$.next({ preset: 'custom', from, to });
  }

  refreshAll(): void {
    const preset = this.selectedPreset();
    if (preset === 'custom') {
      this.applyCustomRange();
    } else {
      this.summaryTrigger$.next({ preset });
    }
    this.refreshRecentTickets();
  }

  refreshRecentTickets(): void {
    this.recentLoading.set(true);
    this.dashboardService
      .getTickets()
      .pipe(
        catchError(() => of([] as DashboardTicketDto[])),
        takeUntil(this.destroy$)
      )
      .subscribe((rows) => {
        this.recentTickets.set(rows || []);
        this.recentLoading.set(false);
      });
  }

  trackDashboardNav(menuName: string, destination: string): void {
    this.posthogService.trackMenuClick(
      'dashboard_menu_clicked',
      {
        menuName,
        menuLocation: 'Dashboard Header',
        destination,
      },
      this.authService.getAnalyticsContext()
    );
  }

  private formatLocalDateOffset(daysOffset: number): string {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private inclusiveDaySpan(fromIso: string, toIso: string): number {
    const [fy, fm, fd] = fromIso.split('-').map(Number);
    const [ty, tm, td] = toIso.split('-').map(Number);
    const fromUtc = Date.UTC(fy, fm - 1, fd);
    const toUtc = Date.UTC(ty, tm - 1, td);
    return Math.floor((toUtc - fromUtc) / 86400000) + 1;
  }
}
