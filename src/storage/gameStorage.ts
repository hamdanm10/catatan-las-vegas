import AsyncStorage from '@react-native-async-storage/async-storage';
import { Game, Player } from '../types';

const GAMES_KEY = '@cardscorer_games';

export async function getGames(): Promise<Game[]> {
  try {
    const data = await AsyncStorage.getItem(GAMES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export async function getGame(id: string): Promise<Game | null> {
  const games = await getGames();
  return games.find(g => g.id === id) ?? null;
}

export async function saveGame(game: Game): Promise<void> {
  const games = await getGames();
  const idx = games.findIndex(g => g.id === game.id);
  if (idx >= 0) {
    games[idx] = game;
  } else {
    games.unshift(game);
  }
  await AsyncStorage.setItem(GAMES_KEY, JSON.stringify(games));
}

export async function deleteGame(gameId: string): Promise<void> {
  const games = await getGames();
  await AsyncStorage.setItem(
    GAMES_KEY,
    JSON.stringify(games.filter(g => g.id !== gameId)),
  );
}

export function getTotalScore(game: Game, playerId: string): number {
  return game.rounds.reduce((sum, r) => sum + (r.scores[playerId] ?? 0), 0);
}

export function getLeader(game: Game): Player | null {
  if (!game.players.length) return null;
  return game.players.reduce((best, p) =>
    getTotalScore(game, p.id) > getTotalScore(game, best.id) ? p : best,
  );
}
