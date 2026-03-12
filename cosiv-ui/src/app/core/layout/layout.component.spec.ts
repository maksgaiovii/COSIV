import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LayoutComponent } from './layout.component';

describe('LayoutComponent', () => {
  let fixture: ComponentFixture<LayoutComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LayoutComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(LayoutComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  afterEach(() => TestBed.resetTestingModule());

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
});
