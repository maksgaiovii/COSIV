import { Component, inject, OnInit } from '@angular/core';
import { YouTubeService } from '../../core/services/youtube.service';
import { CalendarTimelineComponent } from './components/calendar-timeline/calendar-timeline.component';

@Component({
  selector: 'app-focus',
  standalone: true,
  imports: [CalendarTimelineComponent],
  template: `
    <div class="p-8">
      <div class="flex items-center justify-between mb-8">
        <h1 class="text-2xl font-bold text-gray-800">Focus</h1>
        <button
          data-testid="connect-btn"
          (click)="connectGoogle()"
          class="flex items-center gap-2 bg-white hover:bg-gray-50 active:bg-gray-100 text-gray-700 text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm border border-gray-200"
        >
          <!-- Google G logo -->
          <svg class="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Connect Google Account
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <!-- Calendar column -->
        <section>
          <app-calendar-timeline />
        </section>

        <!-- YouTube column -->
        <section>
          @if (youTubeService.playlists().length > 0) {
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-lg font-semibold text-gray-700">YouTube</h2>
              @if (youTubeService.selectedId()) {
                <button
                  data-testid="back-btn"
                  (click)="youTubeService.clearSelection()"
                  class="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                >← Back to playlists</button>
              }
            </div>

            @if (!youTubeService.selectedId()) {
              <!-- Playlist picker -->
              <div class="space-y-2">
                @for (playlist of youTubeService.playlists(); track playlist.id) {
                  <button
                    data-testid="playlist-card"
                    (click)="selectPlaylist(playlist.id)"
                    class="w-full flex items-center gap-3 bg-white rounded-xl border border-gray-100
                           shadow-sm px-4 py-3 text-left hover:shadow-md hover:border-blue-200
                           transition-all group"
                  >
                    <img
                      [src]="playlist.thumbnailUrl"
                      [alt]="playlist.title"
                      class="w-14 h-10 object-cover rounded-lg bg-gray-100 flex-shrink-0"
                    />
                    <div class="min-w-0">
                      <p class="font-semibold text-gray-800 truncate group-hover:text-blue-700 transition-colors">
                        {{ playlist.title }}
                      </p>
                      <p class="text-xs text-gray-400 truncate">{{ playlist.description }}</p>
                    </div>
                    <span class="ml-auto text-gray-300 group-hover:text-blue-400 transition-colors flex-shrink-0">›</span>
                  </button>
                }
              </div>
            } @else {
              <!-- Video list -->
              @if (youTubeService.videosLoading()) {
                <p class="text-sm text-gray-400 mt-4">Loading videos…</p>
              } @else if (youTubeService.videos().length === 0) {
                <p class="text-sm text-gray-400 mt-4">No videos in this playlist.</p>
              } @else {
                <div class="space-y-2 overflow-y-auto" style="max-height: 480px">
                  @for (video of youTubeService.videos(); track video.id) {
                    <a
                      data-testid="video-card"
                      [href]="video.videoUrl"
                      target="_blank"
                      rel="noopener"
                      class="flex items-center gap-3 bg-white rounded-xl border border-gray-100
                             shadow-sm px-4 py-3 hover:shadow-md hover:border-blue-200
                             transition-all group"
                    >
                      <img
                        [src]="video.thumbnailUrl"
                        [alt]="video.title"
                        class="w-20 h-12 object-cover rounded-lg bg-gray-100 flex-shrink-0"
                      />
                      <div class="min-w-0">
                        <p class="font-semibold text-gray-800 truncate text-sm group-hover:text-blue-700 transition-colors">
                          {{ video.title }}
                        </p>
                        <p class="text-xs text-gray-400 truncate">{{ video.description }}</p>
                      </div>
                    </a>
                  }
                </div>
              }
            }
          } @else if (youTubeService.connected()) {
            <p class="text-gray-400 text-sm mt-4">No playlists found in your YouTube account.</p>
          } @else {
            <p class="text-gray-400 text-sm mt-4">Connect your Google account to see your playlists here.</p>
          }
        </section>
      </div>
    </div>
  `
})
export class FocusComponent implements OnInit {
  readonly youTubeService = inject(YouTubeService);

  ngOnInit() {
    this.youTubeService.getPlaylists().subscribe({
      error: (err) => { if (err.status !== 401 && err.status !== 404) console.error(err); }
    });
  }

  selectPlaylist(playlistId: string) {
    this.youTubeService.selectPlaylist(playlistId).subscribe({
      error: (err) => { if (err.status !== 401 && err.status !== 404) console.error(err); }
    });
  }

  connectGoogle() {
    this.youTubeService.getAuthUrl().subscribe(({ url }) => {
      window.location.href = url;
    });
  }
}
