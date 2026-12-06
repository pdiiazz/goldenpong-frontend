import { http } from './http'
import type { Partida, PartidaResultado } from './types'

export async function getPartidas(): Promise<Partida[]> {
  const { data } = await http.get<Partida[]>('/partidas')
  return data
}

export async function guardarPartida(resultado: PartidaResultado): Promise<Partida> {
  const { data } = await http.post<Partida>('/partidas', resultado)
  return data
}
