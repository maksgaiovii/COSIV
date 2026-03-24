import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AssistantService } from '../../core/services/assistant.service';
import { CalendarService } from '../../core/services/calendar.service';
import { AiScheduleSlot, ScheduleSourceType } from '../../core/models/ai-schedule.model';

interface SlotUi extends AiScheduleSlot {
  selected: boolean;
  isEditing: boolean;
  draftStart: string;
  draftEnd: string;
  draftTitle: string;
}

const SOURCE_ICON: Record<ScheduleSourceType, string> = {
  Task: '📝', Video: '▶️', Book: '📚', Rest: '☕', DeepWork: '🎯'
};

const SOURCE_PILL: Record<ScheduleSourceType, string> = {
  Task:     'bg-emerald-100 text-emerald-700',
  Video:    'bg-red-100     text-red-700',
  Book:     'bg-indigo-100  text-indigo-700',
  Rest:     'bg-amber-100   text-amber-700',
  DeepWork: 'bg-violet-100  text-violet-700'
};

const DOT: Record<ScheduleSourceType, string> = {
  Task: 'bg-emerald-400', Video: 'bg-red-400', Book: 'bg-indigo-400',
  Rest: 'bg-amber-400', DeepWork: 'bg-violet-500'
};

@Component({
  selector: 'app-smart-planner',
  standalone: true,
  imports: [FormsModule],
  template: `
<div class="min-h-screen bg-gray-50 p-8">

  <!-- Page header -->
  <div class="max-w-3xl mx-auto mb-8 flex items-center justify-between">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">✨ Smart Schedule Planner</h1>
      <p class="text-sm text-gray-400 mt-0.5">AI-powered daily schedule based on your cognitive energy</p>
    </div>
    @if (slots().length) {
      <button (click)="discard()"
        class="text-sm text-gray-400 hover:text-gray-600 transition-colors">
        ✕ Discard
      </button>
    }
  </div>

  <div class="max-w-3xl mx-auto space-y-6">

    <!-- ── Default state ── -->
    @if (!slots().length && !loading()) {
      <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-12
                  flex flex-col items-center gap-5">
        <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600
                    flex items-center justify-center text-3xl shadow-lg">✨</div>
        <div class="text-center">
          <p class="font-semibold text-gray-800 text-lg">Ready to plan your day?</p>
          <p class="text-sm text-gray-400 mt-1 max-w-sm">
            AI will analyse your calendar events, tasks, books, and energy levels
            to create a personalised schedule.
          </p>
        </div>
        <button data-testid="generate-btn" (click)="generate()"
          class="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-indigo-600 to-violet-600
                 text-white font-semibold rounded-xl shadow-md
                 hover:from-indigo-700 hover:to-violet-700 active:scale-95 transition-all">
          ✨ Generate Smart Schedule for Today
        </button>
      </div>
    }

    <!-- ── Loading state ── -->
    @if (loading()) {
      <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-10
                  flex flex-col items-center gap-6">
        <div class="flex gap-1.5">
          @for (i of [0,1,2]; track i) {
            <span class="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-bounce"
                  [style.animation-delay]="(i * 150) + 'ms'"></span>
          }
        </div>
        <p class="text-sm text-gray-400 animate-pulse text-center">
          AI is analysing your calendar, tasks, books and energy levels…
        </p>
        <div class="w-full space-y-3">
          @for (i of [0,1,2,3,4]; track i) {
            <div class="h-16 rounded-xl bg-gray-100 animate-pulse w-full"></div>
          }
        </div>
      </div>
    }

    <!-- ── Results ── -->
    @if (slots().length && !loading()) {

      <!-- Commentary banner -->
      <div class="flex gap-4 bg-gradient-to-r from-indigo-50 to-violet-50
                  border border-indigo-200 rounded-2xl px-6 py-4 shadow-sm">
        <span class="text-2xl flex-shrink-0">🤖</span>
        <div>
          <p class="text-xs font-semibold text-indigo-500 uppercase tracking-wide mb-1">AI Commentary</p>
          <p class="text-sm text-indigo-900 leading-relaxed">{{ commentary() }}</p>
        </div>
      </div>

      <!-- Selection summary -->
      <div class="flex items-center justify-between px-1">
        <p class="text-xs text-gray-400">
          {{ selectedCount() }} of {{ slots().length }} slots selected
        </p>
        <div class="flex gap-3">
          <button (click)="selectAll(true)"
            class="text-xs text-indigo-600 hover:underline">Select all</button>
          <button (click)="selectAll(false)"
            class="text-xs text-gray-400 hover:underline">Deselect all</button>
        </div>
      </div>

      <!-- Timeline cards -->
      <div class="space-y-3">
        @for (slot of slots(); track $index; let i = $index) {

          <div class="bg-white rounded-xl border shadow-sm transition-all duration-150"
               [class.opacity-40]="!slot.selected"
               [class.border-gray-100]="slot.selected"
               [class.border-gray-200]="!slot.selected">

            @if (!slot.isEditing) {
              <!-- View mode -->
              <div class="flex items-center gap-4 px-5 py-4">

                <!-- Checkbox -->
                <input type="checkbox" [checked]="slot.selected"
                       (change)="toggleSelected(i)"
                       class="w-4 h-4 rounded accent-indigo-600 flex-shrink-0 cursor-pointer" />

                <!-- Dot -->
                <div class="w-2.5 h-2.5 rounded-full flex-shrink-0 {{ dot(slot.sourceType) }}"></div>

                <!-- Time -->
                <div class="flex-shrink-0 w-24 text-xs font-mono text-gray-500 tabular-nums">
                  {{ slot.startTime }}–{{ slot.endTime }}
                </div>

                <!-- Content -->
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-sm font-semibold text-gray-800 leading-tight">
                      {{ icon(slot.sourceType) }} {{ slot.title }}
                    </span>
                    <span class="text-xs px-2 py-0.5 rounded-full font-medium {{ pill(slot.sourceType) }}">
                      {{ slot.sourceType }}
                    </span>
                  </div>
                  @if (slot.description) {
                    <p class="text-xs text-gray-400 mt-0.5 truncate">{{ slot.description }}</p>
                  }
                </div>

                <!-- Edit btn -->
                <button (click)="startEdit(i)"
                  class="flex-shrink-0 p-2 rounded-lg text-gray-300 hover:text-indigo-600
                         hover:bg-indigo-50 transition-colors" title="Edit">
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round"
                          d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 012.828 2.828L11.828 15.828a2 2 0 01-1.414.586H9v-2a2 2 0 01.586-1.414z"/>
                  </svg>
                </button>
              </div>

            } @else {
              <!-- Edit mode -->
              <div class="px-5 py-4 space-y-3">
                <div class="flex items-center gap-3 flex-wrap">
                  <label class="text-xs text-gray-400 w-10 flex-shrink-0">Start</label>
                  <input type="time" [(ngModel)]="slots()[i].draftStart"
                         class="border border-gray-200 rounded-lg px-2 py-1 text-sm
                                focus:border-indigo-500 focus:outline-none tabular-nums" />
                  <label class="text-xs text-gray-400 w-6 flex-shrink-0">End</label>
                  <input type="time" [(ngModel)]="slots()[i].draftEnd"
                         class="border border-gray-200 rounded-lg px-2 py-1 text-sm
                                focus:border-indigo-500 focus:outline-none tabular-nums" />
                </div>
                <div>
                  <input type="text" [(ngModel)]="slots()[i].draftTitle"
                         placeholder="Title"
                         class="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm
                                focus:border-indigo-500 focus:outline-none" />
                </div>
                <div class="flex justify-end">
                  <button (click)="saveEdit(i)"
                    class="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white
                           text-xs font-semibold rounded-lg transition-colors">
                    Save
                  </button>
                </div>
              </div>
            }

          </div>
        }
      </div>

      <!-- Sync footer -->
      <div class="bg-white rounded-2xl border border-gray-100 shadow-sm
                  flex items-center justify-between px-6 py-4">
        <p class="text-sm text-gray-400">
          @if (selectedCount() === 0) { No slots selected. }
          @else { {{ selectedCount() }} slot(s) will be added to Google Calendar. }
        </p>
        <div class="flex gap-3 items-center">
          <button (click)="discard()"
            class="px-4 py-2 rounded-lg text-sm font-medium text-gray-500
                   hover:bg-gray-100 transition-colors">Discard</button>
          <button data-testid="sync-btn" (click)="sync()"
            [disabled]="syncing() || selectedCount() === 0"
            class="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold
                   text-white bg-emerald-600 hover:bg-emerald-700
                   disabled:opacity-50 transition-colors">
            @if (syncing()) {
              <span class="w-3 h-3 border-2 border-white/40 border-t-white
                           rounded-full animate-spin"></span> Syncing…
            } @else {
              ✅ Accept & Sync to Google Calendar
            }
          </button>
        </div>
      </div>

      <!-- Success toast -->
      @if (syncSuccess()) {
        <div data-testid="sync-success"
             class="flex items-center gap-3 bg-emerald-50 border border-emerald-200
                    rounded-xl px-5 py-3 text-emerald-700 text-sm font-medium">
          <span class="text-lg">🎉</span>
          Schedule synced! Redirecting to your calendar…
        </div>
      }

    }
  </div>
</div>
  `
})
export class SmartPlannerComponent {
  private readonly assistantSvc = inject(AssistantService);
  private readonly calendarSvc  = inject(CalendarService);
  private readonly router       = inject(Router);

  readonly loading     = signal(false);
  readonly syncing     = signal(false);
  readonly syncSuccess = signal(false);

  private readonly _slots      = signal<SlotUi[]>([]);
  private readonly _commentary = signal('');

  readonly slots      = this._slots.asReadonly();
  readonly commentary = this._commentary.asReadonly();
  readonly selectedCount = computed(() => this._slots().filter(s => s.selected).length);

  readonly today = new Date();

  generate() {
    this.loading.set(true);
    this.syncSuccess.set(false);
    this.assistantSvc.generateSchedule(this.today).subscribe({
      next: res => {
        this._commentary.set(res.aiCommentary);
        this._slots.set(res.slots.map(s => ({
          ...s,
          selected:   true,
          isEditing:  false,
          draftStart: s.startTime,
          draftEnd:   s.endTime,
          draftTitle: s.title
        })));
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  toggleSelected(i: number) {
    this._slots.update(list =>
      list.map((s, idx) => idx === i ? { ...s, selected: !s.selected } : s)
    );
  }

  startEdit(i: number) {
    this._slots.update(list =>
      list.map((s, idx) => idx === i ? { ...s, isEditing: true } : s)
    );
  }

  saveEdit(i: number) {
    this._slots.update(list =>
      list.map((s, idx) => idx === i
        ? { ...s, isEditing: false, startTime: s.draftStart, endTime: s.draftEnd, title: s.draftTitle }
        : s
      )
    );
  }

  selectAll(value: boolean) {
    this._slots.update(list => list.map(s => ({ ...s, selected: value })));
  }

  discard() {
    this._slots.set([]);
    this._commentary.set('');
    this.syncSuccess.set(false);
  }

  sync() {
    const selected = this._slots().filter(s => s.selected);
    if (!selected.length) return;
    this.syncing.set(true);
    const apiSlots = selected.map(({ startTime, endTime, title, description, sourceId, sourceType }) =>
      ({ startTime, endTime, title, description, sourceId, sourceType } as AiScheduleSlot)
    );
    this.assistantSvc.syncSchedule(this.today, apiSlots).subscribe({
      next: () => {
        this.syncing.set(false);
        this.syncSuccess.set(true);
        this._slots.set([]);
        this.calendarSvc.getWeeklyEvents().subscribe();
        setTimeout(() => this.router.navigate(['/focus']), 1800);
      },
      error: () => this.syncing.set(false)
    });
  }

  icon(t: ScheduleSourceType) { return SOURCE_ICON[t] ?? '🔹'; }
  pill(t: ScheduleSourceType) { return SOURCE_PILL[t] ?? ''; }
  dot (t: ScheduleSourceType) { return DOT[t]         ?? 'bg-gray-300'; }
}
