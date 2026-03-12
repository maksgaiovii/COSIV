import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EnergyService } from './energy.service';
import { CreateEnergyLogRequest, EnergyLog } from '../models/energy-log.model';
import { environment } from '../../../environments/environment';
const API_URL = `${environment.apiUrl}/api/v1/energy-logs`;

const mockLog = (id = 'abc123'): EnergyLog => ({
  id,
  mentalEnergyLevel: 7,
  physicalEnergyLevel: 6,
  notes: 'test note',
  timestamp: '2024-06-01T08:00:00Z'
});

describe('EnergyService', () => {
  let service: EnergyService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(EnergyService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  describe('getAll()', () => {
    it('should GET all logs and update the signal', () => {
      const logs = [mockLog('id1'), mockLog('id2')];

      service.getAll().subscribe();

      const req = httpMock.expectOne(API_URL);
      expect(req.request.method).toBe('GET');
      req.flush(logs);

      expect(service.logs()).toEqual(logs);
      expect(service.logs().length).toBe(2);
    });

    it('should set signal to empty array when response is empty', () => {
      service.getAll().subscribe();

      const req = httpMock.expectOne(API_URL);
      req.flush([]);

      expect(service.logs()).toEqual([]);
    });
  });

  describe('create()', () => {
    it('should POST and append created log to the signal', () => {
      const request: CreateEnergyLogRequest = {
        mentalEnergyLevel: 8,
        physicalEnergyLevel: 7,
        notes: 'morning',
        timestamp: '2024-06-01T08:00:00Z'
      };
      const created = mockLog('new-id');

      service.create(request).subscribe();

      const req = httpMock.expectOne(API_URL);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(request);
      req.flush(created);

      expect(service.logs()).toContain(created);
      expect(service.logs().length).toBe(1);
    });

    it('should append to existing logs in the signal', () => {
      const existing = mockLog('existing');
      const created = mockLog('new-id');

      // seed signal via getAll
      service.getAll().subscribe();
      httpMock.expectOne(API_URL).flush([existing]);

      service.create({ mentalEnergyLevel: 5, physicalEnergyLevel: 4, notes: null, timestamp: '2024-06-01T09:00:00Z' }).subscribe();
      httpMock.expectOne(API_URL).flush(created);

      expect(service.logs().length).toBe(2);
      expect(service.logs().map(l => l.id)).toEqual(['existing', 'new-id']);
    });
  });

  describe('delete()', () => {
    it('should DELETE by id and remove log from the signal', () => {
      const logs = [mockLog('id1'), mockLog('id2')];

      service.getAll().subscribe();
      httpMock.expectOne(API_URL).flush(logs);

      service.delete('id1').subscribe();

      const req = httpMock.expectOne(`${API_URL}/id1`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null);

      expect(service.logs().length).toBe(1);
      expect(service.logs()[0].id).toBe('id2');
    });

    it('should leave signal unchanged if id does not exist', () => {
      const logs = [mockLog('id1')];

      service.getAll().subscribe();
      httpMock.expectOne(API_URL).flush(logs);

      service.delete('nonexistent').subscribe();
      httpMock.expectOne(`${API_URL}/nonexistent`).flush(null);

      expect(service.logs().length).toBe(1);
    });
  });
});
