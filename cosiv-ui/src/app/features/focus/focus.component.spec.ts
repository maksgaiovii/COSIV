import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { FocusComponent } from './focus.component';
import { YouTubeService } from '../../core/services/youtube.service';
import { YouTubePlaylist } from '../../core/models/youtube-playlist.model';

const mockPlaylist = (id = 'pl1'): YouTubePlaylist => ({
  id,
  title: `Playlist ${id}`,
  description: `Desc ${id}`,
  thumbnailUrl: `https://img.youtube.com/vi/${id}/default.jpg`
});

function createMockService(playlists: YouTubePlaylist[] = []) {
  const _playlists = signal<YouTubePlaylist[]>(playlists);
  return {
    playlists: _playlists.asReadonly(),
    _playlistsSignal: _playlists,
    getAuthUrl: vi.fn().mockReturnValue(of({ url: 'https://accounts.google.com/auth' })),
    getPlaylists: vi.fn().mockReturnValue(of(playlists))
  };
}

describe('FocusComponent', () => {
  let fixture: ComponentFixture<FocusComponent>;
  let mockService: ReturnType<typeof createMockService>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    mockService = createMockService();

    TestBed.configureTestingModule({
      imports: [FocusComponent],
      providers: [{ provide: YouTubeService, useValue: mockService }]
    });

    fixture = TestBed.createComponent(FocusComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should call getPlaylists on init', () => {
    expect(mockService.getPlaylists).toHaveBeenCalledOnce();
  });

  it('should render the Connect YouTube button', () => {
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="connect-btn"]');
    expect(btn).toBeTruthy();
    expect(btn.textContent).toContain('Connect YouTube');
  });

  it('clicking Connect YouTube button calls getAuthUrl and redirects', () => {
    const locationStub = { href: '' };
    vi.stubGlobal('location', locationStub);

    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="connect-btn"]');
    btn.click();
    fixture.detectChanges();

    expect(mockService.getAuthUrl).toHaveBeenCalledOnce();
    expect(locationStub.href).toBe('https://accounts.google.com/auth');
  });

  it('should show empty-state text when no playlists', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="playlist-card"]')).toBeNull();
    expect(el.textContent).toContain('Connect your YouTube account');
  });

  it('should render playlist cards when signal has data', () => {
    const playlists = [mockPlaylist('pl1'), mockPlaylist('pl2')];
    mockService._playlistsSignal.set(playlists);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('[data-testid="playlist-card"]');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Playlist pl1');
    expect(cards[1].textContent).toContain('Playlist pl2');
  });

  it('should render thumbnail images inside playlist cards', () => {
    mockService._playlistsSignal.set([mockPlaylist('pl1')]);
    fixture.detectChanges();

    const img: HTMLImageElement = fixture.nativeElement.querySelector('[data-testid="playlist-card"] img');
    expect(img).toBeTruthy();
    expect(img.src).toContain('pl1');
  });

  it('should not throw when getPlaylists returns 401', () => {
    mockService.getPlaylists.mockReturnValue(throwError(() => ({ status: 401 })));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [FocusComponent],
      providers: [{ provide: YouTubeService, useValue: mockService }]
    });
    const f = TestBed.createComponent(FocusComponent);
    expect(() => f.detectChanges()).not.toThrow();
  });
});
