import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TabsModule } from 'primeng/tabs';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { Subject, catchError, forkJoin, of, switchMap, takeUntil } from 'rxjs';
import { UserService } from '../../services/user.service';
import { TicketService } from '../../services/ticket.service';
import { UserResponse, TicketResponseDto } from '../../models/api.models';

@Component({
  selector: 'app-technician-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, TabsModule, TableModule, TagModule, ButtonModule],
  template: `
    <div *ngIf="user(); else notFoundOrLoading" class="flex flex-col gap-6">
      <!-- Header -->
      <div class="bg-surface-0 dark:bg-surface-900 p-6 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div class="flex items-start gap-4">
          <div class="w-16 h-16 rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold text-2xl border border-orange-500/20">
            {{ getUserInitials(user()!) }}
          </div>
          <div>
            <div class="flex items-center gap-3">
              <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0">{{ getUserFullName(user()!) }}</h1>
              <p-tag
                [value]="user()!.isActive ? 'Active Staff' : (user()!.isPendingActivation ? 'Pending Activation' : 'Inactive')"
                [severity]="user()!.isActive ? 'success' : (user()!.isPendingActivation ? 'warn' : 'danger')"
              ></p-tag>
            </div>
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-color mt-1">
              <span><i class="pi pi-id-card mr-1 text-[11px]"></i>ID: #{{ user()!.id.substring(0, 8) | uppercase }}</span>
              <span *ngIf="user()!.email"><i class="pi pi-envelope mr-1 text-[11px]"></i>{{ user()!.email }}</span>
              <span *ngIf="user()!.phoneNumber"><i class="pi pi-phone mr-1 text-[11px]"></i>{{ user()!.phoneNumber }}</span>
            </div>
            <div class="flex gap-1.5 mt-2">
              <p-tag *ngFor="let role of getUserRoles(user()!)" [value]="role" severity="info" styleClass="text-[11px]"></p-tag>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <p-button label="Back" icon="pi pi-arrow-left" severity="secondary" [outlined]="true" size="small" routerLink="/technicians"></p-button>
        </div>
      </div>

      <!-- KPI Strip -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="card p-4 mb-0 border border-surface-200 dark:border-surface-700">
          <div class="text-xs text-muted-color font-medium mb-1">Active Workload</div>
          <div class="text-2xl font-bold text-orange-600 dark:text-orange-400">{{ activeJobsCount() }}</div>
          <div class="text-xs text-muted-color mt-1">Current open assigned tickets</div>
        </div>
        <div class="card p-4 mb-0 border border-surface-200 dark:border-surface-700">
          <div class="text-xs text-muted-color font-medium mb-1">Completed Jobs</div>
          <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{{ completedJobsCount() }}</div>
          <div class="text-xs text-muted-color mt-1">Completed by this technician</div>
        </div>
        <div class="card p-4 mb-0 border border-surface-200 dark:border-surface-700">
          <div class="text-xs text-muted-color font-medium mb-1">Total Assigned</div>
          <div class="text-2xl font-bold text-surface-900 dark:text-surface-0">{{ totalJobsCount() }}</div>
          <div class="text-xs text-muted-color mt-1">Scoped assigned tickets</div>
        </div>
      </div>

      <!-- Assigned Tickets Table -->
      <div class="card p-5 mb-0 shadow-sm border border-surface-200 dark:border-surface-700">
        <h4 class="text-sm font-bold text-surface-900 dark:text-surface-0 uppercase tracking-wider mb-4">Assigned Service Tickets</h4>
        <p-table
          [value]="assignedJobs()"
          [lazy]="true"
          (onLazyLoad)="onTicketsLazyLoad($event)"
          [totalRecords]="totalJobsCount()"
          [rows]="20"
          [paginator]="true"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th>Ticket ID</th>
              <th>Customer</th>
              <th>Bicycle</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </ng-template>
          <ng-template #body let-t>
            <tr>
              <td><span class="font-mono text-xs font-bold text-primary">#{{ t.id ? (t.id.substring(0, 8) | uppercase) : 'N/A' }}</span></td>
              <td>{{ t.customerName || 'Customer' }}</td>
              <td>{{ t.cycleModel || 'Bicycle' }}</td>
              <td><span class="text-xs font-medium">{{ t.priority || 'Normal' }}</span></td>
              <td><p-tag [value]="t.status" [severity]="t.status === 'Completed' ? 'success' : 'warn'"></p-tag></td>
              <td><span class="text-xs text-muted-color">{{ t.createdAt | date:'short' }}</span></td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr><td colspan="6" class="text-center p-6 text-muted-color">No tickets currently assigned to this staff member.</td></tr>
          </ng-template>
        </p-table>
      </div>
    </div>

    <ng-template #notFoundOrLoading>
      <div *ngIf="isLoading()" class="card text-center p-12 text-muted-color">
        <i class="pi pi-spin pi-spinner text-3xl mb-3 block"></i>
        <div>Loading staff profile...</div>
      </div>
      <div *ngIf="!isLoading()" class="card text-center p-12">
        <i class="pi pi-user-times text-5xl text-surface-400 mb-3"></i>
        <h3 class="text-lg font-bold text-surface-900 dark:text-surface-0">Staff Member Not Found</h3>
        <p-button label="Back to Staff Directory" icon="pi pi-arrow-left" routerLink="/technicians"></p-button>
      </div>
    </ng-template>
  `
})
export class TechnicianDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private userService = inject(UserService);
  private ticketService = inject(TicketService);
  private destroy$ = new Subject<void>();

  technicianId = signal<string>('');
  user = signal<UserResponse | null>(null);
  isLoading = signal<boolean>(true);

  assignedJobs = signal<TicketResponseDto[]>([]);
  totalJobsCount = signal<number>(0);
  statusCounts = signal<Record<string, number>>({});

  activeJobsCount = computed(() => {
    const counts = this.statusCounts();
    return Object.entries(counts)
      .filter(([name]) => name !== 'Completed' && name !== 'Cancelled')
      .reduce((sum, [, count]) => sum + (count || 0), 0);
  });

  completedJobsCount = computed(() => this.statusCounts()['Completed'] ?? 0);

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = params.get('id') || '';
          this.technicianId.set(id);
          this.isLoading.set(true);
          this.user.set(null);
          this.assignedJobs.set([]);
          this.totalJobsCount.set(0);
          this.statusCounts.set({});

          if (!id) {
            this.isLoading.set(false);
            return of(null);
          }

          return forkJoin({
            users: this.userService.getUsers().pipe(catchError(() => of([] as UserResponse[]))),
            tickets: this.ticketService.getTicketsPaged({ assigneeId: id, page: 1, pageSize: 20 }).pipe(catchError(() => of(null))),
          });
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((res) => {
        this.isLoading.set(false);
        if (!res) return;
        const id = this.technicianId();
        this.user.set((res.users || []).find((u) => u.id === id) || null);
        this.assignedJobs.set(res.tickets?.items ?? []);
        this.totalJobsCount.set(res.tickets?.totalCount ?? 0);
        this.statusCounts.set(res.tickets?.statusCounts ?? {});
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onTicketsLazyLoad(event: { first?: number | null; rows?: number | null }): void {
    const id = this.technicianId();
    if (!id) return;
    const rows = event.rows && event.rows > 0 ? Math.min(event.rows, 100) : 20;
    const page = Math.floor((event.first ?? 0) / rows) + 1;
    if (page === 1 && this.assignedJobs().length > 0) return;
    this.ticketService
      .getTicketsPaged({ assigneeId: id, page, pageSize: rows })
      .pipe(catchError(() => of(null)), takeUntil(this.destroy$))
      .subscribe((res) => {
        if (!res) return;
        this.assignedJobs.set(res.items ?? []);
        this.totalJobsCount.set(res.totalCount ?? 0);
      });
  }

  getUserRoles(user: UserResponse): string[] {
    if (!user.roles || user.roles.length === 0) return [];
    return user.roles.map((r: any) => (typeof r === 'string' ? r : r.name)).filter(Boolean);
  }

  getUserFullName(user: UserResponse): string {
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : (user.email || 'Staff Member');
  }

  getUserInitials(user: UserResponse): string {
    const first = user.firstName ? user.firstName.charAt(0).toUpperCase() : '';
    const last = user.lastName ? user.lastName.charAt(0).toUpperCase() : '';
    return first + last || (user.email ? user.email.charAt(0).toUpperCase() : 'S');
  }
}
