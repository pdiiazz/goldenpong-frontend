export type StandingsKind = 'points' | 'wins'

// Points leaderboard row (GET /api/standings/points).
export interface PointsStanding {
  position: number
  name: string
  totalPoints: number
}

// Wins leaderboard row (GET /api/standings/wins).
export interface WinsStanding {
  position: number
  name: string
  gamesWon: number
  gamesLost: number
}

// Player shape returned by the backend API (GET /api/players).
export interface Player {
  id: number
  name: string
  games_won: number
  games_lost: number
  total_points: number
  active: boolean | null
}

export interface CreatePlayerPayload {
  name: string
  password: string
}

export interface UpdatePlayerPayload {
  name: string
  password?: string
}

// Match shape accepted and returned by the backend API (/api/matches).
export interface CreateMatchPayload {
  date: string
  player1_id: number
  player2_id: number
  points1: number
  points2: number
}

export interface Match {
  id: number
  date: string
  player1_id: number
  player2_id: number
  points1: number
  points2: number
  active: boolean | null
}
