import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PlansService } from './plans.service';
import { PlanItem } from '../models/plan-item.model';
import { environment } from '../../../environments/environment';

const API = `${environment.apiUrl}/api/v1/plan-items`;

const mockPlan = (id = 'p1'): PlanItem => ({
  id, title: 'Plan 1', type: 'Note', content: 'Some note', isPinned: false,
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z'
});

const mockTodo = (id = 't1'): PlanItem => ({
  id, title: 'Todo', type: 'TodoList',
  checklist: [{ text: 'Item A', done: false }, { text: 'Item B', done: true }],
  isPinned: false, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z'
});

describe('PlansService', () => {
  let service: PlansService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service  = TestBed.inject(PlansService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { httpMock.verify(); TestBed.resetTestingModule(); });

  it('getAll() should GET and set signal', () => {
    const plans = [mockPlan('p1'), mockPlan('p2')];
    service.getAll().subscribe();
    httpMock.expectOne(API).flush(plans);
    expect(service.plans().length).toBe(2);
    expect(service.plans()[0].id).toBe('p1');
  });

  it('create() should POST and prepend to signal', () => {
    service.getAll().subscribe();
    httpMock.expectOne(API).flush([mockPlan('p1')]);

    service.create({ title: 'New', type: 'Note', content: 'Hi' }).subscribe();
    const r = httpMock.expectOne(API);
    expect(r.request.method).toBe('POST');
    r.flush(mockPlan('new'));

    expect(service.plans()[0].id).toBe('new');
    expect(service.plans().length).toBe(2);
  });

  it('update() should PUT and replace in signal', () => {
    service.getAll().subscribe();
    httpMock.expectOne(API).flush([mockPlan('p1')]);

    service.update('p1', { title: 'Updated', type: 'Note', content: 'x', isPinned: false }).subscribe();
    const r = httpMock.expectOne(`${API}/p1`);
    expect(r.request.method).toBe('PUT');
    r.flush({ ...mockPlan('p1'), title: 'Updated' });

    expect(service.plans()[0].title).toBe('Updated');
  });

  it('delete() should DELETE and remove from signal', () => {
    service.getAll().subscribe();
    httpMock.expectOne(API).flush([mockPlan('p1'), mockPlan('p2')]);

    service.delete('p1').subscribe();
    httpMock.expectOne(`${API}/p1`).flush(null);

    expect(service.plans().length).toBe(1);
    expect(service.plans()[0].id).toBe('p2');
  });

  it('toggleChecklistItem() should PUT with toggled checklist', () => {
    service.getAll().subscribe();
    httpMock.expectOne(API).flush([mockTodo('t1')]);

    const plan = service.plans()[0];
    service.toggleChecklistItem(plan, 0).subscribe();

    const r = httpMock.expectOne(`${API}/t1`);
    expect(r.request.body.checklist[0].done).toBe(true);
    r.flush({ ...plan, checklist: [{ text: 'Item A', done: true }, { text: 'Item B', done: true }] });

    expect(service.plans()[0].checklist![0].done).toBe(true);
  });
});
