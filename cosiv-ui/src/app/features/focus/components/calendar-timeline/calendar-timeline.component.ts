import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CalendarService } from '../../../../core/services/calendar.service';
import { CalendarEvent } from '../../../../core/models/calendar-event.model';

interface DayGroup {
  date: Date;
  dateLabel: string;
  events: CalendarEvent[];
}

@Component({
  selector: 'app-calendar-timeline',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './calendar-timeline.component.html'
})
export class CalendarTimelineComponent {
  readonly calendarService = inject(CalendarService);
  private readonly fb      = inject(FormBuilder);

  readonly selectedEvent = signal<CalendarEvent | null>(null);
  readonly saving        = signal(false);

  readonly editForm = this.fb.group({
    summary:     ['', Validators.required],
    description: ['']
  });

  readonly groupedEvents = computed<DayGroup[]>(() => {
    const today    = this._startOfDay(new Date());
    const tomorrow = new Date(today.getTime() + 86_400_000);

    const map = new Map<string, DayGroup>();

    for (const event of this.calendarService.events()) {
      const d   = new Date(event.start);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

      if (!map.has(key)) {
        const date       = this._startOfDay(d);
        const diffDays   = Math.round((date.getTime() - today.getTime()) / 86_400_000);
        const dateLabel  = diffDays === 0 ? 'Today'
                         : diffDays === 1 ? 'Tomorrow'
                         : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
        map.set(key, { date, dateLabel, events: [] });
      }
      map.get(key)!.events.push(event);
    }

    return [...map.values()].sort((a, b) => a.date.getTime() - b.date.getTime());
  });

  ngOnInit() {
    this.calendarService.getWeeklyEvents().subscribe({
      error: (err) => { if (err.status !== 401 && err.status !== 404) console.error(err); }
    });
  }

  selectEvent(event: CalendarEvent) {
    this.selectedEvent.set(event);
    this.editForm.patchValue({ summary: event.summary, description: event.description });
  }

  closeEdit() {
    this.selectedEvent.set(null);
    this.editForm.reset();
  }

  save() {
    if (this.editForm.invalid || !this.selectedEvent()) return;
    this.saving.set(true);
    const { summary, description } = this.editForm.getRawValue();
    this.calendarService.updateEvent(this.selectedEvent()!.id, summary!, description ?? '').subscribe({
      next:  () => { this.saving.set(false); this.closeEdit(); },
      error: () => this.saving.set(false)
    });
  }

  private _startOfDay(d: Date): Date {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
}
