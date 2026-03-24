import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CalendarService } from '../../../../core/services/calendar.service';
import { CalendarEvent } from '../../../../core/models/calendar-event.model';

@Component({
  selector: 'app-calendar-timeline',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './calendar-timeline.component.html'
})
export class CalendarTimelineComponent implements OnInit {
  readonly calendarService = inject(CalendarService);
  private readonly fb = inject(FormBuilder);

  readonly selectedEvent = signal<CalendarEvent | null>(null);
  readonly saving = signal(false);

  readonly editForm = this.fb.group({
    summary:     ['', Validators.required],
    description: ['']
  });

  ngOnInit() {
    this.calendarService.getTodayEvents().subscribe({
      error: (err) => { if (err.status !== 401 && err.status !== 404) console.error(err); }
    });
  }

  selectEvent(event: CalendarEvent) {
    this.selectedEvent.set(event);
    this.editForm.patchValue({ summary: event.summary, description: event.description });
  }

  save() {
    if (this.editForm.invalid || !this.selectedEvent()) return;
    this.saving.set(true);
    const { summary, description } = this.editForm.getRawValue();
    this.calendarService.updateEvent(this.selectedEvent()!.id, summary!, description ?? '').subscribe({
      next: () => { this.saving.set(false); this.selectedEvent.set(null); },
      error: () => this.saving.set(false)
    });
  }
}
