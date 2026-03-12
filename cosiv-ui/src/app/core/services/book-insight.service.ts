import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BookInsight } from '../models/book.model';

@Injectable({ providedIn: 'root' })
export class BookInsightService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/v1/books`;

  private readonly _insights = signal<BookInsight[]>([]);
  readonly insights = this._insights.asReadonly();

  getByBookId(bookId: string) {
    return this.http.get<BookInsight[]>(`${this.apiUrl}/${bookId}/insights`).pipe(
      tap(insights => this._insights.set(insights))
    );
  }

  create(bookId: string, chapterReference: string, content: string) {
    return this.http.post<BookInsight>(`${this.apiUrl}/${bookId}/insights`, { chapterReference, content }).pipe(
      tap(created => this._insights.update(current => [...current, created]))
    );
  }

  delete(bookId: string, insightId: string) {
    return this.http.delete<void>(`${this.apiUrl}/${bookId}/insights/${insightId}`).pipe(
      tap(() => this._insights.update(current => current.filter(i => i.id !== insightId)))
    );
  }
}
