import { http } from './http'
import type { RankingItem } from './types'

export async function getRanking(): Promise<RankingItem[]> {
  const { data } = await http.get<RankingItem[]>('/rankings')
  return data
}
