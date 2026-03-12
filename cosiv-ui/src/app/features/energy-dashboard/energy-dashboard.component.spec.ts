import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { EnergyDashboardComponent } from './energy-dashboard.component';
import { EnergyService } from '../../core/services/energy.service';
import { EnergyLog } from '../../core/models/energy-log.model';

function createMockService() {
  return {
    logs: signal<EnergyLog[]>([]).asReadonly(),
    getAll: vi.fn().mockReturnValue(of([])),
    create: vi.fn().mockReturnValue(of(undefined)),
    delete: vi.fn().mockReturnValue(of(undefined))
  };
}

describe('EnergyDashboardComponent', () => {
  let fixture: ComponentFixture<EnergyDashboardComponent>;
  let mockService: ReturnType<typeof createMockService>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    mockService = createMockService();

    TestBed.configureTestingModule({
      imports: [EnergyDashboardComponent],
      providers: [{ provide: EnergyService, useValue: mockService }]
    });

    fixture = TestBed.createComponent(EnergyDashboardComponent);
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('should create', () => expect(fixture.componentInstance).toBeTruthy());

  it('should call getAll on init', () => {
    expect(mockService.getAll).toHaveBeenCalledOnce();
  });

  it('should render app-energy-form and app-energy-list', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-energy-form')).toBeTruthy();
    expect(el.querySelector('app-energy-list')).toBeTruthy();
  });
});
