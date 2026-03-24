import { TestBed, ComponentFixture } from '@angular/core/testing';
import { computed, signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { provideRouter } from '@angular/router';
import { LibraryComponent } from './library.component';
import { BookService } from '../../core/services/book.service';
import { Book, BookStatus } from '../../core/models/book.model';

const mockBook = (id: string, status = BookStatus.WantToRead): Book => ({
  id, title: 'Clean Code', author: 'Martin', status, requiredEnergyLevel: 0
});

function createMockService(books: Book[] = []) {
  const booksSignal = signal<Book[]>(books);
  return {
    books: computed(() => booksSignal()),
    currentlyReadingCount: computed(() => booksSignal().filter(b => b.status === BookStatus.Reading).length),
    finishedCount: computed(() => booksSignal().filter(b => b.status === BookStatus.Finished).length),
    _booksSignal: booksSignal,
    getAll: vi.fn().mockReturnValue(of([])),
    create: vi.fn().mockReturnValue(of(mockBook('new'))),
    delete: vi.fn().mockReturnValue(of(undefined)),
    updateStatus: vi.fn().mockReturnValue(of(undefined))
  };
}

describe('LibraryComponent', () => {
  let fixture: ComponentFixture<LibraryComponent>;
  let component: LibraryComponent;
  let mockService: ReturnType<typeof createMockService>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    mockService = createMockService();
    TestBed.configureTestingModule({
      imports: [LibraryComponent],
      providers: [
        { provide: BookService, useValue: mockService },
        provideRouter([])
      ]
    });
    fixture = TestBed.createComponent(LibraryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('should create and call getAll on init', () => {
    expect(component).toBeTruthy();
    expect(mockService.getAll).toHaveBeenCalledOnce();
  });

  it('should show empty state when no books', () => {
    expect(fixture.nativeElement.textContent).toContain('No books yet');
  });

  it('should display stats cards', () => {
    expect(fixture.nativeElement.textContent).toContain('Currently Reading');
    expect(fixture.nativeElement.textContent).toContain('Finished');
  });

  it('should reflect currentlyReadingCount from service', () => {
    TestBed.resetTestingModule();
    const service = createMockService([mockBook('b1', BookStatus.Reading), mockBook('b2', BookStatus.Reading)]);
    TestBed.configureTestingModule({
      imports: [LibraryComponent],
      providers: [{ provide: BookService, useValue: service }, provideRouter([])]
    });
    fixture = TestBed.createComponent(LibraryComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('2');
  });

  it('should render book cards when signal has data', () => {
    TestBed.resetTestingModule();
    const service = createMockService([mockBook('b1'), mockBook('b2')]);
    TestBed.configureTestingModule({
      imports: [LibraryComponent],
      providers: [{ provide: BookService, useValue: service }, provideRouter([])]
    });
    fixture = TestBed.createComponent(LibraryComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Clean Code');
  });

  it('form should be invalid when empty', () => {
    component.form.reset();
    expect(component.form.invalid).toBe(true);
  });

  it('should call create on valid submit (no energy field)', () => {
    component.form.setValue({ title: 'DDD', author: 'Evans', status: BookStatus.Reading });
    component.submit();
    expect(mockService.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'DDD', author: 'Evans', status: BookStatus.Reading })
    );
  });

  it('should not call create when form invalid', () => {
    component.form.reset();
    component.submit();
    expect(mockService.create).not.toHaveBeenCalled();
  });

  it('should call updateStatus with correct id and status', () => {
    component.onStatusChange('b1', String(BookStatus.Finished));
    expect(mockService.updateStatus).toHaveBeenCalledWith('b1', BookStatus.Finished);
  });

  it('should call delete with correct id', () => {
    TestBed.resetTestingModule();
    const service = createMockService([mockBook('del-id')]);
    TestBed.configureTestingModule({
      imports: [LibraryComponent],
      providers: [{ provide: BookService, useValue: service }, provideRouter([])]
    });
    fixture = TestBed.createComponent(LibraryComponent);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.rounded-xl.shadow-sm.p-5 button').click();
    expect(service.delete).toHaveBeenCalledWith('del-id');
  });

  // ── Tabs ──────────────────────────────────────────────────────────────────

  it('should default to All tab showing all books', () => {
    expect(component.activeTab()).toBeNull();
    expect(component.tabBooks()).toEqual(component.books());
  });

  it('switching tab filters books by status', () => {
    TestBed.resetTestingModule();
    const service = createMockService([
      mockBook('b1', BookStatus.Reading),
      mockBook('b2', BookStatus.Finished)
    ]);
    TestBed.configureTestingModule({
      imports: [LibraryComponent],
      providers: [{ provide: BookService, useValue: service }, provideRouter([])]
    });
    fixture = TestBed.createComponent(LibraryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.activeTab.set(BookStatus.Reading);
    expect(component.tabBooks().length).toBe(1);
    expect(component.tabBooks()[0].id).toBe('b1');
  });
});
