export type StandingsKind = 'points' | 'wins'

// Fila del ranking de puntuadores (GET /api/standings/points).
export interface PointsStanding {
  position: number
  name: string
  totalPoints: number
}

// Fila del ranking de partidas ganadas (GET /api/standings/wins).
export interface WinsStanding {
  position: number
  name: string
  gamesWon: number
  gamesLost: number
}

// Jugador tal y como lo devuelve el backend real (GET /api/players).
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

// Partida tal y como la recibe y devuelve el backend real (/api/matches).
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
