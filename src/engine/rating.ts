import type { BotDifficulty } from './types';

export interface RatingProfile {
  rating: number;
  peakRating: number;
  games: number;
  wins: number;
  draws: number;
  losses: number;
}

export const BOT_RATINGS: Record<BotDifficulty, number> = {
  easy: 600,
  medium: 1050,
  hard: 1500,
};

const STORAGE_KEY = 'checkers-rating-v1';
const INITIAL_RATING = 800;
const RATING_FLOOR = 100;
export const MIN_RATED_PLIES = 8; // At least 4 full moves

export function getInitialProfile(): RatingProfile {
  return {
    rating: INITIAL_RATING,
    peakRating: INITIAL_RATING,
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
  };
}

export function loadRatingProfile(): RatingProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialProfile();
    const parsed = JSON.parse(raw);
    return {
      ...getInitialProfile(),
      ...parsed,
    };
  } catch {
    return getInitialProfile();
  }
}

export function saveRatingProfile(profile: RatingProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

function getKFactor(gamesPlayed: number): number {
  if (gamesPlayed < 10) return 32;
  if (gamesPlayed < 30) return 24;
  return 16;
}

export function applyEloResult(
  profile: RatingProfile,
  opponentRating: number,
  outcome: 'win' | 'draw' | 'loss'
): { nextProfile: RatingProfile; delta: number } {
  const actualScore = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - profile.rating) / 400));
  const k = getKFactor(profile.games);

  let delta = Math.round(k * (actualScore - expectedScore));
  // Ensure a win against an equal/higher opponent gives at least +1, loss gives at most -1
  if (outcome === 'win' && delta === 0 && expectedScore < 0.95) delta = 1;
  if (outcome === 'loss' && delta === 0 && expectedScore > 0.05) delta = -1;

  const nextRating = Math.max(RATING_FLOOR, profile.rating + delta);
  const actualDelta = nextRating - profile.rating;

  const nextProfile: RatingProfile = {
    rating: nextRating,
    peakRating: Math.max(profile.peakRating, nextRating),
    games: profile.games + 1,
    wins: profile.wins + (outcome === 'win' ? 1 : 0),
    draws: profile.draws + (outcome === 'draw' ? 1 : 0),
    losses: profile.losses + (outcome === 'loss' ? 1 : 0),
  };

  return { nextProfile, delta: actualDelta };
}
