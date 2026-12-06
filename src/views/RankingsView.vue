<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  downloadStandingsCsv,
  getPointsStandings,
  getWinsStandings,
  type PointsStanding,
  type StandingsKind,
  type WinsStanding,
} from '@/api'
import RankingsPodium from '@/components/RankingsView/RankingsPodium.vue'
import RankingsTable from '@/components/RankingsView/RankingsTable.vue'
import type { RankingEntry } from '@/components/RankingsView/types'
import AppMenuButton from '@/components/ui/AppMenuButton.vue'

const router = useRouter()

const activeTab = ref<StandingsKind>('points')
const pointsStandings = ref<PointsStanding[]>([])
const winsStandings = ref<WinsStanding[]>([])
const loading = ref(false)
const loadError = ref<string | null>(null)
const exporting = ref(false)
const exportError = ref<string | null>(null)

const tabs: ReadonlyArray<{ id: StandingsKind; label: string; subtitle: string }> = [
  {
    id: 'points',
    label: 'Mejores puntuadores',
    subtitle: 'Top 20 · Puntos totales',
  },
  {
    id: 'wins',
    label: 'Partidas ganadas',
    subtitle: 'Top 20 · Victorias totales',
  },
]

const currentTabMeta = computed(() => tabs.find((tab) => tab.id === activeTab.value) ?? tabs[0]!)

const activeEntries = computed<RankingEntry[]>(() => {
  if (activeTab.value === 'points') {
    return pointsStandings.value.map((item) => ({
      position: item.position,
      name: item.name,
      primaryValue: item.totalPoints,
    }))
  }

  return winsStandings.value.map((item) => ({
    position: item.position,
    name: item.name,
    primaryValue: item.gamesWon,
    secondaryValue: item.gamesLost,
  }))
})

const podiumEntries = computed(() => activeEntries.value.slice(0, 3))
const tableEntries = computed(() => activeEntries.value.slice(3))

async function loadRankings() {
  loading.value = true
  loadError.value = null
  try {
    const [points, wins] = await Promise.all([getPointsStandings(), getWinsStandings()])
    pointsStandings.value = points
    winsStandings.value = wins
  } catch {
    loadError.value = 'No se pudieron cargar los rankings desde el servidor.'
  } finally {
    loading.value = false
  }
}

function selectTab(tab: StandingsKind) {
  if (activeTab.value === tab) return
  activeTab.value = tab
  exportError.value = null
}

function handleTabKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    selectTab(activeTab.value === 'points' ? 'wins' : 'points')
  }
}

async function handleExportCsv() {
  if (exporting.value || loading.value || activeEntries.value.length === 0) return
  exporting.value = true
  exportError.value = null
  try {
    await downloadStandingsCsv(activeTab.value)
  } catch {
    exportError.value = 'No se pudo descargar el archivo CSV.'
  } finally {
    exporting.value = false
  }
}

function goHome() {
  router.push('/')
}

onMounted(() => {
  loadRankings()
})
</script>

<template>
  <main class="rankings">
    <div class="rankings__court" aria-hidden="true"></div>
    <div class="rankings__scanlines" aria-hidden="true"></div>
    <div class="rankings__vignette" aria-hidden="true"></div>

    <div class="rankings__back">
      <AppMenuButton label="Volver" size="sm" variant="primary" @click="goHome" />
    </div>

    <div class="rankings__content">
      <header class="rankings__header">
        <h1 class="rankings__title">Rankings</h1>
        <p class="rankings__subtitle">Tabla oficial · Top 20</p>
      </header>

      <div v-if="loadError" class="rankings__error" role="alert">
        <p>{{ loadError }}</p>
        <div class="rankings__error-action">
          <AppMenuButton label="Reintentar" size="sm" variant="secondary" @click="loadRankings" />
        </div>
      </div>

      <section class="rankings__board" aria-label="Tablas de ranking">
        <div
          class="rankings__tabs"
          role="tablist"
          aria-label="Tipo de ranking"
          @keydown="handleTabKeydown"
        >
          <button
            v-for="tab in tabs"
            :id="`tab-${tab.id}`"
            :key="tab.id"
            type="button"
            role="tab"
            class="rankings__tab"
            :class="{ 'rankings__tab--active': activeTab === tab.id }"
            :aria-selected="activeTab === tab.id"
            :aria-controls="`panel-${tab.id}`"
            :tabindex="activeTab === tab.id ? 0 : -1"
            @click="selectTab(tab.id)"
          >
            {{ tab.label }}
          </button>
        </div>

        <div
          :id="`panel-${activeTab}`"
          class="rankings__panel"
          role="tabpanel"
          :aria-labelledby="`tab-${activeTab}`"
        >
          <div class="rankings__panel-header">
            <div class="rankings__panel-meta">
              <h2 class="rankings__panel-title">{{ currentTabMeta.subtitle }}</h2>
              <span v-if="!loading && !loadError" class="rankings__count">
                {{ activeEntries.length }}
                {{ activeEntries.length === 1 ? 'jugador' : 'jugadores' }}
              </span>
            </div>

            <div class="rankings__export">
              <AppMenuButton
                :label="exporting ? 'Exportando...' : 'Exportar CSV'"
                size="sm"
                variant="success"
                :disabled="loading || exporting || activeEntries.length === 0"
                @click="handleExportCsv"
              />
            </div>
          </div>

          <div v-if="exportError" class="rankings__export-error" role="alert">
            {{ exportError }}
          </div>

          <div v-if="loading" class="rankings__state" role="status">Cargando rankings...</div>

          <div v-else-if="!loadError && activeEntries.length === 0" class="rankings__state">
            <p class="rankings__empty-title">No hay jugadores en el ranking por ahora.</p>
            <p class="rankings__empty-hint">Juega una partida para estrenar el podio.</p>
          </div>

          <template v-else-if="activeEntries.length > 0">
            <RankingsPodium :entries="podiumEntries" :mode="activeTab" />
            <RankingsTable
              v-if="tableEntries.length > 0"
              :entries="tableEntries"
              :mode="activeTab"
            />
          </template>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.rankings {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100vh;
  padding: 76px 24px 48px;
  overflow-x: hidden;
  isolation: isolate;
  color: var(--color-text);
  background: radial-gradient(ellipse 85% 65% at 50% 42%, #133566 0%, #0a1d3a 62%, #061428 100%);
}

.rankings__court {
  position: fixed;
  inset: -28px;
  z-index: 0;
  pointer-events: none;
  background-color: #061326;
  background-image: url('../assets/play-table-bg.svg');
  background-position: center;
  background-repeat: no-repeat;
  background-size: cover;
  filter: blur(10px) saturate(0.85) brightness(0.54);
  transform: scale(1.06);
}

.rankings__scanlines {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: repeating-linear-gradient(
    to bottom,
    transparent 0px,
    transparent 3px,
    rgba(6, 22, 45, 0.22) 3px,
    rgba(6, 22, 45, 0.22) 4px
  );
}

.rankings__vignette {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background:
    radial-gradient(
      ellipse 110% 95% at 50% 48%,
      rgba(4, 12, 26, 0.18) 32%,
      rgba(3, 10, 22, 0.78) 100%
    ),
    linear-gradient(to bottom, rgba(4, 14, 30, 0.4), transparent 28%, rgba(4, 14, 30, 0.5));
}

.rankings__back {
  position: fixed;
  top: 22px;
  left: 24px;
  z-index: 20;
  width: 156px;
}

.rankings__content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(980px, 100%);
  margin: 0 auto;
}

.rankings__header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  text-align: center;
}

.rankings__title {
  font-family: var(--font-minecraft);
  font-size: clamp(32px, 4.4vw, 48px);
  line-height: 1.15;
  color: var(--gold-title);
  text-shadow:
    0 4px 0 var(--color-shadow),
    var(--text-shadow-pixel);
  letter-spacing: 0.05em;
}

.rankings__subtitle {
  font-family: var(--font-minecraft);
  font-size: 16px;
  color: var(--color-text-muted);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-shadow: var(--text-shadow-pixel);
}

.rankings__error {
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  font-family: var(--font-minecraft);
  font-size: 18px;
  color: #ffd9d9;
  background: rgba(122, 31, 31, 0.55);
  border: 3px solid #4a0f0f;
}

.rankings__error > p {
  flex: 1;
}

.rankings__error-action {
  flex-shrink: 0;
  width: 160px;
}

.rankings__board {
  display: flex;
  flex-direction: column;
  background: rgba(12, 34, 68, 0.88);
  border: 4px solid var(--color-border);
  box-shadow:
    inset 3px 3px 0 rgba(124, 184, 240, 0.2),
    inset -3px -3px 0 rgba(0, 0, 0, 0.4),
    0 8px 0 var(--color-shadow),
    0 12px 24px rgba(0, 0, 0, 0.35);
}

.rankings__tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: #081a34;
  border-bottom: 4px solid var(--color-border);
}

.rankings__tab {
  position: relative;
  padding: 16px 20px;
  font-family: var(--font-minecraft);
  font-size: 21px;
  letter-spacing: 0.03em;
  color: var(--color-text-muted);
  background: #0a1f3d;
  border-right: 3px solid var(--color-border);
  text-shadow: var(--text-shadow-pixel);
  transition:
    background 0.1s,
    color 0.1s;
}

.rankings__tab:last-child {
  border-right: none;
}

.rankings__tab:hover {
  color: #eaf7ff;
  background: #143666;
}

.rankings__tab--active {
  color: var(--gold-title);
  background: #1a4982;
  box-shadow:
    inset 0 4px 0 var(--gold),
    inset 3px 0 0 rgba(124, 184, 240, 0.22),
    inset -3px 0 0 rgba(0, 0, 0, 0.25);
}

.rankings__tab--active:hover {
  color: var(--gold-highlight);
  background: #1f5696;
}

.rankings__panel {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 22px 24px 26px;
}

.rankings__panel-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 14px;
  border-bottom: 3px solid rgba(124, 184, 240, 0.14);
}

.rankings__panel-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.rankings__panel-title {
  font-family: var(--font-minecraft);
  font-size: 20px;
  color: var(--color-text);
  text-shadow: var(--text-shadow-pixel);
}

.rankings__count {
  padding: 2px 10px;
  font-family: var(--font-minecraft);
  font-size: 14px;
  color: var(--gold-title);
  background: #091d3a;
  border: 2px solid var(--gold-deep);
}

.rankings__export {
  width: 210px;
  flex-shrink: 0;
}

.rankings__export-error {
  padding: 10px 14px;
  font-family: var(--font-minecraft);
  font-size: 16px;
  color: #ffd9d9;
  background: rgba(122, 31, 31, 0.55);
  border: 3px solid #4a0f0f;
}

.rankings__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 42px 20px;
  text-align: center;
  font-family: var(--font-minecraft);
  font-size: 20px;
  color: var(--color-text-muted);
  background: rgba(6, 22, 45, 0.55);
  border: 3px solid var(--color-border);
  text-shadow: var(--text-shadow-pixel);
}

.rankings__empty-title {
  color: var(--color-text);
}

.rankings__empty-hint {
  font-size: 16px;
  color: var(--color-text-muted);
}

@media (max-width: 860px) {
  .rankings {
    padding: 20px 16px 36px;
  }

  .rankings__back {
    position: static;
    align-self: flex-start;
    margin-bottom: 14px;
  }

  .rankings__panel {
    padding: 18px 16px 20px;
  }
}

@media (max-width: 580px) {
  .rankings__tabs {
    grid-template-columns: 1fr;
  }

  .rankings__tab {
    padding: 12px 14px;
    font-size: 18px;
    border-right: none;
    border-bottom: 3px solid var(--color-border);
  }

  .rankings__tab:last-child {
    border-bottom: none;
  }

  .rankings__panel-header {
    flex-direction: column;
    align-items: stretch;
  }

  .rankings__export {
    width: 100%;
  }

  .rankings__error {
    flex-direction: column;
    align-items: stretch;
  }

  .rankings__error-action {
    width: 100%;
  }
}
</style>
