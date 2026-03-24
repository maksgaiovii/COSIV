import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CalendarEvent, UpdateEventRequest } from '../models/calendar-event.model';

@Injectable({ providedIn: 'root' })
export class CalendarService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/v1/calendar/events`;

  private readonly _events = signal<CalendarEvent[]>([]);
  readonly events = computed(() => this._events());

  getTodayEvents() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    return this.http.get<CalendarEvent[]>(this.apiUrl, {
      params: { start: start.toISOString(), end: end.toISOString() }
    }).pipe(tap(events => this._events.set(events)));
  }

  updateEvent(id: string, summary: string, description: string) {
    const existing = this._events().find(e => e.id === id)!;
    const body: UpdateEventRequest = { summary, description, start: existing.start, end: existing.end };
    return this.http.put<CalendarEvent>(`${this.apiUrl}/${id}`, body).pipe(
      tap(updated => this._events.update(evs => evs.map(e => e.id === id ? updated : e)))
    );
  }
}
