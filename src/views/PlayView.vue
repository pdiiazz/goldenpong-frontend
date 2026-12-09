<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getPlayers, type Player } from '@/api'
import CountdownOverlay from '@/components/PlayView/CountdownOverlay.vue'
import CreatePlayerDialog from '@/components/PlayView/CreatePlayerDialog.vue'
import EditPlayerDialog from '@/components/PlayView/EditPlayerDialog.vue'
import PasswordDialog from '@/components/PlayView/PasswordDialog.vue'
import PlayerSlot from '@/components/PlayView/PlayerSlot.vue'
import AppMenuButton from '@/components/ui/AppMenuButton.vue'
import { useMatchSessionStore } from '@/stores/matchSession'

const router = useRouter()
const matchSession = useMatchSessionStore()

const players = ref<Player[]>([])
const loading = ref(false)
const loadError = ref<string | null>(null)

const slot1Selected = ref<Player | null>(null)
const slot1Ready = ref(false)
const slot2Selected = ref<Player | null>(null)
const slot2Ready = ref(false)

const slot1OtherId = computed(() => slot2Selected.value?.id ?? null)
const slot2OtherId = computed(() => slot1Selected.value?.id ?? null)

const pendingAuth = ref<{ slot: 1 | 2; player: Player } | null>(null)
const creatingForSlot = ref<1 | 2 | null>(null)
const editingSlot = ref<{ slot: 1 | 2; player: Player } | null>(null)

const phase = ref<'selecting' | 'countdown' | 'go'>('selecting')
const countdown = ref(5)

let countdownInterval: number | undefined
let goTimeout: number | undefined

async function loadPlayers() {
  loading.value = true
  loadError.value = null
  try {
    players.value = await getPlayers()
  } catch {
    loadError.value = 'No se pudieron cargar los jugadores.'
  } finally {
    loading.value = false
  }
}

function openAuthDialog(slot: 1 | 2, player: Player) {
  pendingAuth.value = { slot, player }
}

function handlePlayerVerified(player: Player) {
  if (!pendingAuth.value) return
  if (pendingAuth.value.slot === 1) {
    slot1Selected.value = player
    slot1Ready.value = false
  } else {
    slot2Selected.value = player
    slot2Ready.value = false
  }
  pendingAuth.value = null
}

function openCreateDialog(slot: 1 | 2) {
  creatingForSlot.value = slot
}

function handlePlayerCreated(player: Player) {
  if (!players.value.some((p) => p.id === player.id)) {
    players.value = [...players.value, player]
  }
  if (creatingForSlot.value === 1) {
    slot1Selected.value = player
    slot1Ready.value = false
  } else if (creatingForSlot.value === 2) {
    slot2Selected.value = player
    slot2Ready.value = false
  }
  creatingForSlot.value = null
}

function openEditDialog(slot: 1 | 2, player: Player) {
  if ((slot === 1 && slot1Ready.value) || (slot === 2 && slot2Ready.value)) {
    return
  }
  editingSlot.value = { slot, player }
}

function handlePlayerUpdated(updated: Player) {
  players.value = players.value.map((p) => (p.id === updated.id ? updated : p))
  if (slot1Selected.value?.id === updated.id) {
    slot1Selected.value = updated
  }
  if (slot2Selected.value?.id === updated.id) {
    slot2Selected.value = updated
  }
  editingSlot.value = null
}

function handlePlayerDeleted(playerId: number) {
  players.value = players.value.filter((p) => p.id !== playerId)
  if (slot1Selected.value?.id === playerId) {
    slot1Selected.value = null
    slot1Ready.value = false
  }
  if (slot2Selected.value?.id === playerId) {
    slot2Selected.value = null
    slot2Ready.value = false
  }
  editingSlot.value = null
}

function clearTimers() {
  if (countdownInterval !== undefined) {
    window.clearInterval(countdownInterval)
    countdownInterval = undefined
  }
  if (goTimeout !== undefined) {
    window.clearTimeout(goTimeout)
    goTimeout = undefined
  }
}

function startCountdown() {
  clearTimers()
  phase.value = 'countdown'
  countdown.value = 5
  countdownInterval = window.setInterval(() => {
    if (countdown.value > 1) {
      countdown.value -= 1
      return
    }

    clearTimers()
    phase.value = 'go'
    goTimeout = window.setTimeout(() => {
      if (slot1Selected.value && slot2Selected.value) {
        matchSession.startNewMatch(
          { id: slot1Selected.value.id, name: slot1Selected.value.name },
          { id: slot2Selected.value.id, name: slot2Selected.value.name },
        )
        router.push('/partida')
      }
    }, 1000)
  }, 1000)
}

function cancelCountdown() {
  clearTimers()
  phase.value = 'selecting'
  countdown.value = 5
  slot1Ready.value = false
  slot2Ready.value = false
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && phase.value === 'countdown') {
    event.preventDefault()
    cancelCountdown()
  }
}

function goHome() {
  router.push('/')
}

watch(
  () => slot1Ready.value && slot2Ready.value,
  (bothReady) => {
    if (bothReady && phase.value === 'selecting') {
      startCountdown()
    }
  },
)

onMounted(() => {
  // Si quedó una partida a medias en localStorage, se descarta al volver a la lobby.
  matchSession.discardUnfinishedSession()
  window.addEventListener('keydown', handleKeydown)
  loadPlayers()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  clearTimers()
})
</script>

<template>
  <main class="play">
    <div class="play__court" aria-hidden="true"></div>
    <div class="play__scanlines" aria-hidden="true"></div>
    <div class="play__vignette" aria-hidden="true"></div>

    <div class="play__back">
      <AppMenuButton label="Volver" size="sm" variant="primary" @click="goHome" />
    </div>

    <div class="play__content">
      <header class="play__header">
        <h1 class="play__title">Elegir Jugadores</h1>
      </header>

      <div v-if="loadError" class="play__error" role="alert">
        <p>{{ loadError }}</p>
        <div class="play__error-action">
          <AppMenuButton label="Reintentar" size="sm" variant="secondary" @click="loadPlayers" />
        </div>
      </div>

      <div class="play__board">
        <PlayerSlot
          v-model:selected="slot1Selected"
          v-model:ready="slot1Ready"
          title="Jugador 1"
          tag="P1"
          accent="p1"
          :players="players"
          :loading="loading"
          :load-error="loadError"
          :other-player-id="slot1OtherId"
          @request-select="(player) => openAuthDialog(1, player)"
          @request-create="openCreateDialog(1)"
          @request-edit="(player) => openEditDialog(1, player)"
        />

        <div class="play__divider" aria-hidden="true">
          <span class="play__divider-line"></span>
          <span class="play__vs">VS</span>
          <span class="play__divider-line"></span>
        </div>

        <PlayerSlot
          v-model:selected="slot2Selected"
          v-model:ready="slot2Ready"
          title="Jugador 2"
          tag="P2"
          accent="p2"
          :players="players"
          :loading="loading"
          :load-error="loadError"
          :other-player-id="slot2OtherId"
          @request-select="(player) => openAuthDialog(2, player)"
          @request-create="openCreateDialog(2)"
          @request-edit="(player) => openEditDialog(2, player)"
        />
      </div>

      <p class="play__hint">Ambos jugadores deben pulsar «Listo» para empezar.</p>
    </div>

    <PasswordDialog
      v-if="pendingAuth"
      :player="pendingAuth.player"
      :slot-title="pendingAuth.slot === 1 ? 'Jugador 1' : 'Jugador 2'"
      :accent="pendingAuth.slot === 1 ? 'p1' : 'p2'"
      @verified="handlePlayerVerified"
      @close="pendingAuth = null"
    />

    <CreatePlayerDialog
      v-if="creatingForSlot !== null"
      :slot-title="creatingForSlot === 1 ? 'Jugador 1' : 'Jugador 2'"
      :accent="creatingForSlot === 1 ? 'p1' : 'p2'"
      @created="handlePlayerCreated"
      @close="creatingForSlot = null"
    />

    <EditPlayerDialog
      v-if="editingSlot"
      :player="editingSlot.player"
      :slot-title="editingSlot.slot === 1 ? 'Jugador 1' : 'Jugador 2'"
      :accent="editingSlot.slot === 1 ? 'p1' : 'p2'"
      @updated="handlePlayerUpdated"
      @deleted="handlePlayerDeleted"
      @close="editingSlot = null"
    />

    <CountdownOverlay
      v-if="phase !== 'selecting'"
      :count="countdown"
      :phase="phase === 'go' ? 'go' : 'countdown'"
      @cancel="cancelCountdown"
    />
  </main>
</template>

<style scoped>
.play {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 84px 24px 40px;
  overflow: hidden;
  isolation: isolate;
  color: var(--color-text);
  background:
    radial-gradient(ellipse 85% 65% at 50% 42%, #133566 0%, #0a1d3a 62%, #061428 100%);
}

/* Mesa de ping pong vista desde arriba difuminada, estática */
.play__court {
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

.play__scanlines {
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

.play__vignette {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse 110% 95% at 50% 48%, rgba(4, 12, 26, 0.18) 32%, rgba(3, 10, 22, 0.78) 100%),
    linear-gradient(to bottom, rgba(4, 14, 30, 0.4), transparent 28%, rgba(4, 14, 30, 0.5));
}

.play__back {
  position: fixed;
  top: 22px;
  left: 24px;
  z-index: 20;
  width: 156px;
}

.play__content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(1080px, 100%);
  margin: 0 auto;
}

.play__header {
  display: flex;
  justify-content: center;
}

.play__title {
  font-family: var(--font-minecraft);
  font-size: clamp(32px, 4.4vw, 48px);
  line-height: 1.15;
  color: var(--gold-title);
  text-align: center;
  text-shadow:
    0 4px 0 var(--color-shadow),
    var(--text-shadow-pixel);
  letter-spacing: 0.05em;
}

.play__error {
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

.play__error > p {
  flex: 1;
}

.play__error-action {
  flex-shrink: 0;
  width: 160px;
}

.play__board {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: stretch;
  background: rgba(12, 34, 68, 0.88);
  border: 4px solid var(--color-border);
  box-shadow:
    inset 3px 3px 0 rgba(124, 184, 240, 0.2),
    inset -3px -3px 0 rgba(0, 0, 0, 0.4),
    0 8px 0 var(--color-shadow),
    0 12px 24px rgba(0, 0, 0, 0.35);
}

.play__divider {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 20px 0;
}

.play__divider-line {
  flex: 1;
  width: 4px;
  background: var(--color-border);
  box-shadow: 1px 0 0 rgba(124, 184, 240, 0.16);
}

.play__vs {
  padding: 6px 10px;
  font-family: var(--font-minecraft);
  font-size: 18px;
  color: var(--gold-title);
  background: #0a1d3a;
  border: 3px solid var(--gold-deep);
  text-shadow: var(--text-shadow-pixel);
}

.play__hint {
  font-family: var(--font-minecraft);
  font-size: 17px;
  color: var(--color-text-muted);
  text-align: center;
  text-shadow: var(--text-shadow-pixel);
}

@media (max-width: 860px) {
  .play {
    justify-content: flex-start;
    padding: 20px 16px 36px;
  }

  .play__back {
    position: static;
    align-self: flex-start;
    margin-bottom: 14px;
  }

  .play__board {
    grid-template-columns: 1fr;
  }

  .play__divider {
    flex-direction: row;
    padding: 0 20px;
  }

  .play__divider-line {
    width: auto;
    height: 4px;
    box-shadow: 0 1px 0 rgba(124, 184, 240, 0.16);
  }
}
</style>
