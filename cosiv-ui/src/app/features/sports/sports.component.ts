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

  // Local editable copies of preference arrays
  readonly draftSports  = signal<string[]>([]);
  readonly draftTeams   = signal<string[]>([]);
  readonly draftLeagues = signal<string[]>([]);

  // Input bindings
  newSport  = '';
  newTeam   = '';
  newLeague = '';

  readonly saveSuccess = signal(false);

  ngOnInit() {
    this.svc.getPreferences().subscribe(p => {
      this.draftSports .set([...p.favoriteSports]);
      this.draftTeams  .set([...p.favoriteTeams]);
      this.draftLeagues.set([...p.favoriteLeagues]);
    });
    this.svc.getUpcomingEvents().subscribe();
  }

  // ── Chip management ────────────────────────────────────────────────────────
  addItem(sig: WritableSignal<string[]>, value: string, reset: () => void) {
    const trimmed = value.trim();
    if (!trimmed || sig().includes(trimmed)) return;
    sig.update(arr => [...arr, trimmed]);
    reset();
  }

  removeItem(sig: WritableSignal<string[]>, index: number) {
    sig.update(arr => arr.filter((_: string, i: number) => i !== index));
  }

  addSport()  { this.addItem(this.draftSports,  this.newSport,  () => this.newSport  = ''); }
  addTeam()   { this.addItem(this.draftTeams,   this.newTeam,   () => this.newTeam   = ''); }
  addLeague() { this.addItem(this.draftLeagues, this.newLeague, () => this.newLeague = ''); }

  // ── Save ───────────────────────────────────────────────────────────────────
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

  // ── Helpers ────────────────────────────────────────────────────────────────
  statusClass(status: string) {
    return status === 'Live'
      ? 'bg-green-100 text-green-700 ring-1 ring-green-300'
      : status === 'Finished'
        ? 'bg-gray-100 text-gray-500'
        : 'bg-blue-50 text-blue-600';
  }

  statusDot(status: string) {
    return status === 'Live' ? 'bg-green-500 animate-pulse' :
           status === 'Finished' ? 'bg-gray-400' : 'bg-blue-400';
  }
}
