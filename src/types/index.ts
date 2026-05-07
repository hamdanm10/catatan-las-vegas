export interface Player {
  id: string;
  name: string;
}

export interface Round {
  id: string;
  roundNumber: number;
  scores: Record<string, number>; // playerId -> score
  createdAt: string;
}

export interface Game {
  id: string;
  name: string;
  players: Player[];
  rounds: Round[];
  currentRound: number;
  createdAt: string;
}
