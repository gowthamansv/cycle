import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';
import {
  TicketResponseDto,
  PagedTicketsResponse,
  TicketQueryParams,
  CreateTicketRequest,
  CreateTicketResponse,
  UpdateTicketRequest,
  UpdateTicketResponse,
  AssignedTicketResponseDto,
  CompleteTicketRequest,
  CompleteTicketResponse,
  CancelTicketRequest,
  CancelTicketResponse,
  TicketPartsResponse,
  ConfirmPartUseResponse
} from '../models/api.models';

export const ALLOWED_TICKET_TRANSITIONS: Record<string, readonly string[]> = {
  New: ['Assigned'],
  Assigned: ['In Progress'],
  'In Progress': ['On Hold', 'Quality Check'],
  'On Hold': ['In Progress'],
  'Quality Check': ['In Progress', 'Ready for Collection'],
  'Ready for Collection': ['Quality Check'],
  Completed: [],
  Cancelled: [],
};

@Injectable({
  providedIn: 'root'
})
export class TicketService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  tickets = signal<TicketResponseDto[]>([]);
  isLoading = signal<boolean>(false);

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  /**
   * Legacy GET /api/tickets (raw array). Preserved for transition compatibility.
   */
  getTickets(): Observable<TicketResponseDto[]> {
    this.isLoading.set(true);
    return this.http.get<TicketResponseDto[]>(`${this.baseUrl}api/tickets`).pipe(
      tap({
        next: (data) => {
          this.tickets.set(data || []);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      })
    );
  }

  /**
   * Paged GET /api/tickets?paged=true&page=1&pageSize=20
   */
  getTicketsPaged(query: TicketQueryParams = {}): Observable<PagedTicketsResponse> {
    this.isLoading.set(true);
    const page = query.page && query.page >= 1 ? query.page : 1;
    const pageSize = query.pageSize && query.pageSize >= 1 ? Math.min(query.pageSize, 100) : 20;

    let params = new HttpParams()
      .set('paged', 'true')
      .set('page', String(page))
      .set('pageSize', String(pageSize));

    if (query.search?.trim()) params = params.set('search', query.search.trim());
    if (query.statusId) params = params.set('statusId', query.statusId);
    if (query.priorityId) params = params.set('priorityId', query.priorityId);
    if (query.serviceCenterId) params = params.set('serviceCenterId', query.serviceCenterId);
    if (query.customerId) params = params.set('customerId', query.customerId);
    if (query.cycleId) params = params.set('cycleId', query.cycleId);
    if (query.assigneeId) params = params.set('assigneeId', query.assigneeId);
    if (query.sortBy) params = params.set('sortBy', query.sortBy);
    if (query.sortDir) params = params.set('sortDir', query.sortDir);

    return this.http.get<PagedTicketsResponse>(`${this.baseUrl}api/tickets`, { params }).pipe(
      tap({
        next: (res) => {
          this.tickets.set(res?.items || []);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      })
    );
  }

  /**
   * GET /api/tickets/{ticketId}
   */
  getTicketById(ticketId: string): Observable<TicketResponseDto> {
    return this.http.get<TicketResponseDto>(`${this.baseUrl}api/tickets/${ticketId}`);
  }

  /**
   * GET /api/tickets/assigned
   */
  getAssignedTickets(): Observable<AssignedTicketResponseDto[]> {
    return this.http.get<AssignedTicketResponseDto[]>(`${this.baseUrl}api/tickets/assigned`);
  }

  /**
   * POST /api/tickets
   */
  createTicket(req: CreateTicketRequest): Observable<CreateTicketResponse> {
    return this.http.post<CreateTicketResponse>(`${this.baseUrl}api/tickets`, req).pipe(
      tap(() => this.invalidateAfterTicketMutation(false))
    );
  }

  /**
   * PUT /api/tickets/{ticketId}
   */
  updateTicket(ticketId: string, req: UpdateTicketRequest): Observable<UpdateTicketResponse> {
    return this.http.put<UpdateTicketResponse>(`${this.baseUrl}api/tickets/${ticketId}`, req).pipe(
      tap((updated) => {
        this.tickets.update((list) =>
          list.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  statusId: updated.statusId,
                  priorityId: updated.priorityId,
                  assigneeId: updated.assigneeId,
                  contactPhone: updated.contactPhone,
                  contactEmail: updated.contactEmail,
                  description: updated.description,
                  updatedAt: updated.updatedAt,
                  udF1: updated.udF1,
                  udF2: updated.udF2,
                  udF3: updated.udF3,
                  udF4: updated.udF4,
                  udF5: updated.udF5,
                  udF6: updated.udF6,
                  udF7: updated.udF7,
                  udF8: updated.udF8,
                  udF9: updated.udF9,
                  udF10: updated.udF10
                }
              : t
          )
        );
        this.invalidateAfterTicketMutation(false);
      })
    );
  }

  /**
   * POST /api/tickets/{ticketId}/complete
   */
  completeTicket(ticketId: string, req: CompleteTicketRequest): Observable<CompleteTicketResponse> {
    return this.http.post<CompleteTicketResponse>(`${this.baseUrl}api/tickets/${ticketId}/complete`, req).pipe(
      tap((res) => {
        this.tickets.update((list) =>
          list.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  statusId: res.statusId,
                  status: res.status,
                  finalAmount: res.finalAmount,
                  completedAt: res.completedAt,
                  completedBy: res.completedBy,
                  isLocked: res.isLocked,
                }
              : t
          )
        );
        this.invalidateAfterTicketMutation(true);
      })
    );
  }

  /**
   * POST /api/tickets/{ticketId}/cancel (Admin only)
   */
  cancelTicket(ticketId: string, cancellationReason: string): Observable<CancelTicketResponse> {
    const body: CancelTicketRequest = { cancellationReason };
    return this.http.post<CancelTicketResponse>(`${this.baseUrl}api/tickets/${ticketId}/cancel`, body).pipe(
      tap((res) => {
        this.tickets.update((list) =>
          list.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  statusId: res.statusId,
                  status: res.status,
                  cancelledAt: res.cancelledAt,
                  cancellationReason: res.cancellationReason,
                }
              : t
          )
        );
        this.invalidateAfterTicketMutation(false);
      })
    );
  }

  /**
   * GET /api/tickets/{ticketId}/parts
   */
  getTicketParts(ticketId: string): Observable<TicketPartsResponse> {
    return this.http.get<TicketPartsResponse>(`${this.baseUrl}api/tickets/${ticketId}/parts`);
  }

  /**
   * POST /api/tickets/{ticketId}/parts/{ticketPartId}/confirm-use
   */
  confirmPartUse(
    ticketId: string,
    ticketPartId: string,
    quantity: number,
    idempotencyKey: string
  ): Observable<ConfirmPartUseResponse> {
    return this.http
      .post<ConfirmPartUseResponse>(
        `${this.baseUrl}api/tickets/${ticketId}/parts/${ticketPartId}/confirm-use`,
        { quantity, idempotencyKey }
      )
      .pipe(tap(() => this.invalidateAfterTicketMutation(false)));
  }

  private invalidateAfterTicketMutation(includeHistory: boolean): void {
    this.sessionCache.invalidatePrefix('users:workload');
    this.sessionCache.invalidatePrefix('inventory:');
    this.sessionCache.invalidatePrefix('accounts:');
    this.sessionCache.markDirty('dashboard:summary');
    if (includeHistory) {
      this.sessionCache.markDirty('serviceHistory');
    }
  }
}
