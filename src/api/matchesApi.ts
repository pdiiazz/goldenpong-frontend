import { http } from './http'
import type { CreateMatchPayload, Match } from './types'

export async function getMatches(): Promise<Match[]> {
  const { data } = await http.get<Match[]>('/matches')
  return data
}

export async function createMatch(payload: CreateMatchPayload): Promise<Match> {
  const { data } = await http.post<Match>('/matches', payload)
  return data
}
