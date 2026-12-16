import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { DashboardPreset, DashboardSummaryResponse, DashboardTicketDto } from '../models/api.models';
import { SessionCacheService } from './session-cache.service';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  getSummary(preset?: DashboardPreset, from?: string, to?: string): Observable<DashboardSummaryResponse> {
    let params = new HttpParams();
    if (preset) {
      params = params.set('preset', preset);
      if (preset === 'custom' && from && to) {
        params = params.set('from', from).set('to', to);
      }
    }
    const hasParams = params.keys().length > 0;
    return this.http.get<DashboardSummaryResponse>(
      `${this.baseUrl}api/dashboard/summary`,
      hasParams ? { params } : undefined
    );
  }

  getTickets(): Observable<DashboardTicketDto[]> {
    return this.http.get<DashboardTicketDto[]>(`${this.baseUrl}api/dashboard/tickets`);
  }

  markSummaryDirty(): void {
    this.sessionCache.markDirty('dashboard:summary');
  }

  consumeSummaryDirty(): boolean {
    return this.sessionCache.consumeDirty('dashboard:summary');
  }
}
