import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CalendarTimelineComponent } from './calendar-timeline.component';
import { CalendarService } from '../../../../core/services/calendar.service';
import { CalendarEvent } from '../../../../core/models/calendar-event.model';

const mockEvent = (id = 'ev1'): CalendarEvent => ({
  id,
  summary: `Event ${id}`,
  description: `Desc ${id}`,
  start: '2026-03-24T09:00:00.000Z',
  end:   '2026-03-24T10:00:00.000Z',
  htmlLink: `https://calendar.google.com/event?eid=${id}`
});

function createMockService(events: CalendarEvent[] = []) {
  const _events = signal<CalendarEvent[]>(events);
  return {
    events: _events.asReadonly(),
    _eventsSignal: _events,
    getTodayEvents: vi.fn().mockReturnValue(of(events)),
    updateEvent: vi.fn().mockReturnValue(of(null))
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

  it('should call getTodayEvents on init', () => {
    expect(mockService.getTodayEvents).toHaveBeenCalledOnce();
  });

  it('should show empty-state when no events', () => {
    expect(fixture.nativeElement.textContent).toContain('No events scheduled');
    expect(fixture.nativeElement.querySelector('[data-testid="timeline-event"]')).toBeNull();
  });

  it('should render timeline events when signal has data', () => {
    mockService._eventsSignal.set([mockEvent('ev1'), mockEvent('ev2')]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('[data-testid="timeline-event"]');
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('Event ev1');
    expect(items[1].textContent).toContain('Event ev2');
  });

  it('should show edit form when an event is clicked', () => {
    mockService._eventsSignal.set([mockEvent('ev1')]);
    fixture.detectChanges();

    const item: HTMLElement = fixture.nativeElement.querySelector('[data-testid="timeline-event"]');
    item.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="edit-form"]')).toBeTruthy();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('[data-testid="summary-input"]');
    expect(input.value).toBe('Event ev1');
  });

  it('should call updateEvent and hide form on save', () => {
    const ev = mockEvent('ev1');
    mockService._eventsSignal.set([ev]);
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
    expect(fixture.nativeElement.querySelector('[data-testid="edit-form"]')).toBeTruthy();

    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('[data-testid="edit-form"] button[type="button"]');
    buttons[0].click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="edit-form"]')).toBeNull();
  });

  describe('calculatePosition()', () => {
    let component: CalendarTimelineComponent;

    beforeEach(() => { component = fixture.componentInstance; });

    it('should return top and height as px strings for a 1-hour event', () => {
      // Use local-time strings (no Z) so getHours() returns exactly 9
      const pos = component.calculatePosition(
        '2026-03-24T09:00:00',
        '2026-03-24T10:00:00'
      );
      expect(pos.top).toBe('540px');   // 9h * 60 = 540
      expect(pos.height).toBe('60px'); // 60 min = 60px
    });

    it('should enforce minimum height of 20px for very short events', () => {
      const pos = component.calculatePosition(
        '2026-03-24T09:00:00',
        '2026-03-24T09:05:00'  // 5 min → 5px, clamped to 20px
      );
      expect(pos.height).toBe('20px');
    });

    it('should calculate correct top for midnight event', () => {
      const pos = component.calculatePosition(
        '2026-03-24T00:00:00',
        '2026-03-24T00:30:00'
      );
      expect(pos.top).toBe('0px');
      expect(pos.height).toBe('30px');
    });

    it('nowTopPx should be initialised with a non-negative number', () => {
      expect(component.nowTopPx()).toBeGreaterThanOrEqual(0);
      expect(component.nowTopPx()).toBeLessThan(1440);
    });
  });
});
