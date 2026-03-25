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

  getWeeklyEvents() {
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end   = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);
    return this.http.get<CalendarEvent[]>(this.apiUrl, {
      params: { start: start.toISOString(), end: end.toISOString() }
    }).pipe(tap(events => this._events.set(events)));
  }

  createEvent(summary: string, description: string, start: Date, end: Date) {
    return this.http.post<CalendarEvent>(this.apiUrl, { summary, description, start, end });
  }

  updateEvent(id: string, summary: string, description: string, start: string, end: string) {
    const body: UpdateEventRequest = { summary, description, start, end };
    return this.http.put<CalendarEvent>(`${this.apiUrl}/${id}`, body).pipe(
      tap(updated => this._events.update(evs => evs.map(e => e.id === id ? updated : e)))
    );
  }
}
