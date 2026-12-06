<script setup lang="ts">
import type { StandingsKind } from '@/api'
import PlayerHead from '@/components/PlayView/PlayerHead.vue'
import type { RankingEntry } from './types'

defineProps<{
  entries: RankingEntry[]
  mode: StandingsKind
}>()
</script>

<template>
  <section class="rankings-table-wrap" aria-label="Resto del ranking">
    <table class="rankings-table">
      <thead>
        <tr>
          <th scope="col" class="rankings-table__col-pos">#</th>
          <th scope="col" class="rankings-table__col-player">Jugador</th>
          <th scope="col" class="rankings-table__col-stat">
            {{ mode === 'points' ? 'Puntos' : 'Victorias' }}
          </th>
          <th v-if="mode === 'wins'" scope="col" class="rankings-table__col-secondary">Derrotas</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(entry, index) in entries"
          :key="`${entry.position}-${entry.name}-${index}`"
          class="rankings-table__row"
        >
          <td class="rankings-table__pos">#{{ entry.position }}</td>
          <td class="rankings-table__player">
            <div class="rankings-table__player-inner">
              <PlayerHead :name="entry.name" :size="32" />
              <span class="rankings-table__name" :title="entry.name">{{ entry.name }}</span>
            </div>
          </td>
          <td class="rankings-table__stat">{{ entry.primaryValue }}</td>
          <td v-if="mode === 'wins'" class="rankings-table__secondary">
            {{ entry.secondaryValue ?? 0 }}
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
.rankings-table-wrap {
  width: 100%;
  overflow-x: auto;
  background: rgba(6, 22, 45, 0.72);
  border: 3px solid var(--color-border);
  box-shadow: inset 2px 2px 0 rgba(0, 0, 0, 0.4);
}

.rankings-table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-minecraft);
}

.rankings-table thead th {
  padding: 11px 14px;
  font-size: 15px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  background: #091d3a;
  border-bottom: 3px solid var(--color-border);
  text-align: left;
  text-shadow: var(--text-shadow-pixel);
}

.rankings-table__col-pos {
  width: 76px;
}

.rankings-table__col-stat,
.rankings-table__col-secondary {
  text-align: right !important;
  white-space: nowrap;
}

.rankings-table__col-stat {
  width: 132px;
}

.rankings-table__col-secondary {
  width: 120px;
}

.rankings-table__row {
  background: rgba(14, 40, 77, 0.45);
  border-bottom: 2px solid #091d3a;
  transition: background 0.1s;
}

.rankings-table__row:nth-child(even) {
  background: rgba(10, 30, 60, 0.58);
}

.rankings-table__row:hover {
  background: rgba(31, 90, 154, 0.36);
}

.rankings-table__row:last-child {
  border-bottom: none;
}

.rankings-table td {
  padding: 10px 14px;
  vertical-align: middle;
}

.rankings-table__pos {
  font-family: var(--font-pixel);
  font-size: 13px;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.rankings-table__player-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.rankings-table__name {
  min-width: 0;
  overflow: hidden;
  font-size: 19px;
  color: var(--color-text);
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: var(--text-shadow-pixel);
}

.rankings-table__stat {
  font-family: var(--font-pixel);
  font-size: 15px;
  color: var(--gold-title);
  text-align: right;
  text-shadow: var(--text-shadow-pixel);
}

.rankings-table__secondary {
  font-family: var(--font-pixel);
  font-size: 13px;
  color: var(--color-text-muted);
  text-align: right;
}

@media (max-width: 560px) {
  .rankings-table thead th,
  .rankings-table td {
    padding: 9px 10px;
  }

  .rankings-table__col-pos {
    width: 56px;
  }

  .rankings-table__col-stat {
    width: 96px;
  }

  .rankings-table__col-secondary {
    width: 88px;
  }

  .rankings-table__name {
    font-size: 16px;
  }

  .rankings-table__stat {
    font-size: 13px;
  }

  .rankings-table__secondary,
  .rankings-table__pos {
    font-size: 11px;
  }
}
</style>
