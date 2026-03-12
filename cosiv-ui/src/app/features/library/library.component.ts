import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookService } from '../../core/services/book.service';
import { BookStatus } from '../../core/models/book.model';

@Component({
  selector: 'app-library',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './library.component.html'
})
export class LibraryComponent implements OnInit {
  private readonly bookService = inject(BookService);
  private readonly fb = inject(FormBuilder);

  readonly books = this.bookService.books;
  readonly currentlyReadingCount = this.bookService.currentlyReadingCount;
  readonly finishedCount = this.bookService.finishedCount;
  readonly BookStatus = BookStatus;

  readonly statusOptions = [
    { label: 'Want to Read', value: BookStatus.WantToRead },
    { label: 'Reading',      value: BookStatus.Reading },
    { label: 'Finished',     value: BookStatus.Finished }
  ];

  readonly statusLabels: Record<BookStatus, string> = {
    [BookStatus.WantToRead]: 'Want to Read',
    [BookStatus.Reading]:    'Reading',
    [BookStatus.Finished]:   'Finished'
  };

  readonly statusSelectColors: Record<BookStatus, string> = {
    [BookStatus.WantToRead]: 'bg-gray-100 text-gray-600',
    [BookStatus.Reading]:    'bg-blue-100 text-blue-700',
    [BookStatus.Finished]:   'bg-green-100 text-green-700'
  };

  readonly form = this.fb.group({
    title:               ['', Validators.required],
    author:              ['', Validators.required],
    status:              [BookStatus.WantToRead, Validators.required],
    requiredEnergyLevel: [5, [Validators.required, Validators.min(1), Validators.max(10)]]
  });

  ngOnInit() {
    this.bookService.getAll().subscribe();
  }

  submit() {
    if (this.form.invalid) return;
    const { title, author, status, requiredEnergyLevel } = this.form.getRawValue();
    this.bookService.create({
      title: title!,
      author: author!,
      status: Number(status) as BookStatus,
      requiredEnergyLevel: requiredEnergyLevel!
    }).subscribe(() => this.form.reset({ status: BookStatus.WantToRead, requiredEnergyLevel: 5 }));
  }

  onStatusChange(id: string, value: string) {
    this.bookService.updateStatus(id, Number(value) as BookStatus).subscribe();
  }

  delete(id: string) {
    this.bookService.delete(id).subscribe();
  }
}
