import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { YouTubePlaylist } from '../models/youtube-playlist.model';

@Injectable({ providedIn: 'root' })
export class YouTubeService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/v1/youtube`;

  private readonly _playlists  = signal<YouTubePlaylist[]>([]);
  private readonly _connected  = signal(false);
  readonly playlists  = computed(() => this._playlists());
  readonly connected  = this._connected.asReadonly();

  getAuthUrl() {
    return this.http.get<{ url: string }>(`${this.apiUrl}/auth-url`);
  }

  getPlaylists() {
    return this.http.get<YouTubePlaylist[]>(`${this.apiUrl}/playlists`).pipe(
      tap(playlists => { this._playlists.set(playlists); this._connected.set(true); })
    );
  }
}
