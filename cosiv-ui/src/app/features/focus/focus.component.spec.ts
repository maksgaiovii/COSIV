import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { FocusComponent } from './focus.component';
import { YouTubeService } from '../../core/services/youtube.service';
import { CalendarService } from '../../core/services/calendar.service';
import { YouTubePlaylist } from '../../core/models/youtube-playlist.model';
import { YoutubeVideo } from '../../core/models/youtube-video.model';
import { CalendarEvent } from '../../core/models/calendar-event.model';

const mockPlaylist = (id = 'pl1'): YouTubePlaylist => ({
  id,
  title: `Playlist ${id}`,
  description: `Desc ${id}`,
  thumbnailUrl: `https://img.youtube.com/vi/${id}/default.jpg`
});

const mockEvent = (id = 'ev1'): CalendarEvent => ({
  id, summary: `Event ${id}`, description: '', start: '2026-03-24T09:00:00Z', end: '2026-03-24T10:00:00Z', htmlLink: ''
});

const mockVideo = (id = 'v1'): YoutubeVideo => ({
  id,
  title: `Video ${id}`,
  description: `VDesc ${id}`,
  thumbnailUrl: `https://img.youtube.com/vi/${id}/mqdefault.jpg`,
  videoUrl: `https://www.youtube.com/watch?v=${id}`
});

function createYtMock(playlists: YouTubePlaylist[] = []) {
  const _playlists      = signal<YouTubePlaylist[]>(playlists);
  const _connected      = signal(false);
  const _selectedId     = signal<string | null>(null);
  const _videos         = signal<YoutubeVideo[]>([]);
  const _videosLoading  = signal(false);
  return {
    playlists:       _playlists.asReadonly(),
    connected:       _connected.asReadonly(),
    selectedId:      _selectedId.asReadonly(),
    videos:          _videos.asReadonly(),
    videosLoading:   _videosLoading.asReadonly(),
    _playlistsSignal:     _playlists,
    _connectedSignal:     _connected,
    _selectedIdSignal:    _selectedId,
    _videosSignal:        _videos,
    _videosLoadingSignal: _videosLoading,
    getAuthUrl:      vi.fn().mockReturnValue(of({ url: 'https://accounts.google.com/auth' })),
    getPlaylists:    vi.fn().mockReturnValue(of(playlists)),
    selectPlaylist:  vi.fn().mockReturnValue(of([])),
    clearSelection:  vi.fn()
  };
}

function createCalMock() {
  const _events = signal<CalendarEvent[]>([]);
  return {
    events:          _events.asReadonly(),
    getWeeklyEvents: vi.fn().mockReturnValue(of([])),
    updateEvent:     vi.fn().mockReturnValue(of(null))
  };
}

describe('FocusComponent', () => {
  let fixture: ComponentFixture<FocusComponent>;
  let ytMock: ReturnType<typeof createYtMock>;
  let calMock: ReturnType<typeof createCalMock>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    ytMock  = createYtMock();
    calMock = createCalMock();

    TestBed.configureTestingModule({
      imports: [FocusComponent],
      providers: [
        { provide: YouTubeService,  useValue: ytMock  },
        { provide: CalendarService, useValue: calMock }
      ]
    });

    fixture = TestBed.createComponent(FocusComponent);
    fixture.detectChanges();
  });

  afterEach(() => { vi.unstubAllGlobals(); TestBed.resetTestingModule(); });

  it('should create', () => expect(fixture.componentInstance).toBeTruthy());

  it('should call getPlaylists on init', () => {
    expect(ytMock.getPlaylists).toHaveBeenCalledOnce();
  });

  it('should render the Connect Google button', () => {
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="connect-btn"]');
    expect(btn).toBeTruthy();
    expect(btn.textContent).toContain('Connect Google (YouTube & Calendar)');
  });

  it('clicking connect button calls getAuthUrl and redirects', () => {
    const locationStub = { href: '' };
    vi.stubGlobal('location', locationStub);

    fixture.nativeElement.querySelector('[data-testid="connect-btn"]').click();
    fixture.detectChanges();

    expect(ytMock.getAuthUrl).toHaveBeenCalledOnce();
    expect(locationStub.href).toBe('https://accounts.google.com/auth');
  });

  it('should show "Connect Google" text when not connected and no playlists', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="playlist-card"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Connect your Google account');
  });

  it('should show "No playlists found" when connected but playlists is empty', () => {
    ytMock._connectedSignal.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="playlist-card"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No playlists found');
    expect(fixture.nativeElement.textContent).not.toContain('Connect your Google account');
  });

  it('should render playlist cards when signal has data', () => {
    ytMock._playlistsSignal.set([mockPlaylist('pl1'), mockPlaylist('pl2')]);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('[data-testid="playlist-card"]');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Playlist pl1');
  });

  it('should render the calendar-timeline child component', () => {
    expect(fixture.nativeElement.querySelector('app-calendar-timeline')).toBeTruthy();
  });

  it('clicking a playlist card calls selectPlaylist with its id', () => {
    ytMock._playlistsSignal.set([mockPlaylist('pl1'), mockPlaylist('pl2')]);
    fixture.detectChanges();

    const cards: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('[data-testid="playlist-card"]');
    cards[0].click();
    fixture.detectChanges();

    expect(ytMock.selectPlaylist).toHaveBeenCalledWith('pl1');
  });

  it('should show video cards when selectedId is set and videos are loaded', () => {
    ytMock._playlistsSignal.set([mockPlaylist('pl1')]);
    ytMock._selectedIdSignal.set('pl1');
    ytMock._videosSignal.set([mockVideo('v1'), mockVideo('v2')]);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('[data-testid="video-card"]');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Video v1');
  });

  it('should show loading text while videosLoading is true', () => {
    ytMock._playlistsSignal.set([mockPlaylist('pl1')]);
    ytMock._selectedIdSignal.set('pl1');
    ytMock._videosLoadingSignal.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Loading videos');
  });

  it('back button calls clearSelection', () => {
    ytMock._playlistsSignal.set([mockPlaylist('pl1')]);
    ytMock._selectedIdSignal.set('pl1');
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[data-testid="back-btn"]') as HTMLButtonElement).click();
    expect(ytMock.clearSelection).toHaveBeenCalledOnce();
  });

  it('should not throw when getPlaylists returns 401', () => {
    ytMock.getPlaylists.mockReturnValue(throwError(() => ({ status: 401 })));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [FocusComponent],
      providers: [
        { provide: YouTubeService,  useValue: ytMock  },
        { provide: CalendarService, useValue: calMock }
      ]
    });
    const f = TestBed.createComponent(FocusComponent);
    expect(() => f.detectChanges()).not.toThrow();
  });
});
