import { Component, inject, OnInit } from '@angular/core';
import { EnergyService } from '../../core/services/energy.service';
import { EnergyFormComponent } from './components/energy-form/energy-form.component';
import { EnergyListComponent } from './components/energy-list/energy-list.component';
import { EnergyChartComponent } from './components/energy-chart/energy-chart.component';

@Component({
  selector: 'app-energy-dashboard',
  standalone: true,
  imports: [EnergyFormComponent, EnergyListComponent, EnergyChartComponent],
  templateUrl: './energy-dashboard.component.html'
})
export class EnergyDashboardComponent implements OnInit {
  private readonly energyService = inject(EnergyService);

  ngOnInit() {
    this.energyService.getAll().subscribe();
  }
}
