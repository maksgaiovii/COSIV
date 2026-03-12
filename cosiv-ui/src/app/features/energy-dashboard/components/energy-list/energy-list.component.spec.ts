import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { EnergyListComponent } from './energy-list.component';
import { EnergyService } from '../../../../core/services/energy.service';
import { EnergyLog } from '../../../../core/models/energy-log.model';

const mockLog = (id: string): EnergyLog => ({
  id,
  mentalEnergyLevel: 7,
  physicalEnergyLevel: 6,
  notes: `Note ${id}`,
  timestamp: '2024-06-01T08:00:00Z'
});

function createMockService(logs: EnergyLog[] = []) {
  const logsSignal = signal<EnergyLog[]>(logs);
  return {
    logs: logsSignal.asReadonly(),
    getAll: vi.fn().mockReturnValue(of([])),
    create: vi.fn().mockReturnValue(of(undefined)),
    delete: vi.fn().mockReturnValue(of(undefined))
  };
}

describe('EnergyListComponent', () => {
  let fixture: ComponentFixture<EnergyListComponent>;
  let component: EnergyListComponent;
  let mockService: ReturnType<typeof createMockService>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    mockService = createMockService();

    TestBed.configureTestingModule({
      imports: [EnergyListComponent],
      providers: [{ provide: EnergyService, useValue: mockService }]
    });

    fixture = TestBed.createComponent(EnergyListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('should create', () => expect(component).toBeTruthy());

  it('should show empty state when no logs', () => {
    expect(fixture.nativeElement.textContent).toContain('No energy logs yet');
  });

  it('should render a card per log', () => {
    TestBed.resetTestingModule();
    const service = createMockService([mockLog('a'), mockLog('b')]);
    TestBed.configureTestingModule({
      imports: [EnergyListComponent],
      providers: [{ provide: EnergyService, useValue: service }]
    });
    fixture = TestBed.createComponent(EnergyListComponent);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('.rounded-xl');
    expect(cards.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Note a');
  });

  it('should display mental and physical energy levels', () => {
    TestBed.resetTestingModule();
    const service = createMockService([mockLog('x')]);
    TestBed.configureTestingModule({
      imports: [EnergyListComponent],
      providers: [{ provide: EnergyService, useValue: service }]
    });
    fixture = TestBed.createComponent(EnergyListComponent);
    fixture.detectChanges();

    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('Mental');
    expect(text).toContain('Physical');
    expect(text).toContain('7');
    expect(text).toContain('6');
  });

  it('should call delete with correct id', () => {
    TestBed.resetTestingModule();
    const service = createMockService([mockLog('del-me')]);
    TestBed.configureTestingModule({
      imports: [EnergyListComponent],
      providers: [{ provide: EnergyService, useValue: service }]
    });
    fixture = TestBed.createComponent(EnergyListComponent);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.rounded-xl button').click();
    expect(service.delete).toHaveBeenCalledWith('del-me');
  });
});
