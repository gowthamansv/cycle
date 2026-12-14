import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { DashboardSummaryResponse, DashboardTicketDto } from '../models/api.models';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  getSummary(): Observable<DashboardSummaryResponse> {
    return this.http.get<DashboardSummaryResponse>(`${this.baseUrl}api/dashboard/summary`);
  }

  getTickets(): Observable<DashboardTicketDto[]> {
    return this.http.get<DashboardTicketDto[]>(`${this.baseUrl}api/dashboard/tickets`);
  }
}
