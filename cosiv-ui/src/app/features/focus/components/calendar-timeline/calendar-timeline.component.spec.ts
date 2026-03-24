import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CalendarTimelineComponent } from './calendar-timeline.component';
import { CalendarService } from '../../../../core/services/calendar.service';
import { CalendarEvent } from '../../../../core/models/calendar-event.model';

function localIso(dayOffset: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

const mockEvent = (id: string, dayOffset = 0): CalendarEvent => ({
  id,
  summary:     `Event ${id}`,
  description: `Desc ${id}`,
  start:       localIso(dayOffset, 9),
  end:         localIso(dayOffset, 10),
  htmlLink:    `https://calendar.google.com/event?eid=${id}`
});

function createMockService(events: CalendarEvent[] = []) {
  const _events = signal<CalendarEvent[]>(events);
  return {
    events:          _events.asReadonly(),
    _eventsSignal:   _events,
    getWeeklyEvents: vi.fn().mockReturnValue(of(events)),
    updateEvent:     vi.fn().mockReturnValue(of(null))
  };
}

describe('CalendarTimelineComponent', () => {
  let fixture: ComponentFixture<CalendarTimelineComponent>;
  let mockService: ReturnType<typeof createMockService>;
  let component: CalendarTimelineComponent;

  beforeEach(() => {
    TestBed.resetTestingModule();
    mockService = createMockService();
    TestBed.configureTestingModule({
      imports: [CalendarTimelineComponent],
      providers: [{ provide: CalendarService, useValue: mockService }]
    });
    fixture   = TestBed.createComponent(CalendarTimelineComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('should create', () => expect(component).toBeTruthy());

  it('should call getWeeklyEvents on init', () => {
    expect(mockService.getWeeklyEvents).toHaveBeenCalledOnce();
  });

  // ── View toggle ────────────────────────────────────────────────────────

  it('should default to week view', () => {
    expect(component.view()).toBe('week');
  });

  it('day button switches to day view', () => {
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="view-day-btn"]');
    btn.click();
    fixture.detectChanges();
    expect(component.view()).toBe('day');
  });

  it('week button switches to week view', () => {
    component.view.set('day');
    fixture.detectChanges();
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="view-week-btn"]');
    btn.click();
    fixture.detectChanges();
    expect(component.view()).toBe('week');
  });

  it('day view filters to today only', () => {
    mockService._eventsSignal.set([mockEvent('today', 0), mockEvent('future', 3)]);
    component.view.set('day');
    fixture.detectChanges();

    const events = fixture.nativeElement.querySelectorAll('[data-testid="timeline-event"]');
    expect(events.length).toBe(1);
    expect(events[0].textContent).toContain('Event today');
  });

  it('week view shows all days', () => {
    mockService._eventsSignal.set([mockEvent('a', 0), mockEvent('b', 3)]);
    component.view.set('week');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="timeline-event"]').length).toBe(2);
  });

  // ── Empty state ────────────────────────────────────────────────────────

  it('should show empty-state when no events', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="empty-state"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="timeline-event"]')).toBeNull();
  });

  // ── Grouping ───────────────────────────────────────────────────────────

  it('should render events grouped by day', () => {
    mockService._eventsSignal.set([mockEvent('a', 0), mockEvent('b', 0), mockEvent('c', 2)]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="timeline-event"]').length).toBe(3);
  });

  it('should label today as "Today"', () => {
    mockService._eventsSignal.set([mockEvent('a', 0)]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Today');
  });

  it('should label tomorrow as "Tomorrow"', () => {
    mockService._eventsSignal.set([mockEvent('a', 1)]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Tomorrow');
  });

  // ── Modal ──────────────────────────────────────────────────────────────

  it('should show modal when an event is clicked', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-testid="timeline-event"]').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="edit-form"]')).toBeTruthy();
  });

  it('should pre-fill summary and drum signals in the modal', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-testid="timeline-event"]').click();
    fixture.detectChanges();

    const summary: HTMLInputElement = fixture.nativeElement.querySelector('[data-testid="summary-input"]');
    expect(summary.value).toBe('Event ev1');
    // Drum signals reflect the local hour/minute of the event (09:00 local)
    expect(component.startHour()).toBe(9);
    expect(component.startMin()).toBe(0);
    expect(component.endHour()).toBe(10);
    expect(component.endMin()).toBe(0);
    // Form controls hold the full datetime-local string
    expect(component.editForm.get('startTime')!.value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(component.editForm.get('endTime')!.value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it('should call updateEvent with start/end and hide modal on save', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-testid="timeline-event"]').click();
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-testid="save-btn"]').click();
    fixture.detectChanges();

    expect(mockService.updateEvent).toHaveBeenCalledWith(
      'ev1',
      'Event ev1',
      'Desc ev1',
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/)
    );
    expect(fixture.nativeElement.querySelector('[data-testid="edit-form"]')).toBeNull();
  });

  it('should hide modal when Cancel is clicked', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-testid="timeline-event"]').click();
    fixture.detectChanges();

    const cancel: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="edit-form"] button[type="button"]');
    cancel.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="edit-form"]')).toBeNull();
  });

  // ── Direct text input ─────────────────────────────────────────────────

  it('onTimeInput updates signals and form when value is valid', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="timeline-event"]').click();
    fixture.detectChanges();

    const fakeEvent = { target: { value: '14:45' } } as unknown as Event;
    component.onTimeInput('start', fakeEvent);

    expect(component.startHour()).toBe(14);
    expect(component.startMin()).toBe(45);
    expect(component.startTimeText()).toBe('14:45');
    expect(component.editForm.get('startTime')!.value).toContain('T14:45');
  });

  it('onTimeInput ignores invalid values', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="timeline-event"]').click();
    fixture.detectChanges();

    const before = component.startHour();
    const fakeEvent = { target: { value: 'not-a-time' } } as unknown as Event;
    component.onTimeInput('start', fakeEvent);
    expect(component.startHour()).toBe(before);
  });

  // ── toDatetimeLocal helper ─────────────────────────────────────────────

  it('toDatetimeLocal should return YYYY-MM-DDTHH:mm format', () => {
    const result = component.toDatetimeLocal(localIso(0, 9, 30));
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  // ── groupedEvents ──────────────────────────────────────────────────────

  describe('groupedEvents()', () => {
    it('should return one group per distinct day', () => {
      mockService._eventsSignal.set([mockEvent('a', 0), mockEvent('b', 0), mockEvent('c', 2)]);
      fixture.detectChanges();
      expect(component.groupedEvents().length).toBe(2);
    });

    it('should sort groups chronologically', () => {
      mockService._eventsSignal.set([mockEvent('later', 3), mockEvent('earlier', 0)]);
      fixture.detectChanges();
      expect(component.groupedEvents()[0].dateLabel).toBe('Today');
    });
  });
});
