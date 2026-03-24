import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AiScheduleResponse, AiScheduleSlot } from '../models/ai-schedule.model';
import { CalendarEvent } from '../models/calendar-event.model';

@Injectable({ providedIn: 'root' })
export class AssistantService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/v1/assistant`;

  generateSchedule(targetDate: Date = new Date()) {
    return this.http.post<AiScheduleResponse>(`${this.base}/schedule/generate`, {
      targetDate: targetDate.toISOString()
    });
  }

  syncSchedule(targetDate: Date, slots: AiScheduleSlot[]) {
    return this.http.post<CalendarEvent[]>(`${this.base}/schedule/sync`, {
      targetDate: targetDate.toISOString(),
      slots
    });
  }
}
