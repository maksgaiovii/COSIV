import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SportsEvent, UserSportsPreferences } from '../models/sports.model';

@Injectable({ providedIn: 'root' })
export class SportsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/v1`;

  private readonly _preferences   = signal<UserSportsPreferences>({
    favoriteSports: [], favoriteTeams: [], favoriteLeagues: []
  });
  private readonly _upcomingEvents = signal<SportsEvent[]>([]);
  private readonly _loading        = signal(false);
  private readonly _saving         = signal(false);

  readonly preferences    = this._preferences.asReadonly();
  readonly upcomingEvents = this._upcomingEvents.asReadonly();
  readonly loading        = this._loading.asReadonly();
  readonly saving         = this._saving.asReadonly();

  getPreferences() {
    return this.http.get<UserSportsPreferences>(`${this.base}/user/preferences`).pipe(
      tap(p => this._preferences.set(p))
    );
  }

  updatePreferences(prefs: UserSportsPreferences) {
    this._saving.set(true);
    return this.http.put<UserSportsPreferences>(`${this.base}/user/preferences`, prefs).pipe(
      tap(p => { this._preferences.set(p); this._saving.set(false); })
    );
  }

  getUpcomingEvents() {
    this._loading.set(true);
    return this.http.get<SportsEvent[]>(`${this.base}/sports/upcoming`).pipe(
      tap({ next: e => { this._upcomingEvents.set(e); this._loading.set(false); },
            error: () => this._loading.set(false) })
    );
  }

  getAllSports() {
    return this.http.get<string[]>(`${this.base}/sports/metadata/sports`);
  }

  getLeaguesBySport(sport: string) {
    return this.http.get<string[]>(`${this.base}/sports/metadata/leagues`, {
      params: { sport }
    });
  }

  getTeamsByLeague(league: string) {
    return this.http.get<string[]>(`${this.base}/sports/metadata/teams`, {
      params: { league }
    });
  }
}
