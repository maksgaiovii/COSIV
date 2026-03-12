import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { EnergyFormComponent } from './energy-form.component';
import { EnergyService } from '../../../../core/services/energy.service';
import { EnergyLog } from '../../../../core/models/energy-log.model';

function createMockService() {
  return {
    logs: signal<EnergyLog[]>([]).asReadonly(),
    getAll: vi.fn().mockReturnValue(of([])),
    create: vi.fn().mockReturnValue(of({ id: 'new', mentalEnergyLevel: 7, physicalEnergyLevel: 6, notes: null, timestamp: '' })),
    delete: vi.fn().mockReturnValue(of(undefined))
  };
}

describe('EnergyFormComponent', () => {
  let fixture: ComponentFixture<EnergyFormComponent>;
  let component: EnergyFormComponent;
  let mockService: ReturnType<typeof createMockService>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    mockService = createMockService();

    TestBed.configureTestingModule({
      imports: [EnergyFormComponent],
      providers: [{ provide: EnergyService, useValue: mockService }]
    });

    fixture = TestBed.createComponent(EnergyFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('should create', () => expect(component).toBeTruthy());

  it('should be invalid when fields are empty', () => {
    expect(component.form.invalid).toBe(true);
  });

  it('should be valid with values in range', () => {
    component.form.setValue({ mentalEnergyLevel: 7, physicalEnergyLevel: 6, notes: '' });
    expect(component.form.valid).toBe(true);
  });

  it('should be invalid when levels are out of range', () => {
    component.form.setValue({ mentalEnergyLevel: 11, physicalEnergyLevel: 0, notes: '' });
    expect(component.form.invalid).toBe(true);
  });

  it('should call create and reset form on valid submit', () => {
    component.form.setValue({ mentalEnergyLevel: 8, physicalEnergyLevel: 7, notes: 'morning' });
    component.submit();

    expect(mockService.create).toHaveBeenCalledWith(
      expect.objectContaining({ mentalEnergyLevel: 8, physicalEnergyLevel: 7, notes: 'morning' })
    );
    expect(component.form.value.mentalEnergyLevel).toBeNull();
  });

  it('should not call create when form is invalid', () => {
    component.submit();
    expect(mockService.create).not.toHaveBeenCalled();
  });

  it('should disable submit button when form is invalid', () => {
    fixture.detectChanges();
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    expect(btn.disabled).toBe(true);
  });
});
