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
  readonly startHour     = signal(0);
  readonly startMin      = signal(0);
  readonly endHour       = signal(0);
  readonly endMin        = signal(0);

  // Editable text display (kept in sync with drum signals)
  readonly startTimeText = signal('00:00');
  readonly endTimeText   = signal('00:00');

  readonly hours   = Array.from({ length: 24 }, (_, i) => i);
  readonly minutes = Array.from({ length: 60 }, (_, i) => i);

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
    this.startTimeText.set(`${this.pad(d1.getHours())}:${this.pad(d1.getMinutes())}`);
    this.endTimeText.set(`${this.pad(d2.getHours())}:${this.pad(d2.getMinutes())}`);
    this.editForm.patchValue({
      summary:     event.summary,
      description: event.description,
      startTime:   this.toDatetimeLocal(event.start),
      endTime:     this.toDatetimeLocal(event.end)
    });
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

  /** Fired when a drum column scrolls horizontally */
  onDrumScroll(field: 'startHour' | 'startMin' | 'endHour' | 'endMin', el: HTMLElement): void {
    clearTimeout(this._scrollTimers[field]);
    this._scrollTimers[field] = setTimeout(() => {
      const max = field.endsWith('Hour') ? 23 : 59;
      const val = Math.min(max, Math.max(0, Math.round(el.scrollLeft / 32)));
      if      (field === 'startHour') this.startHour.set(val);
      else if (field === 'startMin')  this.startMin.set(val);
      else if (field === 'endHour')   this.endHour.set(val);
      else                            this.endMin.set(val);
      this._syncTimeToForm(field.startsWith('start') ? 'start' : 'end');
    }, 80);
  }

  /** Smooth-scroll a drum to an item by value when user clicks it */
  clickDrum(el: HTMLElement, value: number): void {
    el.scrollTo({ left: value * 32, behavior: 'smooth' });
  }

  /** Direct text input — accepted on blur/enter; updates drums + form */
  onTimeInput(which: 'start' | 'end', event: Event): void {
    const raw   = (event.target as HTMLInputElement).value.trim();
    const match = raw.match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return;
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    if (h > 23 || m > 59) return;

    if (which === 'start') {
      this.startHour.set(h);
      this.startMin.set(m);
    } else {
      this.endHour.set(h);
      this.endMin.set(m);
    }
    this._syncTimeToForm(which);
    // Scroll drums to reflect typed value
    setTimeout(() => {
      if (which === 'start') {
        this._scrollTo(this.startHourEl()?.nativeElement, h);
        this._scrollTo(this.startMinEl()?.nativeElement, m);
      } else {
        this._scrollTo(this.endHourEl()?.nativeElement, h);
        this._scrollTo(this.endMinEl()?.nativeElement, m);
      }
    });
  }

  pad(n: number): string { return String(n).padStart(2, '0'); }

  /** ISO → "YYYY-MM-DDTHH:mm" in local time */
  toDatetimeLocal(iso: string): string {
    const d = new Date(iso);
    return `${d.getFullYear()}-${this.pad(d.getMonth() + 1)}-${this.pad(d.getDate())}T${this.pad(d.getHours())}:${this.pad(d.getMinutes())}`;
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
    this.editForm.patchValue({ [ctrl]: `${datePart}T${this.pad(h)}:${this.pad(m)}` });
    if (which === 'start') this.startTimeText.set(`${this.pad(h)}:${this.pad(m)}`);
    else                   this.endTimeText.set(`${this.pad(h)}:${this.pad(m)}`);
  }

  private _scrollTo(el: HTMLElement | undefined, index: number): void {
    el?.scrollTo({ left: index * 32 });
  }

  private _startOfDay(d: Date): Date {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
}
