import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { YouTubeService } from './youtube.service';
import { YouTubePlaylist } from '../models/youtube-playlist.model';
import { environment } from '../../../environments/environment';

const API_URL = `${environment.apiUrl}/api/v1/youtube`;

const mockPlaylist = (id = 'pl1'): YouTubePlaylist => ({
  id,
  title: `Playlist ${id}`,
  description: `Description for ${id}`,
  thumbnailUrl: `https://img.youtube.com/vi/${id}/default.jpg`
});

describe('YouTubeService', () => {
  let service: YouTubeService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(YouTubeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { httpMock.verify(); TestBed.resetTestingModule(); });

  describe('getAuthUrl()', () => {
    it('should GET auth-url endpoint and return url object', () => {
      const mockResponse = { url: 'https://accounts.google.com/o/oauth2/v2/auth?client_id=test' };
      let result: { url: string } | undefined;

      service.getAuthUrl().subscribe(r => (result = r));

      const req = httpMock.expectOne(`${API_URL}/auth-url`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);

      expect(result).toEqual(mockResponse);
      expect(result?.url).toContain('accounts.google.com');
    });
  });

  describe('getPlaylists()', () => {
    it('should GET playlists and update the signal', () => {
      const playlists = [mockPlaylist('pl1'), mockPlaylist('pl2')];

      service.getPlaylists().subscribe();

      const req = httpMock.expectOne(`${API_URL}/playlists`);
      expect(req.request.method).toBe('GET');
      req.flush(playlists);

      expect(service.playlists()).toEqual(playlists);
      expect(service.playlists().length).toBe(2);
    });

    it('should set signal to empty array when response is empty', () => {
      service.getPlaylists().subscribe();
      httpMock.expectOne(`${API_URL}/playlists`).flush([]);
      expect(service.playlists()).toEqual([]);
    });

    it('should replace signal on subsequent calls', () => {
      service.getPlaylists().subscribe();
      httpMock.expectOne(`${API_URL}/playlists`).flush([mockPlaylist('pl1'), mockPlaylist('pl2')]);
      expect(service.playlists().length).toBe(2);

      service.getPlaylists().subscribe();
      httpMock.expectOne(`${API_URL}/playlists`).flush([mockPlaylist('pl3')]);
      expect(service.playlists().length).toBe(1);
      expect(service.playlists()[0].id).toBe('pl3');
    });
  });
});
