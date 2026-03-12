import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BookInsightService } from './book-insight.service';
import { BookInsight } from '../models/book.model';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/api/v1/books`;

const mockInsight = (id = 'i1', bookId = 'b1'): BookInsight => ({
  id, bookId, chapterReference: 'Chapter 3', content: 'Key note.', createdAt: '2024-06-01T00:00:00Z'
});

describe('BookInsightService', () => {
  let service: BookInsightService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(BookInsightService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { httpMock.verify(); TestBed.resetTestingModule(); });

  it('getByBookId() should GET and update signal', () => {
    service.getByBookId('b1').subscribe();
    httpMock.expectOne(`${BASE}/b1/insights`).flush([mockInsight()]);
    expect(service.insights().length).toBe(1);
    expect(service.insights()[0].bookId).toBe('b1');
  });

  it('create() should POST and append to signal', () => {
    service.getByBookId('b1').subscribe();
    httpMock.expectOne(`${BASE}/b1/insights`).flush([mockInsight('i1')]);

    service.create('b1', 'Chapter 5', 'New note.').subscribe();
    const r = httpMock.expectOne(`${BASE}/b1/insights`);
    expect(r.request.method).toBe('POST');
    expect(r.request.body).toEqual({ chapterReference: 'Chapter 5', content: 'New note.' });
    r.flush(mockInsight('i2'));

    expect(service.insights().length).toBe(2);
  });

  it('delete() should DELETE and remove from signal', () => {
    service.getByBookId('b1').subscribe();
    httpMock.expectOne(`${BASE}/b1/insights`).flush([mockInsight('i1'), mockInsight('i2')]);

    service.delete('b1', 'i1').subscribe();
    const r = httpMock.expectOne(`${BASE}/b1/insights/i1`);
    expect(r.request.method).toBe('DELETE');
    r.flush(null);

    expect(service.insights().length).toBe(1);
    expect(service.insights()[0].id).toBe('i2');
  });
});
