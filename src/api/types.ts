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

export interface PartidaResultado {
  jugadorIzquierdaId: number
  jugadorDerechaId: number
  puntosIzquierda: number
  puntosDerecha: number
  rondasIzquierda: number
  rondasDerecha: number
  fecha?: string
}

export interface Partida extends PartidaResultado {
  id: number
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
