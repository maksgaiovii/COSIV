import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ChecklistItem,
  CreatePlanItemRequest,
  PlanItem,
  UpdatePlanItemRequest
} from '../models/plan-item.model';

@Injectable({ providedIn: 'root' })
export class PlansService {
  private readonly http   = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/v1/plan-items`;

  private readonly _plans = signal<PlanItem[]>([]);
  readonly plans = this._plans.asReadonly();

  getAll() {
    return this.http.get<PlanItem[]>(this.apiUrl).pipe(
      tap(plans => this._plans.set(plans))
    );
  }

  create(request: CreatePlanItemRequest) {
    return this.http.post<PlanItem>(this.apiUrl, request).pipe(
      tap(created => this._plans.update(ps => [created, ...ps]))
    );
  }

  update(id: string, request: UpdatePlanItemRequest) {
    return this.http.put<PlanItem>(`${this.apiUrl}/${id}`, request).pipe(
      tap(updated => this._plans.update(ps => ps.map(p => p.id === id ? updated : p)))
    );
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this._plans.update(ps => ps.filter(p => p.id !== id)))
    );
  }

  /** Optimistically toggle a checklist item and persist via PUT */
  toggleChecklistItem(plan: PlanItem, index: number) {
    const checklist: ChecklistItem[] = (plan.checklist ?? []).map((item, i) =>
      i === index ? { ...item, done: !item.done } : item
    );
    return this.update(plan.id, {
      title:    plan.title,
      type:     plan.type,
      content:  plan.content,
      checklist,
      color:    plan.color,
      isPinned: plan.isPinned
    });
  }
}
