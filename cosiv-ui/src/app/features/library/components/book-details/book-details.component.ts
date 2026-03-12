import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SlicePipe } from '@angular/common';
import { BookService } from '../../../../core/services/book.service';
import { BookInsightService } from '../../../../core/services/book-insight.service';
import { Book, BookStatus } from '../../../../core/models/book.model';

@Component({
  selector: 'app-book-details',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SlicePipe],
  templateUrl: './book-details.component.html'
})
export class BookDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly bookService = inject(BookService);
  private readonly insightService = inject(BookInsightService);
  private readonly fb = inject(FormBuilder);

  readonly book = signal<Book | null>(null);
  readonly insights = this.insightService.insights;
  readonly BookStatus = BookStatus;

  readonly statusOptions = [
    { label: 'Want to Read', value: BookStatus.WantToRead },
    { label: 'Reading',      value: BookStatus.Reading },
    { label: 'Finished',     value: BookStatus.Finished }
  ];

  readonly progressForm = this.fb.group({
    status:         [BookStatus.WantToRead, Validators.required],
    currentChapter: ['']
  });

  readonly insightForm = this.fb.group({
    chapterReference: ['', Validators.required],
    content:          ['', Validators.required]
  });

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.bookService.getById(id).subscribe(b => {
      this.book.set(b);
      this.progressForm.patchValue({ status: b.status, currentChapter: b.currentChapter ?? '' });
    });
    this.insightService.getByBookId(id).subscribe();
  }

  saveProgress() {
    if (this.progressForm.invalid) return;
    const id = this.book()?.id;
    if (!id) return;
    const { status, currentChapter } = this.progressForm.getRawValue();
    this.bookService.updateProgress(id, Number(status) as BookStatus, currentChapter ?? '').subscribe(
      () => this.book.update(b => b ? { ...b, status: Number(status) as BookStatus, currentChapter: currentChapter ?? '' } : b)
    );
  }

  addInsight() {
    if (this.insightForm.invalid) return;
    const bookId = this.book()?.id;
    if (!bookId) return;
    const { chapterReference, content } = this.insightForm.getRawValue();
    this.insightService.create(bookId, chapterReference!, content!).subscribe(
      () => this.insightForm.reset()
    );
  }

  deleteInsight(insightId: string) {
    const bookId = this.book()?.id;
    if (!bookId) return;
    this.insightService.delete(bookId, insightId).subscribe();
  }
}
