import { http } from './http'
import type { PointsStanding, StandingsKind, WinsStanding } from './types'

const STANDINGS_ENDPOINTS: Record<StandingsKind, { path: string; filename: string }> = {
  points: {
    path: '/standings/points',
    filename: 'standings-points.csv',
  },
  wins: {
    path: '/standings/wins',
    filename: 'standings-wins.csv',
  },
}

/**
 * Parsea texto CSV compatible con RFC 4180 (comillas dobles escapadas, comas
 * dentro de campos entrecomillados y saltos CRLF/LF).
 */
export function parseCsv(raw: string): string[][] {
  const input = raw.startsWith('\uFEFF') ? raw.slice(1) : raw
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]

    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\r') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      if (input[i + 1] === '\n') {
        i += 1
      }
    } else if (ch === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((cells) => cells.length > 1 || (cells[0] ?? '').trim() !== '')
}

function parseInteger(value: string | undefined, fieldName: string): number {
  const parsed = Number.parseInt((value ?? '').trim(), 10)
  if (Number.isNaN(parsed)) {
    throw new Error(`Valor entero incorrecto en la columna "${fieldName}" del CSV.`)
  }
  return parsed
}

async function fetchStandingsCsvText(kind: StandingsKind): Promise<string> {
  const { path } = STANDINGS_ENDPOINTS[kind]
  const { data } = await http.get<string>(path, {
    responseType: 'text',
    headers: {
      Accept: 'text/csv, text/plain, */*',
    },
  })
  return data
}

export async function getPointsStandings(): Promise<PointsStanding[]> {
  const csv = await fetchStandingsCsvText('points')
  const [, ...dataRows] = parseCsv(csv)

  return dataRows.map((cells) => {
    if (cells.length < 3) {
      throw new Error('Formato inesperado en el CSV de puntos.')
    }
    return {
      position: parseInteger(cells[0], 'position'),
      name: cells[1] ?? '',
      totalPoints: parseInteger(cells[2], 'total_points'),
    }
  })
}

export async function getWinsStandings(): Promise<WinsStanding[]> {
  const csv = await fetchStandingsCsvText('wins')
  const [, ...dataRows] = parseCsv(csv)

  return dataRows.map((cells) => {
    if (cells.length < 4) {
      throw new Error('Formato inesperado en el CSV de victorias.')
    }
    return {
      position: parseInteger(cells[0], 'position'),
      name: cells[1] ?? '',
      gamesWon: parseInteger(cells[2], 'games_won'),
      gamesLost: parseInteger(cells[3], 'games_lost'),
    }
  })
}

export async function downloadStandingsCsv(kind: StandingsKind): Promise<void> {
  const { path, filename } = STANDINGS_ENDPOINTS[kind]
  const { data } = await http.get<Blob>(path, {
    responseType: 'blob',
    headers: {
      Accept: 'text/csv, */*',
    },
  })

  const blob = data instanceof Blob ? data : new Blob([data], { type: 'text/csv;charset=utf-8' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => {
    window.URL.revokeObjectURL(url)
  }, 1000)
}
