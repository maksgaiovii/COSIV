import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateEnergyLogRequest, EnergyLog } from '../models/energy-log.model';
import { EnergyTrend } from '../models/energy-trend.model';

@Injectable({ providedIn: 'root' })
export class EnergyService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/v1/energy-logs`;

  private readonly _logs = signal<EnergyLog[]>([]);
  readonly logs = computed(() => this._logs());

  getAll() {
    return this.http.get<EnergyLog[]>(this.apiUrl).pipe(
      tap(logs => this._logs.set(logs))
    );
  }

  create(request: CreateEnergyLogRequest) {
    return this.http.post<EnergyLog>(this.apiUrl, request).pipe(
      tap(created => this._logs.update(current => [...current, created]))
    );
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this._logs.update(current => current.filter(log => log.id !== id)))
    );
  }

  getTrends(days: number = 7) {
    return this.http.get<EnergyTrend[]>(`${this.apiUrl}/trends`, { params: { days } });
  }
}
