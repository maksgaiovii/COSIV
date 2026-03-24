import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BookService } from './book.service';
import { Book, BookStatus, CreateBookRequest } from '../models/book.model';
import { environment } from '../../../environments/environment';

const API_URL = `${environment.apiUrl}/api/v1/books`;

const mockBook = (id = 'b1'): Book => ({
  id, title: 'Clean Code', author: 'Martin', status: BookStatus.WantToRead, requiredEnergyLevel: 6
});

describe('BookService', () => {
  let service: BookService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(BookService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { httpMock.verify(); TestBed.resetTestingModule(); });

  it('getAll() should GET and update signal', () => {
    const books = [mockBook('b1'), mockBook('b2')];
    service.getAll().subscribe();
    httpMock.expectOne(API_URL).flush(books);
    expect(service.books().length).toBe(2);
  });

  it('create() should POST with requiredEnergyLevel:0 and append to signal', () => {
    const req: CreateBookRequest = { title: 'DDD', author: 'Evans', status: BookStatus.Reading };
    const created = mockBook('new');
    service.create(req).subscribe();
    const r = httpMock.expectOne(API_URL);
    expect(r.request.method).toBe('POST');
    expect(r.request.body).toEqual({ ...req, requiredEnergyLevel: 0 });
    r.flush(created);
    expect(service.books()).toContain(created);
  });

  it('delete() should DELETE and remove from signal', () => {
    service.getAll().subscribe();
    httpMock.expectOne(API_URL).flush([mockBook('b1'), mockBook('b2')]);

    service.delete('b1').subscribe();
    const r = httpMock.expectOne(`${API_URL}/b1`);
    expect(r.request.method).toBe('DELETE');
    r.flush(null);

    expect(service.books().length).toBe(1);
    expect(service.books()[0].id).toBe('b2');
  });

  describe('updateStatus()', () => {
    it('should update signal optimistically before HTTP response', () => {
      service.getAll().subscribe();
      httpMock.expectOne(API_URL).flush([mockBook('b1')]);

      service.updateStatus('b1', BookStatus.Finished).subscribe();
      // Signal reflects new status immediately (before flush)
      expect(service.books()[0].status).toBe(BookStatus.Finished);

      httpMock.expectOne(`${API_URL}/b1`).flush(null);
      expect(service.books()[0].status).toBe(BookStatus.Finished);
    });

    it('should rollback signal on HTTP error', () => {
      service.getAll().subscribe();
      httpMock.expectOne(API_URL).flush([mockBook('b1')]);

      service.updateStatus('b1', BookStatus.Finished).subscribe({ error: () => {} });
      expect(service.books()[0].status).toBe(BookStatus.Finished); // optimistic

      httpMock.expectOne(`${API_URL}/b1`).flush('err', { status: 500, statusText: 'Server Error' });
      expect(service.books()[0].status).toBe(BookStatus.WantToRead); // rolled back
    });
  });
});
