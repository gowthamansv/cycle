import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import {
  TicketResponseDto,
  CreateTicketRequest,
  CreateTicketResponse,
  UpdateTicketRequest,
  UpdateTicketResponse,
  AssignedTicketResponseDto,
  CompleteTicketRequest,
  CompleteTicketResponse,
  CancelTicketRequest,
  CancelTicketResponse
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

  tickets = signal<TicketResponseDto[]>([]);
  isLoading = signal<boolean>(false);

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  /**
   * GET /api/tickets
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
      tap(() => {
        // Refresh ticket list after creation
        this.getTickets().subscribe();
      })
    );
  }

  /**
   * PUT /api/tickets/{ticketId}
   */
  updateTicket(ticketId: string, req: UpdateTicketRequest): Observable<UpdateTicketResponse> {
    return this.http.put<UpdateTicketResponse>(`${this.baseUrl}api/tickets/${ticketId}`, req).pipe(
      tap((updated) => {
        // Update local signal list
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
      })
    );
  }
}
