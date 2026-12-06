export interface Jugador {
  id: number
  nombre: string
}

export interface RankingItem {
  posicion: number
  jugador: Jugador
  victorias: number
  derrotas: number
  puntos: number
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
