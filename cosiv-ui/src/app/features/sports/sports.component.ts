import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SportsService } from '../../core/services/sports.service';
import { UserSportsPreferences } from '../../core/models/sports.model';

@Component({
  selector: 'app-sports',
  standalone: true,
  imports: [DatePipe, FormsModule, NgTemplateOutlet],
  templateUrl: './sports.component.html'
})
export class SportsComponent implements OnInit {
  readonly svc = inject(SportsService);

  // ── Metadata dropdowns ────────────────────────────────────────────────────
  readonly availableSports  = signal<string[]>([]);
  readonly availableLeagues = signal<string[]>([]);
  readonly availableTeams   = signal<string[]>([]);

  // ── Currently selected dropdown values ───────────────────────────────────
  readonly selectedSport  = signal('');
  readonly selectedLeague = signal('');
  readonly selectedTeam   = signal('');

  // ── Loading states ────────────────────────────────────────────────────────
  readonly loadingLeagues = signal(false);
  readonly loadingTeams   = signal(false);

  // ── Local (unsaved) preference drafts ────────────────────────────────────
  readonly draftSports  = signal<string[]>([]);
  readonly draftLeagues = signal<string[]>([]);
  readonly draftTeams   = signal<string[]>([]);

  readonly saveSuccess = signal(false);

  // ── Event bucketing ───────────────────────────────────────────────────────
  readonly personalizedEvents = computed(() =>
    this.svc.upcomingEvents().filter(e => !e.isPopularFallback));
  readonly fallbackEvents = computed(() =>
    this.svc.upcomingEvents().filter(e => e.isPopularFallback));
  readonly onlyFallback = computed(() =>
    !this.svc.loading() &&
    this.personalizedEvents().length === 0 &&
    this.fallbackEvents().length > 0);

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  ngOnInit() {
    this.svc.getPreferences().subscribe(p => {
      this.draftSports .set([...p.favoriteSports]);
      this.draftLeagues.set([...p.favoriteLeagues]);
      this.draftTeams  .set([...p.favoriteTeams]);
    });
    this.svc.getAllSports().subscribe(sports => this.availableSports.set(sports));
    this.svc.getUpcomingEvents().subscribe();
  }

  // ── Cascading selection handlers ──────────────────────────────────────────
  onSportChange(sport: string) {
    this.selectedSport.set(sport);
    this.selectedLeague.set('');
    this.selectedTeam.set('');
    this.availableLeagues.set([]);
    this.availableTeams.set([]);
    if (!sport) return;
    this.loadingLeagues.set(true);
    this.svc.getLeaguesBySport(sport).subscribe({
      next:  l  => { this.availableLeagues.set(l); this.loadingLeagues.set(false); },
      error: () => this.loadingLeagues.set(false)
    });
  }

  onLeagueChange(league: string) {
    this.selectedLeague.set(league);
    this.selectedTeam.set('');
    this.availableTeams.set([]);
    if (!league) return;
    this.loadingTeams.set(true);
    this.svc.getTeamsByLeague(league).subscribe({
      next:  t  => { this.availableTeams.set(t); this.loadingTeams.set(false); },
      error: () => this.loadingTeams.set(false)
    });
  }

  // ── Add / remove chips ────────────────────────────────────────────────────
  addSport() {
    const v = this.selectedSport().trim();
    if (!v || this.draftSports().includes(v)) return;
    this.draftSports.update(a => [...a, v]);
    this.selectedSport.set('');
    this.selectedLeague.set('');
    this.selectedTeam.set('');
    this.availableLeagues.set([]);
    this.availableTeams.set([]);
  }

  addLeague() {
    const v = this.selectedLeague().trim();
    if (!v || this.draftLeagues().includes(v)) return;
    this.draftLeagues.update(a => [...a, v]);
    this.selectedLeague.set('');
    this.selectedTeam.set('');
    this.availableTeams.set([]);
  }

  addTeam() {
    const v = this.selectedTeam().trim();
    if (!v || this.draftTeams().includes(v)) return;
    this.draftTeams.update(a => [...a, v]);
    this.selectedTeam.set('');
  }

  removeSport(i: number)  { this.draftSports .update(a => a.filter((_, idx) => idx !== i)); }
  removeLeague(i: number) { this.draftLeagues.update(a => a.filter((_, idx) => idx !== i)); }
  removeTeam(i: number)   { this.draftTeams  .update(a => a.filter((_, idx) => idx !== i)); }

  // ── Save ──────────────────────────────────────────────────────────────────
  savePreferences() {
    const prefs: UserSportsPreferences = {
      favoriteSports:  this.draftSports(),
      favoriteLeagues: this.draftLeagues(),
      favoriteTeams:   this.draftTeams()
    };
    this.svc.updatePreferences(prefs).subscribe(() => {
      this.saveSuccess.set(true);
      this.svc.getUpcomingEvents().subscribe();
      setTimeout(() => this.saveSuccess.set(false), 3000);
    });
  }

  // ── Event card helpers ────────────────────────────────────────────────────
  statusClass(status: string) {
    return status === 'Live'     ? 'bg-green-100 text-green-700 ring-1 ring-green-300'
         : status === 'Finished' ? 'bg-gray-100 text-gray-500'
         : 'bg-blue-50 text-blue-600';
  }

  statusDot(status: string) {
    return status === 'Live'     ? 'bg-green-500 animate-pulse'
         : status === 'Finished' ? 'bg-gray-400'
         : 'bg-blue-400';
  }
}
