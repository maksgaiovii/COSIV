import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { LayoutComponent } from './layout.component';
import { AuthService } from '../services/auth.service';

const mockAuthService = {
  logout: vi.fn(),
  isAuthenticated: vi.fn().mockReturnValue(true),
  getToken: vi.fn().mockReturnValue('fake-token')
};

describe('LayoutComponent', () => {
  let fixture: ComponentFixture<LayoutComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LayoutComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LayoutComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  afterEach(() => { vi.clearAllMocks(); TestBed.resetTestingModule(); });

  it('should create', () => expect(fixture.componentInstance).toBeTruthy());

  it('should render sidebar with brand name', () => {
    expect(el.querySelector('aside')?.textContent).toContain('COSIV');
  });

  it('should render three nav links', () => {
    const links = el.querySelectorAll('nav a');
    expect(links.length).toBe(3);
  });

  it('should have correct routerLink paths', () => {
    const hrefs = Array.from(el.querySelectorAll('nav a')).map(a => a.getAttribute('href'));
    expect(hrefs).toContain('/dashboard');
    expect(hrefs).toContain('/library');
    expect(hrefs).toContain('/focus');
  });

  it('should render router-outlet', () => {
    expect(el.querySelector('router-outlet')).toBeTruthy();
  });

  it('should render logout button outside nav', () => {
    expect(el.querySelector('[data-testid="logout-btn"]')).toBeTruthy();
  });

  it('clicking logout button calls authService.logout()', () => {
    el.querySelector<HTMLButtonElement>('[data-testid="logout-btn"]')!.click();
    expect(mockAuthService.logout).toHaveBeenCalledOnce();
  });
});
