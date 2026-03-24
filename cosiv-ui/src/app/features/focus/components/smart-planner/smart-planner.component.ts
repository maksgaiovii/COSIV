import { Component, inject, output, signal } from '@angular/core';
import { AssistantService } from '../../../../core/services/assistant.service';
import { CalendarService } from '../../../../core/services/calendar.service';
import { AiScheduleResponse, AiScheduleSlot, ScheduleSourceType } from '../../../../core/models/ai-schedule.model';

const SOURCE_ICON: Record<ScheduleSourceType, string> = {
  Task:      '📝',
  Video:     '▶️',
  Book:      '📚',
  Rest:      '☕',
  DeepWork:  '🎯'
};

const SOURCE_COLOR: Record<ScheduleSourceType, string> = {
  Task:      'bg-emerald-50 border-emerald-200 text-emerald-700',
  Video:     'bg-red-50    border-red-200    text-red-700',
  Book:      'bg-indigo-50 border-indigo-200 text-indigo-700',
  Rest:      'bg-amber-50  border-amber-200  text-amber-700',
  DeepWork:  'bg-violet-50 border-violet-200 text-violet-700'
};

@Component({
  selector: 'app-smart-planner',
  standalone: true,
  template: `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

      <!-- Header -->
      <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="text-lg">✨</span>
          <h2 class="font-semibold text-gray-800 text-sm">Smart Schedule Planner</h2>
        </div>
        @if (schedule()) {
          <button
            data-testid="discard-btn"
            (click)="discard()"
            class="text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >Discard</button>
        }
      </div>

      <div class="px-6 py-5">

        <!-- Default state -->
        @if (!schedule() && !loading()) {
          <div class="flex flex-col items-center gap-4 py-6">
            <p class="text-sm text-gray-400 text-center max-w-xs">
              AI analyses your calendar, tasks, books, and energy levels to create an optimised day plan.
            </p>
            <button
              data-testid="generate-btn"
              (click)="generate()"
              class="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-violet-600
                     text-white text-sm font-semibold rounded-xl shadow-md
                     hover:from-indigo-700 hover:to-violet-700 active:scale-95
                     transition-all duration-150"
            >
              <span>✨</span> Generate Smart Schedule for Today
            </button>
          </div>
        }

        <!-- Loading state -->
        @if (loading()) {
          <div class="flex flex-col items-center gap-5 py-6">
            <div class="flex gap-1.5">
              @for (i of [0,1,2]; track i) {
                <span
                  class="w-2 h-2 rounded-full bg-indigo-500 animate-bounce"
                  [style.animation-delay]="(i * 150) + 'ms'"
                ></span>
              }
            </div>
            <p class="text-sm text-gray-400 animate-pulse text-center">
              AI is analysing your calendar, tasks, and books…
            </p>
            <!-- Skeleton slots -->
            <div class="w-full space-y-2 mt-1">
              @for (i of [0,1,2,3]; track i) {
                <div class="h-12 rounded-xl bg-gray-100 animate-pulse w-full"></div>
              }
            </div>
          </div>
        }

        <!-- Success state -->
        @if (schedule() && !loading()) {
          <!-- AI Commentary callout -->
          <div class="flex gap-3 bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 mb-5">
            <span class="text-lg flex-shrink-0">🤖</span>
            <p class="text-sm text-indigo-800 leading-relaxed">{{ schedule()!.aiCommentary }}</p>
          </div>

          <!-- Timeline -->
          <div class="relative space-y-2 mb-6">
            <!-- Vertical line -->
            <div class="absolute left-[52px] top-0 bottom-0 w-px bg-gray-100 -z-0"></div>

            @for (slot of schedule()!.slots; track $index) {
              <div class="flex items-start gap-3 group">
                <!-- Time label -->
                <div class="w-[52px] flex-shrink-0 text-right">
                  <span class="text-xs font-medium text-gray-400 tabular-nums leading-none">
                    {{ slot.startTime }}
                  </span>
                </div>

                <!-- Dot -->
                <div class="w-2 h-2 rounded-full mt-1 flex-shrink-0 z-10"
                     [class]="dotColor(slot.sourceType)"></div>

                <!-- Card -->
                <div class="flex-1 rounded-xl border px-3 py-2.5 transition-shadow hover:shadow-sm"
                     [class]="cardClass(slot.sourceType)">
                  <div class="flex items-center gap-1.5 mb-0.5">
                    <span class="text-base leading-none">{{ icon(slot.sourceType) }}</span>
                    <span class="text-xs font-semibold leading-tight">{{ slot.title }}</span>
                    <span class="ml-auto text-xs text-gray-400 tabular-nums flex-shrink-0">
                      {{ slot.startTime }}–{{ slot.endTime }}
                    </span>
                  </div>
                  @if (slot.description) {
                    <p class="text-xs text-gray-500 leading-snug">{{ slot.description }}</p>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Action footer -->
          <div class="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
            <button
              data-testid="discard-btn-footer"
              (click)="discard()"
              class="px-4 py-2 rounded-lg text-sm font-medium text-gray-500 hover:bg-gray-100 transition-colors"
            >Discard</button>
            <button
              data-testid="sync-btn"
              (click)="sync()"
              [disabled]="syncing()"
              class="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white
                     bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              @if (syncing()) {
                <span class="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                Syncing…
              } @else {
                <span>✅</span> Accept & Sync to Google Calendar
              }
            </button>
          </div>

          <!-- Success toast -->
          @if (syncSuccess()) {
            <div
              data-testid="sync-success"
              class="mt-3 flex items-center gap-2 bg-emerald-50 border border-emerald-200
                     rounded-xl px-4 py-2.5 text-emerald-700 text-sm font-medium"
            >
              <span>🎉</span> Schedule synced! Check your Google Calendar.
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

  readonly loading     = signal(false);
  readonly syncing     = signal(false);
  readonly syncSuccess = signal(false);
  readonly schedule    = signal<AiScheduleResponse | null>(null);

  readonly today = new Date();

  generate() {
    this.loading.set(true);
    this.syncSuccess.set(false);
    this.assistantSvc.generateSchedule(this.today).subscribe({
      next:  s  => { this.schedule.set(s); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  sync() {
    const s = this.schedule();
    if (!s) return;
    this.syncing.set(true);
    this.syncSuccess.set(false);
    this.assistantSvc.syncSchedule(this.today, s.slots).subscribe({
      next: () => {
        this.syncing.set(false);
        this.syncSuccess.set(true);
        this.schedule.set(null);
        this.calendarSvc.getWeeklyEvents().subscribe();
      },
      error: () => this.syncing.set(false)
    });
  }

  discard() {
    this.schedule.set(null);
    this.syncSuccess.set(false);
  }

  icon(t: ScheduleSourceType)     { return SOURCE_ICON[t]  ?? '🔹'; }
  cardClass(t: ScheduleSourceType){ return SOURCE_COLOR[t] ?? ''; }
  dotColor(t: ScheduleSourceType) {
    const map: Record<ScheduleSourceType, string> = {
      Task: 'bg-emerald-400', Video: 'bg-red-400', Book: 'bg-indigo-400',
      Rest: 'bg-amber-400',  DeepWork: 'bg-violet-500'
    };
    return map[t] ?? 'bg-gray-300';
  }
}
