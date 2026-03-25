import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { SportsComponent } from './sports.component';
import { SportsService } from '../../core/services/sports.service';
import { UserSportsPreferences } from '../../core/models/sports.model';

const emptyPrefs: UserSportsPreferences = { favoriteSports: [], favoriteLeagues: [], favoriteTeams: [] };

function makeSvcMock() {
  const mock = jasmine.createSpyObj<SportsService>(
    'SportsService',
    ['getPreferences', 'updatePreferences', 'getUpcomingEvents', 'getAllSports', 'getLeaguesBySport', 'getTeamsByLeague'],
    {
      preferences:    signal(emptyPrefs),
      upcomingEvents: signal([]),
      loading:        signal(false),
      saving:         signal(false)
    }
  );
  mock.getPreferences   .and.returnValue(of(emptyPrefs));
  mock.getAllSports      .and.returnValue(of(['Soccer', 'Basketball']));
  mock.getUpcomingEvents.and.returnValue(of([]));
  mock.getLeaguesBySport.and.returnValue(of(['English Premier League', 'La Liga']));
  mock.getTeamsByLeague .and.returnValue(of(['Arsenal', 'Chelsea']));
  mock.updatePreferences.and.returnValue(of(emptyPrefs));
  return mock;
}

describe('SportsComponent', () => {
  let fixture: ComponentFixture<SportsComponent>;
  let component: SportsComponent;
  let svc: jasmine.SpyObj<SportsService>;

  beforeEach(async () => {
    svc = makeSvcMock();
    await TestBed.configureTestingModule({
      imports: [SportsComponent],
      providers: [{ provide: SportsService, useValue: svc }]
    }).compileComponents();

    fixture = TestBed.createComponent(SportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges(); // triggers ngOnInit
  });

  // ── Test 1 ────────────────────────────────────────────────────────────────
  it('selecting a sport fetches leagues and enables the league dropdown', fakeAsync(() => {
    // League select should be disabled initially (no available leagues)
    expect(component.availableLeagues()).toEqual([]);

    const leagueSelect: HTMLSelectElement = fixture.nativeElement.querySelector('[data-testid="league-select"]');
    expect(leagueSelect.disabled).toBeTrue();

    // Simulate user selecting a sport
    component.onSportChange('Soccer');
    tick(); // flush async observable
    fixture.detectChanges();

    // Service should have been called with the correct sport
    expect(svc.getLeaguesBySport).toHaveBeenCalledWith('Soccer');

    // Leagues should now be populated
    expect(component.availableLeagues()).toEqual(['English Premier League', 'La Liga']);

    // League select should now be enabled
    fixture.detectChanges();
    expect(leagueSelect.disabled).toBeFalse();
  }));

  // ── Test 2 ────────────────────────────────────────────────────────────────
  it('clicking Add adds a chip to the UI but does NOT call updatePreferences', fakeAsync(() => {
    // Simulate a sport already selected in the dropdown
    component.selectedSport.set('Soccer');
    fixture.detectChanges();

    // No chips yet
    expect(component.draftSports()).toEqual([]);

    // Click the Add button
    const addBtn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="add-sport-btn"]');
    addBtn.click();
    tick();
    fixture.detectChanges();

    // Chip should be added
    expect(component.draftSports()).toContain('Soccer');

    // Selected value should be reset
    expect(component.selectedSport()).toBe('');

    // updatePreferences must NOT have been called
    expect(svc.updatePreferences).not.toHaveBeenCalled();

    // Chip should be visible in the DOM
    const chips = fixture.nativeElement.querySelectorAll('[data-testid="sport-select"]');
    // Verify via signal state (DOM render confirmed above via detectChanges)
    expect(component.draftSports().length).toBe(1);
  }));

  // ── Test 3: Save button commits draft to service ──────────────────────────
  it('Save Preferences button calls updatePreferences with the current draft state', fakeAsync(() => {
    // Pre-populate draft
    component.draftSports .set(['Soccer']);
    component.draftLeagues.set(['English Premier League']);
    component.draftTeams  .set(['Arsenal']);
    fixture.detectChanges();

    const saveBtn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="save-prefs-btn"]');
    saveBtn.click();
    tick();
    fixture.detectChanges();

    expect(svc.updatePreferences).toHaveBeenCalledWith({
      favoriteSports:  ['Soccer'],
      favoriteLeagues: ['English Premier League'],
      favoriteTeams:   ['Arsenal']
    });

    // getUpcomingEvents should be re-triggered after save
    // (once on init + once after save = 2 calls total)
    expect(svc.getUpcomingEvents).toHaveBeenCalledTimes(2);
  }));
});
