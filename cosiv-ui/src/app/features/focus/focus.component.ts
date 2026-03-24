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
          class="flex items-center gap-2 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.04 0 12 0 12s0 3.96.5 5.81a3.02 3.02 0 0 0 2.12 2.14C4.46 20.5 12 20.5 12 20.5s7.54 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.96 24 12 24 12s0-3.96-.5-5.81zM9.75 15.02V8.98L15.5 12l-5.75 3.02z"/>
          </svg>
          Connect Google (YouTube &amp; Calendar)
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
            <h2 class="text-lg font-semibold text-gray-700 mb-4">YouTube Playlists</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              @for (playlist of youTubeService.playlists(); track playlist.id) {
                <div data-testid="playlist-card" class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
                  <img
                    [src]="playlist.thumbnailUrl"
                    [alt]="playlist.title"
                    class="w-full h-36 object-cover bg-gray-100"
                  />
                  <div class="p-4">
                    <h3 class="font-semibold text-gray-800 truncate">{{ playlist.title }}</h3>
                    <p class="text-sm text-gray-500 mt-1 line-clamp-2">{{ playlist.description }}</p>
                  </div>
                </div>
              }
            </div>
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

  connectGoogle() {
    this.youTubeService.getAuthUrl().subscribe(({ url }) => {
      window.location.href = url;
    });
  }
}
