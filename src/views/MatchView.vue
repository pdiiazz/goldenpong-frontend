<script setup lang="ts">
import axios from 'axios'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { createMatch } from '@/api'
import MatchCourt from '@/components/MatchView/MatchCourt.vue'
import MatchPauseModal from '@/components/MatchView/MatchPauseModal.vue'
import MatchScoreboard from '@/components/MatchView/MatchScoreboard.vue'
import MatchVictoryModal from '@/components/MatchView/MatchVictoryModal.vue'
import {
  type MatchPlayerInfo,
  useMatchSessionStore,
} from '@/stores/matchSession'
import {
  loadMutedPreference,
  playPointScored,
  playVictoryFanfare,
  saveMutedPreference,
} from '@/utils/matchAudio'

interface FinishedSummary {
  player1: MatchPlayerInfo
  player2: MatchPlayerInfo
  points1: number
  points2: number
  winner: 1 | 2
}

const router = useRouter()
const matchSession = useMatchSessionStore()

const courtRef = ref<InstanceType<typeof MatchCourt> | null>(null)
const paused = ref(false)
const restoredHint = ref(false)
const showRulesIntro = ref(false)
const muted = ref(loadMutedPreference())

const callout = ref<{ text: string; tone: 'p1' | 'p2' | 'gold' } | null>(null)
let calloutTimer: number | undefined

const finishedSummary = ref<FinishedSummary | null>(null)
const saveStatus = ref<'saving' | 'saved' | 'error'>('saving')
const saveError = ref<string | null>(null)

const activePlayer1 = computed<MatchPlayerInfo | null>(
  () => finishedSummary.value?.player1 ?? matchSession.session?.player1 ?? null,
)
const activePlayer2 = computed<MatchPlayerInfo | null>(
  () => finishedSummary.value?.player2 ?? matchSession.session?.player2 ?? null,
)
const activePoints1 = computed(
  () => finishedSummary.value?.points1 ?? matchSession.session?.points1 ?? 0,
)
const activePoints2 = computed(
  () => finishedSummary.value?.points2 ?? matchSession.session?.points2 ?? 0,
)
const isFinished = computed(() => finishedSummary.value !== null)

function showCallout(text: string, tone: 'p1' | 'p2' | 'gold', duration = 1400): void {
  callout.value = { text, tone }
  if (calloutTimer !== undefined) {
    window.clearTimeout(calloutTimer)
  }
  calloutTimer = window.setTimeout(() => {
    callout.value = null
    calloutTimer = undefined
  }, duration)
}

function clearCallout(): void {
  if (calloutTimer !== undefined) {
    window.clearTimeout(calloutTimer)
    calloutTimer = undefined
  }
  callout.value = null
}

function toggleMute(): void {
  muted.value = !muted.value
  saveMutedPreference(muted.value)
}

function togglePause(): void {
  if (isFinished.value) return
  paused.value = !paused.value
  if (!paused.value) {
    restoredHint.value = false
  }
}

function resumeMatch(): void {
  paused.value = false
  restoredHint.value = false
}

function restartMatch(): void {
  if (isFinished.value) return
  matchSession.resetCurrentMatch()
  clearCallout()
  paused.value = false
  restoredHint.value = false
  showRulesIntro.value = true
  courtRef.value?.resetCourt()
}

function abandonMatch(): void {
  matchSession.clearSession()
  router.push('/jugar')
}

async function persistFinishedMatch(): Promise<void> {
  if (saveStatus.value === 'saved') return
  const payload = matchSession.buildCreateMatchPayload()
  if (!payload) return

  saveStatus.value = 'saving'
  saveError.value = null

  try {
    await createMatch(payload)
    saveStatus.value = 'saved'
    // Solo se limpia localStorage cuando el backend confirma el guardado.
    matchSession.clearSession()
  } catch (error) {
    saveStatus.value = 'error'
    if (axios.isAxiosError(error)) {
      if (typeof error.response?.data === 'string' && error.response.data.trim().length > 0) {
        saveError.value = error.response.data
      } else if (!error.response) {
        saveError.value = 'No se pudo conectar con el servidor.'
      } else {
        saveError.value = `Error del servidor (${error.response.status}) al guardar la partida.`
      }
    } else {
      saveError.value = 'No se pudo guardar la partida.'
    }
  }
}

function enterFinishedState(summary: FinishedSummary, withFanfare: boolean): void {
  finishedSummary.value = summary
  paused.value = false
  restoredHint.value = false
  clearCallout()
  if (withFanfare) {
    playVictoryFanfare(muted.value)
  }
  void persistFinishedMatch()
}

function handlePointScored(scorer: 1 | 2): void {
  if (isFinished.value || !matchSession.session) return

  const p1 = matchSession.session.player1
  const p2 = matchSession.session.player2
  const result = matchSession.recordPoint(scorer)
  if (!result) return

  if (result.winner !== null) {
    enterFinishedState(
      {
        player1: p1,
        player2: p2,
        points1: result.points1,
        points2: result.points2,
        winner: result.winner,
      },
      true,
    )
    return
  }

  playPointScored(muted.value)

  if (matchSession.isDeuce) {
    showCallout('¡DEUCE!', 'gold', 1500)
  } else if (matchSession.matchPointPlayer !== null) {
    showCallout('¡BOLA DE PARTIDO!', 'gold', 1500)
  } else {
    const scorerName = scorer === 1 ? p1.name : p2.name
    showCallout(`¡Punto para ${scorerName}!`, scorer === 1 ? 'p1' : 'p2', 1200)
  }
}

function handleRematch(): void {
  if (!finishedSummary.value || saveStatus.value !== 'saved') return
  const { player1, player2 } = finishedSummary.value
  // La partida anterior ya fue guardada y limpiada; iniciamos nueva partida limpia en localStorage.
  matchSession.startNewMatch(player1, player2)
  finishedSummary.value = null
  saveStatus.value = 'saving'
  saveError.value = null
  paused.value = false
  restoredHint.value = false
  clearCallout()
  courtRef.value?.resetCourt()
}

function handleDiscardAndLobby(): void {
  matchSession.clearSession()
  router.push('/jugar')
}

function handleGoLobby(): void {
  router.push('/jugar')
}

function handleGoHome(): void {
  router.push('/')
}

function handleKeyDown(event: KeyboardEvent): void {
  if (isFinished.value) return
  if (event.key === ' ' || event.key === 'Escape') {
    event.preventDefault()
    togglePause()
  }
}

function handleVisibilityChange(): void {
  if (document.hidden && !isFinished.value && !paused.value) {
    paused.value = true
  }
}

function handleWindowBlur(): void {
  if (!isFinished.value && !paused.value) {
    paused.value = true
  }
}

onMounted(() => {
  const { session, restoredFromReload } = matchSession.hydrateFromStorage()
  if (!session) {
    void router.replace('/jugar')
    return
  }

  if (session.status === 'finished' && matchSession.winner !== null) {
    // Partida terminada previamente cuyo guardado aún no se había confirmado.
    enterFinishedState(
      {
        player1: session.player1,
        player2: session.player2,
        points1: session.points1,
        points2: session.points2,
        winner: matchSession.winner,
      },
      false,
    )
  } else if (restoredFromReload) {
    paused.value = true
    restoredHint.value = true
    showRulesIntro.value = session.points1 === 0 && session.points2 === 0
  } else {
    showRulesIntro.value = session.points1 === 0 && session.points2 === 0
  }

  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('blur', handleWindowBlur)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  clearCallout()
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('blur', handleWindowBlur)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<template>
  <main v-if="activePlayer1 && activePlayer2" class="match">
    <div class="match__scanlines" aria-hidden="true"></div>

    <MatchScoreboard
      :player1="activePlayer1"
      :player2="activePlayer2"
      :points1="activePoints1"
      :points2="activePoints2"
      :current-server="matchSession.currentServer"
      :is-deuce="matchSession.isDeuce"
      :match-point-player="matchSession.matchPointPlayer"
      :paused="paused"
      :finished="isFinished"
      :muted="muted"
      @toggle-pause="togglePause"
      @toggle-mute="toggleMute"
    />

    <MatchCourt
      ref="courtRef"
      :current-server="matchSession.currentServer"
      :paused="paused"
      :finished="isFinished"
      :muted="muted"
      :show-rules-intro="showRulesIntro"
      :callout="callout"
      @point="handlePointScored"
      @serve-launched="showRulesIntro = false"
    />

    <MatchPauseModal
      v-if="paused && !isFinished"
      :player1="activePlayer1"
      :player2="activePlayer2"
      :points1="activePoints1"
      :points2="activePoints2"
      :restored-hint="restoredHint"
      @resume="resumeMatch"
      @restart="restartMatch"
      @abandon="abandonMatch"
    />

    <MatchVictoryModal
      v-if="finishedSummary"
      :player1="finishedSummary.player1"
      :player2="finishedSummary.player2"
      :points1="finishedSummary.points1"
      :points2="finishedSummary.points2"
      :winner="finishedSummary.winner"
      :save-status="saveStatus"
      :save-error="saveError"
      @retry-save="persistFinishedMatch"
      @discard-and-lobby="handleDiscardAndLobby"
      @rematch="handleRematch"
      @go-lobby="handleGoLobby"
      @go-home="handleGoHome"
    />
  </main>
</template>

<style scoped>
.match {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
  isolation: isolate;
  color: var(--color-text);
  background:
    radial-gradient(ellipse 90% 70% at 50% 50%, #143666 0%, #0a1d3a 65%, #061428 100%);
}

.match__scanlines {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: repeating-linear-gradient(
    to bottom,
    transparent 0px,
    transparent 3px,
    rgba(6, 22, 45, 0.16) 3px,
    rgba(6, 22, 45, 0.16) 4px
  );
}

.match > :not(.match__scanlines) {
  position: relative;
  z-index: 1;
}
</style>
