export interface SportsEvent {
  id: string;
  sport: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  matchDate: string;
  status: 'Live' | 'Upcoming' | 'Finished';
  isPopularFallback?: boolean;
}

export interface UserSportsPreferences {
  favoriteSports: string[];
  favoriteTeams: string[];
  favoriteLeagues: string[];
}
