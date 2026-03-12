import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EnergyService } from '../../../../core/services/energy.service';

@Component({
  selector: 'app-energy-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="bg-white rounded-xl shadow-sm p-6">
      <h2 class="text-lg font-semibold text-gray-800 mb-4">Log Energy</h2>
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">

        <div>
          <label class="block text-xs font-medium text-gray-500 mb-1">🧠 Mental Energy (1–10)</label>
          <input type="number" formControlName="mentalEnergyLevel" min="1" max="10"
            class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
        </div>

        <div>
          <label class="block text-xs font-medium text-gray-500 mb-1">💪 Physical Energy (1–10)</label>
          <input type="number" formControlName="physicalEnergyLevel" min="1" max="10"
            class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
        </div>

        <div>
          <label class="block text-xs font-medium text-gray-500 mb-1">Notes</label>
          <input type="text" formControlName="notes" placeholder="Optional note…"
            class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-300" />
        </div>

        <button type="submit" [disabled]="form.invalid"
          class="w-full py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-40 transition-colors">
          Add Log
        </button>

      </form>
    </div>
  `
})
export class EnergyFormComponent {
  private readonly energyService = inject(EnergyService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.group({
    mentalEnergyLevel: [null as number | null, [Validators.required, Validators.min(1), Validators.max(10)]],
    physicalEnergyLevel: [null as number | null, [Validators.required, Validators.min(1), Validators.max(10)]],
    notes: ['']
  });

  submit() {
    if (this.form.invalid) return;
    const { mentalEnergyLevel, physicalEnergyLevel, notes } = this.form.getRawValue();
    this.energyService.create({
      mentalEnergyLevel: mentalEnergyLevel!,
      physicalEnergyLevel: physicalEnergyLevel!,
      notes: notes || null,
      timestamp: new Date().toISOString()
    }).subscribe(() => this.form.reset());
  }
}
