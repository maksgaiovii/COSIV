import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PlansService } from '../../core/services/plans.service';
import { PlanItem, PlanItemType } from '../../core/models/plan-item.model';

@Component({
  selector: 'app-plans',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './plans.component.html'
})
export class PlansComponent implements OnInit {
  private readonly plansService = inject(PlansService);
  private readonly fb           = inject(FormBuilder);

  readonly plans      = this.plansService.plans;
  readonly showModal  = signal(false);
  readonly editTarget = signal<PlanItem | null>(null);
  readonly saving     = signal(false);

  /** Draft checklist rows while the modal is open */
  readonly checklistDraft = signal<{ text: string; done: boolean }[]>([]);

  readonly form = this.fb.group({
    title:   ['', Validators.required],
    type:    ['Note' as PlanItemType],
    content: [''],
    color:   ['']
  });

  // ── Color palette (Google Keep-style) ─────────────────────────────────
  readonly colorSwatches = ['', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];

  readonly cardColorClass: Record<string, string> = {
    red:    'bg-red-50    border-red-200',
    orange: 'bg-orange-50 border-orange-200',
    yellow: 'bg-yellow-50 border-yellow-200',
    green:  'bg-green-50  border-green-200',
    teal:   'bg-teal-50   border-teal-200',
    blue:   'bg-blue-50   border-blue-200',
    purple: 'bg-purple-50 border-purple-200',
    pink:   'bg-pink-50   border-pink-200'
  };

  readonly swatchClass: Record<string, string> = {
    '':     'bg-white border-2 border-gray-300',
    red:    'bg-red-400',
    orange: 'bg-orange-400',
    yellow: 'bg-yellow-400',
    green:  'bg-green-400',
    teal:   'bg-teal-400',
    blue:   'bg-blue-400',
    purple: 'bg-purple-400',
    pink:   'bg-pink-400'
  };

  ngOnInit() {
    this.plansService.getAll().subscribe({
      error: (err) => { if (err.status !== 401) console.error(err); }
    });
  }

  cardClass(color?: string): string {
    return color && this.cardColorClass[color]
      ? this.cardColorClass[color]
      : 'bg-white border-gray-100';
  }

  openCreate() {
    this.editTarget.set(null);
    this.checklistDraft.set([]);
    this.form.reset({ title: '', type: 'Note', content: '', color: '' });
    this.showModal.set(true);
  }

  openEdit(plan: PlanItem) {
    this.editTarget.set(plan);
    this.checklistDraft.set(plan.checklist ? [...plan.checklist.map(c => ({ ...c }))] : []);
    this.form.patchValue({ title: plan.title, type: plan.type, content: plan.content ?? '', color: plan.color ?? '' });
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.editTarget.set(null);
  }

  addChecklistItem(input: HTMLInputElement) {
    const text = input.value.trim();
    if (!text) return;
    this.checklistDraft.update(items => [...items, { text, done: false }]);
    input.value = '';
    input.focus();
  }

  removeChecklistItem(index: number) {
    this.checklistDraft.update(items => items.filter((_, i) => i !== index));
  }

  toggleDraftItem(index: number) {
    this.checklistDraft.update(items =>
      items.map((item, i) => i === index ? { ...item, done: !item.done } : item)
    );
  }

  save() {
    if (this.form.invalid) return;
    this.saving.set(true);
    const { title, type, content, color } = this.form.getRawValue();
    const planType = (type ?? 'Note') as PlanItemType;

    const editing = this.editTarget();
    const obs = editing
      ? this.plansService.update(editing.id, {
          title: title!, type: planType,
          content:  planType === 'Note'     ? (content || undefined) : undefined,
          checklist: planType === 'TodoList' ? this.checklistDraft()  : undefined,
          color:    color || undefined,
          isPinned: editing.isPinned
        })
      : this.plansService.create({
          title: title!, type: planType,
          content:  planType === 'Note'     ? (content || undefined) : undefined,
          checklist: planType === 'TodoList' ? this.checklistDraft()  : undefined,
          color:    color || undefined,
          isPinned: false
        });

    obs.subscribe({
      next:  () => { this.saving.set(false); this.closeModal(); },
      error: () => this.saving.set(false)
    });
  }

  togglePin(plan: PlanItem) {
    this.plansService.update(plan.id, {
      title: plan.title, type: plan.type,
      content: plan.content, checklist: plan.checklist,
      color: plan.color, isPinned: !plan.isPinned
    }).subscribe();
  }

  toggleChecklistItem(plan: PlanItem, index: number) {
    this.plansService.toggleChecklistItem(plan, index).subscribe();
  }

  delete(id: string) {
    this.plansService.delete(id).subscribe();
  }

  /** Pinned plans first, then by newest */
  readonly sortedPlans = () =>
    [...this.plans()].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}
