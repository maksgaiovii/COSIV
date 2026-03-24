import { Component, computed, inject, signal, viewChild, ElementRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CalendarService } from '../../../../core/services/calendar.service';
import { CalendarEvent } from '../../../../core/models/calendar-event.model';

export type CalendarView = 'day' | 'week';

interface DayGroup {
  date: Date;
  dateLabel: string;
  events: CalendarEvent[];
}

@Component({
  selector: 'app-calendar-timeline',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './calendar-timeline.component.html',
  styleUrl: './calendar-timeline.component.css'
})
export class CalendarTimelineComponent {
  readonly calendarService = inject(CalendarService);
  private readonly fb      = inject(FormBuilder);

  readonly view          = signal<CalendarView>('week');
  readonly selectedEvent = signal<CalendarEvent | null>(null);
  readonly saving        = signal(false);

  // Drum picker state
  readonly startHour = signal(0);
  readonly startMin  = signal(0);
  readonly endHour   = signal(0);
  readonly endMin    = signal(0);

  readonly hours   = Array.from({ length: 24 }, (_, i) => i);
  readonly minutes = Array.from({ length: 60 }, (_, i) => i);

  // Scroll container refs (resolved after modal renders)
  readonly startHourEl = viewChild<ElementRef<HTMLElement>>('startHourEl');
  readonly startMinEl  = viewChild<ElementRef<HTMLElement>>('startMinEl');
  readonly endHourEl   = viewChild<ElementRef<HTMLElement>>('endHourEl');
  readonly endMinEl    = viewChild<ElementRef<HTMLElement>>('endMinEl');

  private readonly _scrollTimers: Record<string, ReturnType<typeof setTimeout>> = {};

  readonly editForm = this.fb.group({
    summary:     ['', Validators.required],
    description: [''],
    startTime:   ['', Validators.required],
    endTime:     ['', Validators.required]
  });

  private readonly _allGroups = computed<DayGroup[]>(() => {
    const today = this._startOfDay(new Date());
    const map   = new Map<string, DayGroup>();

    for (const event of this.calendarService.events()) {
      const d   = new Date(event.start);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

      if (!map.has(key)) {
        const date      = this._startOfDay(d);
        const diffDays  = Math.round((date.getTime() - today.getTime()) / 86_400_000);
        const dateLabel = diffDays === 0 ? 'Today'
                        : diffDays === 1 ? 'Tomorrow'
                        : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
        map.set(key, { date, dateLabel, events: [] });
      }
      map.get(key)!.events.push(event);
    }

    return [...map.values()].sort((a, b) => a.date.getTime() - b.date.getTime());
  });

  readonly groupedEvents = computed<DayGroup[]>(() => {
    const all = this._allGroups();
    if (this.view() === 'day') {
      const today = this._startOfDay(new Date()).getTime();
      return all.filter(g => g.date.getTime() === today);
    }
    return all;
  });

  ngOnInit() {
    this.calendarService.getWeeklyEvents().subscribe({
      error: (err) => { if (err.status !== 401 && err.status !== 404) console.error(err); }
    });
  }

  selectEvent(event: CalendarEvent) {
    this.selectedEvent.set(event);
    const d1 = new Date(event.start);
    const d2 = new Date(event.end);
    this.startHour.set(d1.getHours());
    this.startMin.set(d1.getMinutes());
    this.endHour.set(d2.getHours());
    this.endMin.set(d2.getMinutes());
    this.editForm.patchValue({
      summary:     event.summary,
      description: event.description,
      startTime:   this.toDatetimeLocal(event.start),
      endTime:     this.toDatetimeLocal(event.end)
    });
    // Scroll drums after Angular renders the modal
    setTimeout(() => {
      this._scrollTo(this.startHourEl()?.nativeElement, d1.getHours());
      this._scrollTo(this.startMinEl()?.nativeElement, d1.getMinutes());
      this._scrollTo(this.endHourEl()?.nativeElement, d2.getHours());
      this._scrollTo(this.endMinEl()?.nativeElement, d2.getMinutes());
    });
  }

  closeEdit() {
    this.selectedEvent.set(null);
    this.editForm.reset();
  }

  save() {
    if (this.editForm.invalid || !this.selectedEvent()) return;
    this.saving.set(true);
    const { summary, description, startTime, endTime } = this.editForm.getRawValue();
    this.calendarService.updateEvent(
      this.selectedEvent()!.id,
      summary!,
      description ?? '',
      this.fromDatetimeLocal(startTime!),
      this.fromDatetimeLocal(endTime!)
    ).subscribe({
      next:  () => { this.saving.set(false); this.closeEdit(); },
      error: () => this.saving.set(false)
    });
  }

  onDrumScroll(field: 'startHour' | 'startMin' | 'endHour' | 'endMin', el: HTMLElement): void {
    clearTimeout(this._scrollTimers[field]);
    this._scrollTimers[field] = setTimeout(() => {
      const max = field.endsWith('Hour') ? 23 : 59;
      const val = Math.min(max, Math.max(0, Math.round(el.scrollTop / 32)));
      if      (field === 'startHour') this.startHour.set(val);
      else if (field === 'startMin')  this.startMin.set(val);
      else if (field === 'endHour')   this.endHour.set(val);
      else                            this.endMin.set(val);
      this._syncTimeToForm(field.startsWith('start') ? 'start' : 'end');
    }, 80);
  }

  clickDrum(el: HTMLElement, value: number): void {
    el.scrollTo({ top: value * 32, behavior: 'smooth' });
  }

  /** ISO → "YYYY-MM-DDTHH:mm" in local time for datetime-local input */
  toDatetimeLocal(iso: string): string {
    const d   = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  /** datetime-local value → UTC ISO string */
  fromDatetimeLocal(val: string): string {
    return new Date(val).toISOString();
  }

  private _syncTimeToForm(which: 'start' | 'end'): void {
    const ctrl     = which === 'start' ? 'startTime' : 'endTime';
    const h        = which === 'start' ? this.startHour() : this.endHour();
    const m        = which === 'start' ? this.startMin()  : this.endMin();
    const existing = (this.editForm.get(ctrl)!.value as string) ?? '';
    const datePart = existing.split('T')[0] ?? '';
    const pad      = (n: number) => String(n).padStart(2, '0');
    this.editForm.patchValue({ [ctrl]: `${datePart}T${pad(h)}:${pad(m)}` });
  }

  private _scrollTo(el: HTMLElement | undefined, index: number): void {
    el?.scrollTo({ top: index * 32 });
  }

  private _startOfDay(d: Date): Date {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
}
