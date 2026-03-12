import { Component, inject } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { EnergyService } from '../../../../core/services/energy.service';

@Component({
  selector: 'app-energy-list',
  standalone: true,
  imports: [SlicePipe],
  template: `
    <div class="space-y-3">
      @if (logs().length === 0) {
        <div class="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">
          No energy logs yet.
        </div>
      }
      @for (log of logs(); track log.id) {
        <div class="bg-white rounded-xl shadow-sm p-5 flex items-center justify-between">
          <div class="flex items-center gap-5">
            <div class="text-center">
              <p class="text-2xl font-bold text-indigo-600">{{ log.mentalEnergyLevel }}<span class="text-sm font-normal text-gray-400">/10</span></p>
              <p class="text-xs text-gray-400">🧠 Mental</p>
            </div>
            <div class="text-center">
              <p class="text-2xl font-bold text-emerald-600">{{ log.physicalEnergyLevel }}<span class="text-sm font-normal text-gray-400">/10</span></p>
              <p class="text-xs text-gray-400">💪 Physical</p>
            </div>
            <div>
              <p class="text-sm text-gray-700 font-medium">{{ log.notes ?? '—' }}</p>
              <p class="text-xs text-gray-400 mt-0.5">{{ log.timestamp | slice:0:10 }}</p>
            </div>
          </div>
          <button (click)="delete(log.id)"
            class="text-xs text-red-400 hover:text-red-600 font-medium transition-colors">
            Delete
          </button>
        </div>
      }
    </div>
  `
})
export class EnergyListComponent {
  private readonly energyService = inject(EnergyService);

  readonly logs = this.energyService.logs;

  delete(id: string) {
    this.energyService.delete(id).subscribe();
  }
}
