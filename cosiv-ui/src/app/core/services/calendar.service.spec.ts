import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CalendarService } from './calendar.service';
import { CalendarEvent } from '../models/calendar-event.model';
import { environment } from '../../../environments/environment';

const API_URL = `${environment.apiUrl}/api/v1/calendar/events`;

const mockEvent = (id = 'ev1'): CalendarEvent => ({
  id,
  summary: `Event ${id}`,
  description: `Desc ${id}`,
  start: '2026-03-24T09:00:00Z',
  end:   '2026-03-24T10:00:00Z',
  htmlLink: `https://calendar.google.com/event?eid=${id}`
});

describe('CalendarService', () => {
  let service: CalendarService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CalendarService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { httpMock.verify(); TestBed.resetTestingModule(); });

  describe('getTodayEvents()', () => {
    it('should GET with start/end query params and update the signal', () => {
      const events = [mockEvent('ev1'), mockEvent('ev2')];

      service.getTodayEvents().subscribe();

      const req = httpMock.expectOne(r => r.url === API_URL);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.has('start')).toBe(true);
      expect(req.request.params.has('end')).toBe(true);
      req.flush(events);

      expect(service.events()).toEqual(events);
      expect(service.events().length).toBe(2);
    });

    it('should set signal to empty array when no events', () => {
      service.getTodayEvents().subscribe();
      httpMock.expectOne(r => r.url === API_URL).flush([]);
      expect(service.events()).toEqual([]);
    });

    it('start param is midnight of today', () => {
      service.getTodayEvents().subscribe();
      const req = httpMock.expectOne(r => r.url === API_URL);
      const start = new Date(req.request.params.get('start')!);
      expect(start.getHours()).toBe(0);
      expect(start.getMinutes()).toBe(0);
      req.flush([]);
    });
  });

  describe('updateEvent()', () => {
    it('should PUT to the event URL and update the item in the signal', () => {
      const original = mockEvent('ev1');
      service.getTodayEvents().subscribe();
      httpMock.expectOne(r => r.url === API_URL).flush([original, mockEvent('ev2')]);

      const updated = { ...original, summary: 'Updated', description: 'New desc' };
      service.updateEvent('ev1', 'Updated', 'New desc').subscribe();

      const req = httpMock.expectOne(`${API_URL}/ev1`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body.summary).toBe('Updated');
      expect(req.request.body.description).toBe('New desc');
      expect(req.request.body.start).toBe(original.start);
      expect(req.request.body.end).toBe(original.end);
      req.flush(updated);

      expect(service.events()[0].summary).toBe('Updated');
      expect(service.events()[1].id).toBe('ev2');
    });
  });
});
