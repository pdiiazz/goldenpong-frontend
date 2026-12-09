<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import AppMenuButton from '@/components/ui/AppMenuButton.vue'
import type { MatchPlayerInfo } from '@/stores/matchSession'

const props = defineProps<{
  player1: MatchPlayerInfo
  player2: MatchPlayerInfo
  points1: number
  points2: number
  winner: 1 | 2
  saveStatus: 'saving' | 'saved' | 'error'
  saveError: string | null
}>()

const emit = defineEmits<{
  (e: 'retry-save'): void
  (e: 'discard-and-lobby'): void
  (e: 'rematch'): void
  (e: 'go-lobby'): void
  (e: 'go-home'): void
}>()

const SAVED_TOAST_DURATION_MS = 4000

const titleId = useId()
const confettiCanvasRef = ref<HTMLCanvasElement | null>(null)
const showSavedToast = ref(false)
let savedToastTimer: number | undefined

function clearSavedToastTimer(): void {
  if (savedToastTimer !== undefined) {
    window.clearTimeout(savedToastTimer)
    savedToastTimer = undefined
  }
}

watch(
  () => props.saveStatus,
  (status) => {
    clearSavedToastTimer()
    if (status === 'saved') {
      showSavedToast.value = true
      savedToastTimer = window.setTimeout(() => {
        showSavedToast.value = false
        savedToastTimer = undefined
      }, SAVED_TOAST_DURATION_MS)
    } else {
      showSavedToast.value = false
    }
  },
  { immediate: true },
)

const winnerPlayer = computed(() => (props.winner === 1 ? props.player1 : props.player2))
const winnerAccent = computed(() => (props.winner === 1 ? 'p1' : 'p2'))

const orderedPlayers = computed(() => {
  const p1 = {
    slot: 1 as const,
    tag: 'P1',
    accent: 'p1' as const,
    name: props.player1.name,
    points: props.points1,
    isWinner: props.winner === 1,
  }
  const p2 = {
    slot: 2 as const,
    tag: 'P2',
    accent: 'p2' as const,
    name: props.player2.name,
    points: props.points2,
    isWinner: props.winner === 2,
  }
  return props.winner === 1 ? [p1, p2] : [p2, p1]
})

interface ConfettiPiece {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  flip: number
  flipSpeed: number
}

let rafId = 0
let lastTs = 0
let pieces: ConfettiPiece[] = []

function initConfetti(width: number, height: number): void {
  const palette = ['#f6da7a', '#fff4a8', '#4fa8e8', '#e84c4c', '#5ce08b', '#eaf6ff', '#f2a65a'] as const
  pieces = []

  for (let i = 0; i < 110; i++) {
    const color = palette[i % palette.length] ?? '#f6da7a'
    const burstFromTop = i < 70
    pieces.push({
      x: burstFromTop ? Math.random() * width : width * 0.5 + (Math.random() - 0.5) * 160,
      y: burstFromTop ? -Math.random() * height * 0.7 : height * 0.38,
      vx: burstFromTop ? (Math.random() - 0.5) * 110 : (Math.random() - 0.5) * 340,
      vy: burstFromTop ? 90 + Math.random() * 180 : -220 - Math.random() * 240,
      size: Math.random() < 0.5 ? 8 : 12,
      color,
      flip: Math.random() * Math.PI * 2,
      flipSpeed: 4 + Math.random() * 6,
    })
  }
}

function resizeConfetti(): void {
  const canvas = confettiCanvasRef.value
  if (!canvas) return
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
}

function tickConfetti(ts: number): void {
  const canvas = confettiCanvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  if (!lastTs) lastTs = ts
  const dt = Math.min(0.033, Math.max(0, (ts - lastTs) / 1000))
  lastTs = ts

  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)
  ctx.imageSmoothingEnabled = false

  for (const p of pieces) {
    p.vy = Math.min(340, p.vy + 260 * dt)
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.flip += p.flipSpeed * dt

    if (p.y > h + 24) {
      p.y = -16
      p.x = Math.random() * w
      p.vy = 90 + Math.random() * 150
      p.vx = (Math.random() - 0.5) * 90
    }
    if (p.x < -20) p.x = w + 16
    if (p.x > w + 20) p.x = -16

    const scaleY = Math.max(0.28, Math.abs(Math.cos(p.flip)))
    const drawH = Math.max(4, Math.round((p.size * scaleY) / 2) * 2)
    const drawX = Math.round(p.x / 2) * 2
    const drawY = Math.round(p.y / 2) * 2

    ctx.fillStyle = 'rgba(6, 22, 45, 0.35)'
    ctx.fillRect(drawX + 2, drawY + 2, p.size, drawH)
    ctx.fillStyle = p.color
    ctx.fillRect(drawX, drawY, p.size, drawH)
  }

  rafId = window.requestAnimationFrame(tickConfetti)
}

onMounted(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) return

  resizeConfetti()
  const canvas = confettiCanvasRef.value
  if (canvas) {
    initConfetti(canvas.width, canvas.height)
    window.addEventListener('resize', resizeConfetti)
    lastTs = 0
    rafId = window.requestAnimationFrame(tickConfetti)
  }
})

onBeforeUnmount(() => {
  clearSavedToastTimer()
  if (rafId) window.cancelAnimationFrame(rafId)
  window.removeEventListener('resize', resizeConfetti)
})
</script>

<template>
  <Teleport to="body">
    <div class="victory-backdrop" role="presentation">
      <canvas ref="confettiCanvasRef" class="victory-confetti" aria-hidden="true"></canvas>

      <div
        class="victory-dialog"
        :class="`victory-dialog--${winnerAccent}`"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
        <header class="victory-dialog__header">
          <svg viewBox="0 0 16 12" class="victory-dialog__crown" aria-hidden="true">
            <rect x="1" y="2" width="2" height="6" fill="#f6da7a" />
            <rect x="7" y="1" width="2" height="7" fill="#fff4a8" />
            <rect x="13" y="2" width="2" height="6" fill="#f6da7a" />
            <rect x="3" y="5" width="4" height="3" fill="#e6c35c" />
            <rect x="9" y="5" width="4" height="3" fill="#e6c35c" />
            <rect x="1" y="8" width="14" height="3" fill="#b8871a" />
            <rect x="3" y="8" width="2" height="2" fill="#4fa8e8" />
            <rect x="7" y="8" width="2" height="2" fill="#e84c4c" />
            <rect x="11" y="8" width="2" height="2" fill="#5ce08b" />
          </svg>
          <span class="victory-dialog__eyebrow">Match Over</span>
          <h2 :id="titleId" class="victory-dialog__title">{{ winnerPlayer.name }} wins!</h2>
        </header>

        <div class="victory-dialog__body">
          <div class="victory-dialog__scoreboard">
            <div
              v-for="row in orderedPlayers"
              :key="row.slot"
              class="victory-dialog__score-side"
              :class="{ 'victory-dialog__score-side--win': row.isWinner }"
            >
              <span class="victory-dialog__tag" :class="`victory-dialog__tag--${row.accent}`">
                {{ row.tag }}
              </span>
              <span class="victory-dialog__player-name">{{ row.name }}</span>
              <span class="victory-dialog__points" :class="`victory-dialog__points--${row.accent}`">
                {{ row.points }}
              </span>
            </div>
          </div>

          <!-- Transactional save status -->
          <div
            v-if="saveStatus === 'saving'"
            class="victory-dialog__status victory-dialog__status--saving"
            role="status"
          >
            Saving match to server...
          </div>

          <div
            v-else-if="saveStatus === 'error'"
            class="victory-dialog__status victory-dialog__status--error"
            role="alert"
          >
            <p class="victory-dialog__error-msg">
              {{ saveError ?? 'Could not save the match to the server.' }}
            </p>
            <p class="victory-dialog__error-sub">
              The result remains safely stored locally until saving is confirmed.
            </p>
            <div class="victory-dialog__error-actions">
              <AppMenuButton
                label="Retry Save"
                size="sm"
                variant="primary"
                @click="emit('retry-save')"
              />
              <AppMenuButton
                label="Discard & Exit"
                size="sm"
                variant="danger"
                @click="emit('discard-and-lobby')"
              />
            </div>
          </div>

          <!-- Post-save actions -->
          <div v-if="saveStatus !== 'error'" class="victory-dialog__actions">
            <AppMenuButton
              label="Rematch"
              size="md"
              variant="success"
              :disabled="saveStatus !== 'saved'"
              @click="emit('rematch')"
            />
            <div class="victory-dialog__actions-row">
              <AppMenuButton
                label="Lobby"
                size="md"
                variant="primary"
                :disabled="saveStatus !== 'saved'"
                @click="emit('go-lobby')"
              />
              <AppMenuButton
                label="Home"
                size="md"
                variant="neutral"
                :disabled="saveStatus !== 'saved'"
                @click="emit('go-home')"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <Transition name="mc-toast" appear>
      <div
        v-if="showSavedToast"
        class="mc-achievement"
        role="status"
        aria-live="polite"
      >
        <div class="mc-achievement__icon" aria-hidden="true">
          <svg viewBox="0 0 16 12" class="mc-achievement__crown">
            <rect x="1" y="2" width="2" height="6" fill="#f6da7a" />
            <rect x="7" y="1" width="2" height="7" fill="#fff4a8" />
            <rect x="13" y="2" width="2" height="6" fill="#f6da7a" />
            <rect x="3" y="5" width="4" height="3" fill="#e6c35c" />
            <rect x="9" y="5" width="4" height="3" fill="#e6c35c" />
            <rect x="1" y="8" width="14" height="3" fill="#b8871a" />
            <rect x="3" y="8" width="2" height="2" fill="#4fa8e8" />
            <rect x="7" y="8" width="2" height="2" fill="#e84c4c" />
            <rect x="11" y="8" width="2" height="2" fill="#5ce08b" />
          </svg>
        </div>
        <div class="mc-achievement__text">
          <span class="mc-achievement__title">Match Saved!</span>
          <span class="mc-achievement__subtitle">Match saved successfully</span>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.victory-backdrop {
  position: fixed;
  inset: 0;
  z-index: 950;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(6, 22, 45, 0.8);
  backdrop-filter: blur(3px);
}

.victory-confetti {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  image-rendering: pixelated;
}

.victory-dialog {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  width: min(540px, 100%);
  color: var(--color-text);
  background: #0e284d;
  border: 4px solid var(--color-border);
  border-top: 5px solid var(--gold);
  box-shadow:
    inset 3px 3px 0 rgba(124, 184, 240, 0.24),
    inset -3px -3px 0 rgba(0, 0, 0, 0.42),
    0 10px 0 var(--color-shadow),
    0 22px 48px rgba(0, 0, 0, 0.62);
  animation: victory-pop 0.18s ease-out;
}

.victory-dialog--p1 {
  border-top-color: #4fa8e8;
}

.victory-dialog--p2 {
  border-top-color: #e84c4c;
}

@keyframes victory-pop {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.victory-dialog__header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 20px 24px 18px;
  background: #091d3a;
  border-bottom: 3px solid var(--color-border);
  text-align: center;
}

.victory-dialog__crown {
  width: 48px;
  height: 36px;
  filter: drop-shadow(0 3px 0 #06162d);
}

.victory-dialog__eyebrow {
  font-family: var(--font-minecraft);
  font-size: 14px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.victory-dialog__title {
  font-family: var(--font-minecraft);
  font-size: clamp(26px, 3.6vw, 36px);
  line-height: 1.15;
  color: var(--gold-title);
  text-shadow:
    0 3px 0 var(--color-shadow),
    var(--text-shadow-pixel);
}

.victory-dialog__body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 22px 24px 24px;
}

.victory-dialog__scoreboard {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  background: rgba(6, 22, 45, 0.7);
  border: 3px solid var(--color-border);
  box-shadow: inset 2px 2px 0 rgba(0, 0, 0, 0.4);
}

.victory-dialog__score-side {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: rgba(14, 40, 77, 0.55);
  border: 2px solid #091d3a;
}

.victory-dialog__score-side--win {
  border-color: var(--gold-deep);
  background: rgba(184, 135, 26, 0.18);
}

.victory-dialog__tag {
  flex-shrink: 0;
  padding: 1px 6px;
  font-family: var(--font-minecraft);
  font-size: 13px;
  color: #06162d;
  border: 2px solid #06162d;
}

.victory-dialog__tag--p1 {
  background: #6bc2ff;
}

.victory-dialog__tag--p2 {
  background: #ff7c7c;
}

.victory-dialog__player-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-family: var(--font-minecraft);
  font-size: 19px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.victory-dialog__points {
  font-family: var(--font-pixel);
  font-size: 20px;
}

.victory-dialog__points--p1 {
  color: #7ccbff;
}

.victory-dialog__points--p2 {
  color: #ff8f8f;
}

.victory-dialog__status {
  padding: 12px 14px;
  font-family: var(--font-minecraft);
  font-size: 16px;
  text-align: center;
  border: 3px solid var(--color-border);
}

.victory-dialog__status--saving {
  color: var(--gold-title);
  background: rgba(184, 135, 26, 0.2);
  border-color: var(--gold-deep);
}

.victory-dialog__status--error {
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: #ffe2e2;
  background: rgba(145, 35, 35, 0.5);
  border-color: #5c1212;
}

.victory-dialog__error-msg {
  font-size: 17px;
}

.victory-dialog__error-sub {
  font-size: 14px;
  color: #ffd0d0;
}

.victory-dialog__error-actions {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

.victory-dialog__error-actions > * {
  flex: 1;
}

.victory-dialog__actions {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 2px;
}

.victory-dialog__actions-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.victory-dialog__actions-row :deep(.menu-btn--md) {
  min-height: 50px;
  font-size: 21px;
}

.mc-achievement {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 1100;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 268px;
  max-width: calc(100vw - 24px);
  padding: 10px 14px;
  pointer-events: none;
  user-select: none;
  background: #212121;
  border: 3px solid #555555;
  border-radius: 3px;
  outline: 2px solid #0b0b0b;
  box-shadow:
    inset 2px 2px 0 #3a3a3a,
    inset -2px -2px 0 #141414,
    0 4px 0 rgba(0, 0, 0, 0.55),
    0 10px 24px rgba(0, 0, 0, 0.45);
}

.mc-achievement__icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
}

.mc-achievement__crown {
  width: 32px;
  height: 24px;
  filter: drop-shadow(2px 2px 0 #0b0b0b);
}

.mc-achievement__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.mc-achievement__title {
  font-family: var(--font-minecraft);
  font-size: 16px;
  line-height: 1.2;
  color: #ffff55;
  text-shadow: 2px 2px 0 #3f3f15;
}

.mc-achievement__subtitle {
  font-family: var(--font-minecraft);
  font-size: 14px;
  line-height: 1.25;
  color: #ffffff;
  text-shadow: 2px 2px 0 #3f3f3f;
}

.mc-toast-enter-active,
.mc-toast-leave-active {
  transition:
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.3s ease;
}

.mc-toast-enter-from,
.mc-toast-leave-to {
  transform: translateX(calc(100% + 24px));
  opacity: 0;
}

@media (max-width: 600px) {
  .mc-achievement {
    top: 12px;
    right: 12px;
    min-width: 0;
    max-width: calc(100vw - 24px);
  }
}

@media (max-width: 480px) {
  .victory-dialog__actions-row {
    grid-template-columns: 1fr;
  }

  .victory-dialog__error-actions {
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .victory-dialog {
    animation: none;
  }

  .mc-toast-enter-active,
  .mc-toast-leave-active {
    transition: opacity 0.01ms;
  }

  .mc-toast-enter-from,
  .mc-toast-leave-to {
    transform: none;
  }
}
</style>
