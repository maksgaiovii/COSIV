import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ActivatedRoute } from '@angular/router';
import { BookDetailsComponent } from './book-details.component';
import { BookService } from '../../../../core/services/book.service';
import { BookInsightService } from '../../../../core/services/book-insight.service';
import { Book, BookInsight, BookStatus } from '../../../../core/models/book.model';

const mockBook = (): Book => ({
  id: 'b1', title: 'Clean Code', author: 'Martin', status: BookStatus.Reading,
  requiredEnergyLevel: 6, currentChapter: 'Chapter 2'
});

const mockInsight = (): BookInsight => ({
  id: 'i1', bookId: 'b1', chapterReference: 'Chapter 2', content: 'Keep it simple.', createdAt: '2024-06-01T00:00:00Z'
});

function createMockBookService() {
  return {
    getById: vi.fn().mockReturnValue(of(mockBook())),
    updateProgress: vi.fn().mockReturnValue(of(undefined)),
    books: signal<Book[]>([]).asReadonly()
  };
}

function createMockInsightService() {
  const insightsSignal = signal<BookInsight[]>([mockInsight()]);
  return {
    insights: insightsSignal.asReadonly(),
    getByBookId: vi.fn().mockReturnValue(of([mockInsight()])),
    create: vi.fn().mockReturnValue(of(mockInsight())),
    delete: vi.fn().mockReturnValue(of(undefined))
  };
}

describe('BookDetailsComponent', () => {
  let fixture: ComponentFixture<BookDetailsComponent>;
  let component: BookDetailsComponent;
  let mockBookSvc: ReturnType<typeof createMockBookService>;
  let mockInsightSvc: ReturnType<typeof createMockInsightService>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    mockBookSvc = createMockBookService();
    mockInsightSvc = createMockInsightService();
    TestBed.configureTestingModule({
      imports: [BookDetailsComponent],
      providers: [
        { provide: BookService, useValue: mockBookSvc },
        { provide: BookInsightService, useValue: mockInsightSvc },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => 'b1' } } }
        }
      ]
    });
    fixture = TestBed.createComponent(BookDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('should create and load book + insights on init', () => {
    expect(component).toBeTruthy();
    expect(mockBookSvc.getById).toHaveBeenCalledWith('b1');
    expect(mockInsightSvc.getByBookId).toHaveBeenCalledWith('b1');
  });

  it('should set book signal from getById', () => {
    expect(component.book()?.id).toBe('b1');
    expect(component.book()?.title).toBe('Clean Code');
  });

  it('should patch progressForm with book data', () => {
    expect(component.progressForm.value.status).toBe(BookStatus.Reading);
    expect(component.progressForm.value.currentChapter).toBe('Chapter 2');
  });

  it('should render book title in the DOM', () => {
    expect(fixture.nativeElement.textContent).toContain('Clean Code');
  });

  it('should call updateProgress on valid saveProgress()', () => {
    component.progressForm.setValue({ status: BookStatus.Finished, currentChapter: 'Chapter 10' });
    component.saveProgress();
    expect(mockBookSvc.updateProgress).toHaveBeenCalledWith('b1', BookStatus.Finished, 'Chapter 10');
  });

  it('should not call updateProgress when form invalid', () => {
    component.progressForm.reset();
    component.saveProgress();
    expect(mockBookSvc.updateProgress).not.toHaveBeenCalled();
  });

  it('should call insightService.create on valid addInsight()', () => {
    component.insightForm.setValue({ chapterReference: 'Chapter 4', content: 'Interesting point.' });
    component.addInsight();
    expect(mockInsightSvc.create).toHaveBeenCalledWith('b1', 'Chapter 4', 'Interesting point.');
  });

  it('should call insightService.delete with correct ids', () => {
    component.deleteInsight('i1');
    expect(mockInsightSvc.delete).toHaveBeenCalledWith('b1', 'i1');
  });
});
