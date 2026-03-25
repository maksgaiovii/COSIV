import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SportsService } from '../../core/services/sports.service';
import { UserSportsPreferences } from '../../core/models/sports.model';

@Component({
  selector: 'app-sports',
  standalone: true,
  imports: [DatePipe, FormsModule],
  templateUrl: './sports.component.html'
})
export class SportsComponent implements OnInit {
  readonly svc = inject(SportsService);

  // ── Saved preference chip arrays (editable drafts) ────────────────────────
  readonly draftSports  = signal<string[]>([]);
  readonly draftTeams   = signal<string[]>([]);
  readonly draftLeagues = signal<string[]>([]);

  // ── Dropdown options (populated by metadata calls) ────────────────────────
  readonly availableSports  = signal<string[]>([]);
  readonly availableLeagues = signal<string[]>([]);
  readonly availableTeams   = signal<string[]>([]);

  // ── Currently selected dropdown values ───────────────────────────────────
  selectedSport  = '';
  selectedLeague = '';
  selectedTeam   = '';

  // ── Loading states for dropdowns ─────────────────────────────────────────
  readonly loadingLeagues = signal(false);
  readonly loadingTeams   = signal(false);

  readonly saveSuccess = signal(false);

  ngOnInit() {
    this.svc.getPreferences().subscribe(p => {
      this.draftSports .set([...p.favoriteSports]);
      this.draftTeams  .set([...p.favoriteTeams]);
      this.draftLeagues.set([...p.favoriteLeagues]);
    });
    this.svc.getAllSports().subscribe(sports => this.availableSports.set(sports));
    this.svc.getUpcomingEvents().subscribe();
  }

  // ── Cascading selection handlers ──────────────────────────────────────────
  onSportSelected(sport: string) {
    this.selectedLeague = '';
    this.selectedTeam   = '';
    this.availableLeagues.set([]);
    this.availableTeams.set([]);
    if (!sport) return;
    this.loadingLeagues.set(true);
    this.svc.getLeaguesBySport(sport).subscribe({
      next:  l  => { this.availableLeagues.set(l); this.loadingLeagues.set(false); },
      error: () => this.loadingLeagues.set(false)
    });
  }

  onLeagueSelected(league: string) {
    this.selectedTeam = '';
    this.availableTeams.set([]);
    if (!league) return;
    this.loadingTeams.set(true);
    this.svc.getTeamsByLeague(league).subscribe({
      next:  t  => { this.availableTeams.set(t); this.loadingTeams.set(false); },
      error: () => this.loadingTeams.set(false)
    });
  }

  // ── Add selected values to draft arrays ───────────────────────────────────
  addSport() {
    this.addUnique(this.draftSports, this.selectedSport);
    this.selectedSport = '';
  }

  addLeague() {
    this.addUnique(this.draftLeagues, this.selectedLeague);
    this.selectedLeague = '';
  }

  addTeam() {
    this.addUnique(this.draftTeams, this.selectedTeam);
    this.selectedTeam = '';
  }

  removeItem(sig: WritableSignal<string[]>, index: number) {
    sig.update(arr => arr.filter((_: string, i: number) => i !== index));
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  savePreferences() {
    const prefs: UserSportsPreferences = {
      favoriteSports:  this.draftSports(),
      favoriteTeams:   this.draftTeams(),
      favoriteLeagues: this.draftLeagues()
    };
    this.svc.updatePreferences(prefs).subscribe(() => {
      this.saveSuccess.set(true);
      this.svc.getUpcomingEvents().subscribe();
      setTimeout(() => this.saveSuccess.set(false), 3000);
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  private addUnique(sig: WritableSignal<string[]>, value: string) {
    const v = value.trim();
    if (!v || sig().includes(v)) return;
    sig.update(arr => [...arr, v]);
  }

  statusClass(status: string) {
    return status === 'Live'
      ? 'bg-green-100 text-green-700 ring-1 ring-green-300'
      : status === 'Finished'
        ? 'bg-gray-100 text-gray-500'
        : 'bg-blue-50 text-blue-600';
  }

  statusDot(status: string) {
    return status === 'Live'     ? 'bg-green-500 animate-pulse' :
           status === 'Finished' ? 'bg-gray-400'                : 'bg-blue-400';
  }
}
