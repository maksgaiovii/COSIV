import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { PlansComponent } from './plans.component';
import { PlansService } from '../../core/services/plans.service';
import { PlanItem } from '../../core/models/plan-item.model';

const mockNote = (id = 'p1'): PlanItem => ({
  id, title: 'My Note', type: 'Note', content: 'Hello world',
  isPinned: false, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z'
});

const mockTodo = (id = 't1'): PlanItem => ({
  id, title: 'My Todo', type: 'TodoList',
  checklist: [{ text: 'Item A', done: false }],
  isPinned: false, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z'
});

function createMockService(plans: PlanItem[] = []) {
  const _plans = signal<PlanItem[]>(plans);
  return {
    plans:              _plans.asReadonly(),
    _plansSignal:       _plans,
    getAll:             vi.fn().mockReturnValue(of(plans)),
    create:             vi.fn().mockReturnValue(of(mockNote('new'))),
    update:             vi.fn().mockReturnValue(of(mockNote('p1'))),
    delete:             vi.fn().mockReturnValue(of(undefined)),
    toggleChecklistItem: vi.fn().mockReturnValue(of(mockTodo()))
  };
}

describe('PlansComponent', () => {
  let fixture: ComponentFixture<PlansComponent>;
  let component: PlansComponent;
  let mockSvc: ReturnType<typeof createMockService>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    mockSvc = createMockService();
    TestBed.configureTestingModule({
      imports: [PlansComponent],
      providers: [{ provide: PlansService, useValue: mockSvc }]
    });
    fixture   = TestBed.createComponent(PlansComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('should create and call getAll on init', () => {
    expect(component).toBeTruthy();
    expect(mockSvc.getAll).toHaveBeenCalledOnce();
  });

  it('should show empty state when no plans', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="plan-card"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No plans yet');
  });

  it('should render Note cards', () => {
    mockSvc._plansSignal.set([mockNote('p1'), mockNote('p2')]);
    fixture.detectChanges();
    const cards = fixture.nativeElement.querySelectorAll('[data-testid="plan-card"]');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('My Note');
    expect(cards[0].textContent).toContain('Hello world');
  });

  it('should render TodoList cards with checkboxes', () => {
    mockSvc._plansSignal.set([mockTodo()]);
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('[data-testid="plan-card"]');
    expect(card.textContent).toContain('Item A');
    expect(card.querySelector('input[type="checkbox"]')).toBeTruthy();
  });

  it('should open modal when Add button clicked', () => {
    fixture.nativeElement.querySelector('[data-testid="add-plan-btn"]').click();
    fixture.detectChanges();
    expect(component.showModal()).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid="plan-modal"]')).toBeTruthy();
  });

  it('should close modal on Cancel', () => {
    component.openCreate();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="plan-modal"] button[type="button"]').click();
    fixture.detectChanges();
    expect(component.showModal()).toBe(false);
  });

  it('should call create on valid form submit', () => {
    component.openCreate();
    fixture.detectChanges();
    component.form.patchValue({ title: 'New Plan', type: 'Note', content: 'Content' });
    fixture.nativeElement.querySelector('[data-testid="save-plan-btn"]').click();
    expect(mockSvc.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'New Plan', type: 'Note' })
    );
  });

  it('should call delete when delete button clicked', () => {
    mockSvc._plansSignal.set([mockNote('p1')]);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('[data-testid="delete-plan-btn"]') as HTMLButtonElement).click();
    expect(mockSvc.delete).toHaveBeenCalledWith('p1');
  });

  it('should call update when editing an existing plan', () => {
    mockSvc._plansSignal.set([mockNote('p1')]);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('[data-testid="edit-plan-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.editTarget()?.id).toBe('p1');
    fixture.nativeElement.querySelector('[data-testid="save-plan-btn"]').click();
    expect(mockSvc.update).toHaveBeenCalledWith('p1', expect.objectContaining({ title: 'My Note' }));
  });

  it('pinned plans sort before unpinned', () => {
    mockSvc._plansSignal.set([
      mockNote('unpinned'),
      { ...mockNote('pinned'), isPinned: true }
    ]);
    expect(component.sortedPlans()[0].id).toBe('pinned');
  });
});
