import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { YouTubePlaylist } from '../models/youtube-playlist.model';
import { YoutubeVideo } from '../models/youtube-video.model';

@Injectable({ providedIn: 'root' })
export class YouTubeService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/v1/youtube`;

  private readonly _playlists      = signal<YouTubePlaylist[]>([]);
  private readonly _connected      = signal(false);
  private readonly _selectedId     = signal<string | null>(null);
  private readonly _videos         = signal<YoutubeVideo[]>([]);
  private readonly _videosLoading  = signal(false);

  readonly playlists      = computed(() => this._playlists());
  readonly connected      = this._connected.asReadonly();
  readonly selectedId     = this._selectedId.asReadonly();
  readonly videos         = this._videos.asReadonly();
  readonly videosLoading  = this._videosLoading.asReadonly();

  getAuthUrl() {
    return this.http.get<{ url: string }>(`${this.apiUrl}/auth-url`);
  }

  getPlaylists() {
    return this.http.get<YouTubePlaylist[]>(`${this.apiUrl}/playlists`).pipe(
      tap(playlists => { this._playlists.set(playlists); this._connected.set(true); })
    );
  }

  selectPlaylist(playlistId: string) {
    this._selectedId.set(playlistId);
    this._videos.set([]);
    this._videosLoading.set(true);
    return this.http.get<YoutubeVideo[]>(`${this.apiUrl}/playlists/${playlistId}/videos`).pipe(
      tap(videos => { this._videos.set(videos); this._videosLoading.set(false); })
    );
  }

  clearSelection() {
    this._selectedId.set(null);
    this._videos.set([]);
  }
}
