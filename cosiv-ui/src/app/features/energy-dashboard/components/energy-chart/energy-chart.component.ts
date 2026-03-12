import { Component, effect, inject } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { EnergyService } from '../../../../core/services/energy.service';

@Component({
  selector: 'app-energy-chart',
  standalone: true,
  imports: [BaseChartDirective],
  template: `
    <div class="bg-white rounded-xl shadow-sm p-6 mb-6">
      <h2 class="text-lg font-semibold text-gray-800 mb-4">Energy History</h2>
      @if (chartData.datasets[0].data.length === 0) {
        <p class="text-sm text-gray-400 text-center py-8">No data available yet. Add your first log!</p>
      } @else {
        <div class="relative h-64">
          <canvas baseChart
            [data]="chartData"
            [options]="chartOptions"
            [type]="'line'">
          </canvas>
        </div>
      }
    </div>
  `
})
export class EnergyChartComponent {
  private readonly energyService = inject(EnergyService);

  private readonly datasetBase = [
    {
      label: '🧠 Mental Energy',
      data: [] as number[],
      borderColor: '#6366f1',
      backgroundColor: 'rgba(99,102,241,0.1)',
      tension: 0.4,
      fill: true,
      pointBackgroundColor: '#6366f1'
    },
    {
      label: '💪 Physical Energy',
      data: [] as number[],
      borderColor: '#10b981',
      backgroundColor: 'rgba(16,185,129,0.1)',
      tension: 0.4,
      fill: true,
      pointBackgroundColor: '#10b981'
    }
  ];

  chartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: this.datasetBase };

  chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: { min: 0, max: 10, ticks: { stepSize: 1 } }
    },
    plugins: {
      legend: { position: 'top' }
    }
  };

  constructor() {
    effect(() => {
      const logs = [...this.energyService.logs()].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );

      this.chartData = {
        labels: logs.map(l => l.timestamp.slice(0, 16).replace('T', ' ')),
        datasets: [
          { ...this.datasetBase[0], data: logs.map(l => l.mentalEnergyLevel) },
          { ...this.datasetBase[1], data: logs.map(l => l.physicalEnergyLevel) }
        ]
      };
    });
  }
}
