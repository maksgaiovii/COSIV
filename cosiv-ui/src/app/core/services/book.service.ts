import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Book, BookStatus, CreateBookRequest } from '../models/book.model';

@Injectable({ providedIn: 'root' })
export class BookService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/v1/books`;

  private readonly _books = signal<Book[]>([]);
  readonly books = computed(() => this._books());

  readonly currentlyReadingCount = computed(() =>
    this._books().filter(b => b.status === BookStatus.Reading).length
  );
  readonly finishedCount = computed(() =>
    this._books().filter(b => b.status === BookStatus.Finished).length
  );

  getAll() {
    return this.http.get<Book[]>(this.apiUrl).pipe(
      tap(books => this._books.set(books))
    );
  }

  getById(id: string) {
    return this.http.get<Book>(`${this.apiUrl}/${id}`);
  }

  create(request: CreateBookRequest) {
    // requiredEnergyLevel will be AI-evaluated; send 0 as placeholder
    return this.http.post<Book>(this.apiUrl, { ...request, requiredEnergyLevel: 0 }).pipe(
      tap(created => this._books.update(current => [...current, created]))
    );
  }

  updateStatus(id: string, newStatus: BookStatus) {
    const prev = this._books().find(b => b.id === id);
    if (!prev) return this.http.put<void>(`${this.apiUrl}/${id}`, { status: newStatus });
    const updated: Book = { ...prev, status: newStatus };
    // Optimistic update — visible immediately, rolled back on HTTP error
    this._books.update(current => current.map(b => b.id === id ? updated : b));
    return this.http.put<void>(`${this.apiUrl}/${id}`, updated).pipe(
      catchError(err => {
        this._books.update(current => current.map(b => b.id === id ? prev : b));
        return throwError(() => err);
      })
    );
  }

  updateProgress(id: string, status: BookStatus, currentChapter: string) {
    const book = this._books().find(b => b.id === id);
    const updated: Book = book
      ? { ...book, status, currentChapter }
      : { id, title: '', author: '', requiredEnergyLevel: 0, status, currentChapter };
    return this.http.put<void>(`${this.apiUrl}/${id}`, updated).pipe(
      tap(() => this._books.update(current =>
        current.map(b => b.id === id ? { ...b, status, currentChapter } : b)
      ))
    );
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this._books.update(current => current.filter(b => b.id !== id)))
    );
  }
}
