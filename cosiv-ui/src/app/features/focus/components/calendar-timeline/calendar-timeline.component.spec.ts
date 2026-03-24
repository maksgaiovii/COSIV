import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CalendarTimelineComponent } from './calendar-timeline.component';
import { CalendarService } from '../../../../core/services/calendar.service';
import { CalendarEvent } from '../../../../core/models/calendar-event.model';

// Local-time ISO string for a given day offset from today
function localIso(dayOffset: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

const mockEvent = (id: string, dayOffset = 0): CalendarEvent => ({
  id,
  summary:   `Event ${id}`,
  description: `Desc ${id}`,
  start:     localIso(dayOffset, 9),
  end:       localIso(dayOffset, 10),
  htmlLink:  `https://calendar.google.com/event?eid=${id}`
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

  beforeEach(() => {
    TestBed.resetTestingModule();
    mockService = createMockService();

    TestBed.configureTestingModule({
      imports: [CalendarTimelineComponent],
      providers: [{ provide: CalendarService, useValue: mockService }]
    });

    fixture = TestBed.createComponent(CalendarTimelineComponent);
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('should create', () => expect(fixture.componentInstance).toBeTruthy());

  it('should call getWeeklyEvents on init', () => {
    expect(mockService.getWeeklyEvents).toHaveBeenCalledOnce();
  });

  it('should show empty-state when no events', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="empty-state"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="timeline-event"]')).toBeNull();
  });

  it('should render events grouped by day', () => {
    mockService._eventsSignal.set([
      mockEvent('ev1', 0),
      mockEvent('ev2', 0),
      mockEvent('ev3', 2)
    ]);
    fixture.detectChanges();

    const events = fixture.nativeElement.querySelectorAll('[data-testid="timeline-event"]');
    expect(events.length).toBe(3);
  });

  it('should label today\'s group as "Today"', () => {
    mockService._eventsSignal.set([mockEvent('ev1', 0)]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Today');
  });

  it('should label tomorrow\'s group as "Tomorrow"', () => {
    mockService._eventsSignal.set([mockEvent('ev1', 1)]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Tomorrow');
  });

  it('should not render a day header for days with no events', () => {
    mockService._eventsSignal.set([mockEvent('ev1', 0), mockEvent('ev2', 3)]);
    fixture.detectChanges();

    // Day 1 and Day 2 have no events — only 2 day headers should appear
    const headers = fixture.nativeElement.querySelectorAll('.sticky');
    expect(headers.length).toBe(2);
  });

  it('should show edit form when an event is clicked', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-testid="timeline-event"]').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="edit-form"]')).toBeTruthy();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('[data-testid="summary-input"]');
    expect(input.value).toBe('Event ev1');
  });

  it('should call updateEvent and hide form on save', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-testid="timeline-event"]').click();
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-testid="save-btn"]').click();
    fixture.detectChanges();

    expect(mockService.updateEvent).toHaveBeenCalledWith('ev1', 'Event ev1', 'Desc ev1');
    expect(fixture.nativeElement.querySelector('[data-testid="edit-form"]')).toBeNull();
  });

  it('should hide edit form when Cancel is clicked', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-testid="timeline-event"]').click();
    fixture.detectChanges();

    const cancel: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="edit-form"] button[type="button"]');
    cancel.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="edit-form"]')).toBeNull();
  });

  describe('groupedEvents()', () => {
    it('should return one group per distinct day', () => {
      mockService._eventsSignal.set([
        mockEvent('a', 0), mockEvent('b', 0), mockEvent('c', 2)
      ]);
      fixture.detectChanges();

      expect(fixture.componentInstance.groupedEvents().length).toBe(2);
    });

    it('should sort groups chronologically', () => {
      mockService._eventsSignal.set([mockEvent('later', 3), mockEvent('earlier', 0)]);
      fixture.detectChanges();

      const groups = fixture.componentInstance.groupedEvents();
      expect(groups[0].dateLabel).toBe('Today');
    });

    it('should assign correct labels', () => {
      mockService._eventsSignal.set([
        mockEvent('a', 0),
        mockEvent('b', 1),
        mockEvent('c', 5)
      ]);
      fixture.detectChanges();

      const labels = fixture.componentInstance.groupedEvents().map(g => g.dateLabel);
      expect(labels[0]).toBe('Today');
      expect(labels[1]).toBe('Tomorrow');
      expect(labels[2]).toMatch(/^\w{3},?\s\d{1,2}\s\w{3}$/); // e.g. "Sun 29 Mar"
    });
  });
});
