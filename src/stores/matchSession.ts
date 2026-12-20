import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { CreateMatchPayload } from '@/api'

export const ACTIVE_MATCH_STORAGE_KEY = 'goldenpong:active-match'

export const WINNING_POINTS = 7
export const MIN_WIN_MARGIN = 2
const DEUCE_THRESHOLD = WINNING_POINTS - 1

export interface MatchPlayerInfo {
  id: number
  name: string
}

export type ServerSide = 1 | -1

export interface StoredMatchSession {
  player1: MatchPlayerInfo
  player2: MatchPlayerInfo
  points1: number
  points2: number
  firstServer: ServerSide
  date: string
  status: 'playing' | 'finished'
  startedAt: string
}

export function formatLocalDate(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getMatchWinner(points1: number, points2: number): 1 | 2 | null {
  const maxPoints = Math.max(points1, points2)
  const diff = Math.abs(points1 - points2)
  if (maxPoints >= WINNING_POINTS && diff >= MIN_WIN_MARGIN) {
    return points1 > points2 ? 1 : 2
  }
  return null
}

function isValidFinishedScore(points1: number, points2: number): boolean {
  const maxPoints = Math.max(points1, points2)
  const diff = Math.abs(points1 - points2)
  if (maxPoints < WINNING_POINTS || diff < MIN_WIN_MARGIN) return false
  return maxPoints === WINNING_POINTS || diff === MIN_WIN_MARGIN
}

export function getCurrentServer(
  points1: number,
  points2: number,
  firstServer: ServerSide,
): ServerSide {
  const total = points1 + points2
  if (points1 >= DEUCE_THRESHOLD && points2 >= DEUCE_THRESHOLD) {
    return total % 2 === 0 ? firstServer : (firstServer === 1 ? -1 : 1)
  }
  return Math.floor(total / 2) % 2 === 0 ? firstServer : (firstServer === 1 ? -1 : 1)
}

function randomServer(): ServerSide {
  return Math.random() < 0.5 ? 1 : -1
}

function isValidPlayer(value: unknown): value is MatchPlayerInfo {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'number' &&
    Number.isInteger(record.id) &&
    record.id > 0 &&
    typeof record.name === 'string' &&
    record.name.trim().length > 0
  )
}

function parseStoredSession(raw: string | null): StoredMatchSession | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const data = parsed as Record<string, unknown>

    if (!isValidPlayer(data.player1) || !isValidPlayer(data.player2)) return null
    if (data.player1.id === data.player2.id) return null

    const points1 = data.points1
    const points2 = data.points2
    if (
      typeof points1 !== 'number' ||
      !Number.isInteger(points1) ||
      points1 < 0 ||
      typeof points2 !== 'number' ||
      !Number.isInteger(points2) ||
      points2 < 0
    ) {
      return null
    }

    const firstServer = data.firstServer
    if (firstServer !== 1 && firstServer !== -1) return null

    const date = typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)
      ? data.date
      : formatLocalDate()

    const winner = getMatchWinner(points1, points2)
    if (winner !== null && !isValidFinishedScore(points1, points2)) {
      return null
    }
    const status: 'playing' | 'finished' = winner !== null ? 'finished' : 'playing'

    return {
      player1: { id: data.player1.id, name: data.player1.name },
      player2: { id: data.player2.id, name: data.player2.name },
      points1,
      points2,
      firstServer,
      date,
      status,
      startedAt: typeof data.startedAt === 'string' ? data.startedAt : new Date().toISOString(),
    }
  } catch {
    return null
  }
}

function writeStorage(session: StoredMatchSession): void {
  try {
    window.localStorage.setItem(ACTIVE_MATCH_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Ignore quota or private-mode storage errors
  }
}

function removeStorage(): void {
  try {
    window.localStorage.removeItem(ACTIVE_MATCH_STORAGE_KEY)
  } catch {
    // Ignore storage access errors
  }
}

export const useMatchSessionStore = defineStore('matchSession', () => {
  const session = ref<StoredMatchSession | null>(null)
  // In-memory flag to distinguish direct navigation from /play vs. reloading /match.
  const startedFromLobby = ref(false)

  const winner = computed<1 | 2 | null>(() => {
    if (!session.value) return null
    return getMatchWinner(session.value.points1, session.value.points2)
  })

  const currentServer = computed<ServerSide>(() => {
    if (!session.value) return 1
    return getCurrentServer(
      session.value.points1,
      session.value.points2,
      session.value.firstServer,
    )
  })

  const isDeuce = computed(() => {
    if (!session.value) return false
    const { points1, points2 } = session.value
    return points1 >= DEUCE_THRESHOLD && points2 >= DEUCE_THRESHOLD && points1 === points2
  })

  const matchPointPlayer = computed<1 | 2 | null>(() => {
    if (!session.value || winner.value !== null) return null
    const { points1, points2 } = session.value
    if (points1 >= WINNING_POINTS - 1 && points1 - points2 >= MIN_WIN_MARGIN - 1) {
      return 1
    }
    if (points2 >= WINNING_POINTS - 1 && points2 - points1 >= MIN_WIN_MARGIN - 1) {
      return 2
    }
    return null
  })

  function startNewMatch(player1: MatchPlayerInfo, player2: MatchPlayerInfo): StoredMatchSession {
    const next: StoredMatchSession = {
      player1: { id: player1.id, name: player1.name },
      player2: { id: player2.id, name: player2.name },
      points1: 0,
      points2: 0,
      firstServer: randomServer(),
      date: formatLocalDate(),
      status: 'playing',
      startedAt: new Date().toISOString(),
    }
    session.value = next
    startedFromLobby.value = true
    writeStorage(next)
    return next
  }

  function hydrateFromStorage(): { session: StoredMatchSession | null; restoredFromReload: boolean } {
    const fromLobby = startedFromLobby.value
    startedFromLobby.value = false

    const stored = parseStoredSession(window.localStorage.getItem(ACTIVE_MATCH_STORAGE_KEY))
    if (!stored) {
      session.value = null
      removeStorage()
      return { session: null, restoredFromReload: false }
    }

    session.value = stored
    return {
      session: stored,
      restoredFromReload: !fromLobby && stored.status === 'playing',
    }
  }

  function recordPoint(scorer: 1 | 2): {
    points1: number
    points2: number
    winner: 1 | 2 | null
  } | null {
    if (!session.value || session.value.status === 'finished') return null

    const points1 = session.value.points1 + (scorer === 1 ? 1 : 0)
    const points2 = session.value.points2 + (scorer === 2 ? 1 : 0)
    const matchWinner = getMatchWinner(points1, points2)

    const updated: StoredMatchSession = {
      ...session.value,
      points1,
      points2,
      status: matchWinner !== null ? 'finished' : 'playing',
    }

    session.value = updated
    writeStorage(updated)

    return { points1, points2, winner: matchWinner }
  }

  function resetCurrentMatch(): StoredMatchSession | null {
    if (!session.value) return null
    const next: StoredMatchSession = {
      ...session.value,
      points1: 0,
      points2: 0,
      firstServer: randomServer(),
      date: formatLocalDate(),
      status: 'playing',
      startedAt: new Date().toISOString(),
    }
    session.value = next
    writeStorage(next)
    return next
  }

  function buildCreateMatchPayload(): CreateMatchPayload | null {
    if (!session.value || winner.value === null) return null
    return {
      date: session.value.date,
      player1_id: session.value.player1.id,
      player2_id: session.value.player2.id,
      points1: session.value.points1,
      points2: session.value.points2,
    }
  }

  function clearSession(): void {
    session.value = null
    startedFromLobby.value = false
    removeStorage()
  }

  function discardUnfinishedSession(): void {
    clearSession()
  }

  return {
    session,
    winner,
    currentServer,
    isDeuce,
    matchPointPlayer,
    startNewMatch,
    hydrateFromStorage,
    recordPoint,
    resetCurrentMatch,
    buildCreateMatchPayload,
    clearSession,
    discardUnfinishedSession,
  }
})
