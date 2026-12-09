import { http } from './http'
import type { CreatePlayerPayload, Player, UpdatePlayerPayload } from './types'

export async function getPlayers(): Promise<Player[]> {
  const { data } = await http.get<Player[]>('/players')
  return data
}

export async function createPlayer(payload: CreatePlayerPayload): Promise<Player> {
  const { data } = await http.post<Player>('/players', payload)
  return data
}

export async function updatePlayer(id: number, payload: UpdatePlayerPayload): Promise<Player> {
  const { data } = await http.put<Player>(`/players/${id}`, payload)
  return data
}

export async function deletePlayer(id: number): Promise<void> {
  await http.delete(`/players/${id}`)
}

export async function verifyPlayerPassword(id: number, password: string): Promise<Player> {
  const { data } = await http.post<Player>(`/players/${id}/verify`, { password })
  return data
}
