<script setup lang="ts">
import { ref, useId } from 'vue'
import AppMenuButton from '@/components/ui/AppMenuButton.vue'
import type { MatchPlayerInfo } from '@/stores/matchSession'

defineProps<{
  player1: MatchPlayerInfo
  player2: MatchPlayerInfo
  points1: number
  points2: number
  restoredHint?: boolean
}>()

const emit = defineEmits<{
  (e: 'resume'): void
  (e: 'restart'): void
  (e: 'abandon'): void
}>()

const titleId = useId()
const confirmingAbandon = ref(false)
</script>

<template>
  <Teleport to="body">
    <div class="pause-backdrop" role="presentation">
      <div
        class="pause-dialog"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
        <header class="pause-dialog__header">
          <span class="pause-dialog__eyebrow">Golden Pong</span>
          <h2 :id="titleId" class="pause-dialog__title">Partida en Pausa</h2>
        </header>

        <div class="pause-dialog__body">
          <p v-if="restoredHint" class="pause-dialog__notice">
            Partida recuperada donde la dejaste.
          </p>

          <div class="pause-dialog__summary">
            <div class="pause-dialog__side pause-dialog__side--p1">
              <span class="pause-dialog__name">{{ player1.name }}</span>
              <span class="pause-dialog__score">{{ points1 }}</span>
            </div>
            <span class="pause-dialog__dash">-</span>
            <div class="pause-dialog__side pause-dialog__side--p2">
              <span class="pause-dialog__score">{{ points2 }}</span>
              <span class="pause-dialog__name">{{ player2.name }}</span>
            </div>
          </div>

          <div v-if="!confirmingAbandon" class="pause-dialog__actions">
            <AppMenuButton
              label="Reanudar"
              size="md"
              variant="success"
              @click="emit('resume')"
            />
            <div class="pause-dialog__actions-row">
              <AppMenuButton
                label="Reiniciar"
                size="md"
                variant="primary"
                @click="emit('restart')"
              />
              <AppMenuButton
                label="Abandonar"
                size="md"
                variant="danger"
                @click="confirmingAbandon = true"
              />
            </div>
          </div>

          <div v-else class="pause-dialog__confirm" role="alert">
            <p class="pause-dialog__confirm-text">
              ¿Abandonar esta partida? El resultado no se guarda.
            </p>
            <div class="pause-dialog__confirm-actions">
              <AppMenuButton
                label="Cancelar"
                size="md"
                variant="neutral"
                @click="confirmingAbandon = false"
              />
              <AppMenuButton
                label="Confirmar"
                size="md"
                variant="danger"
                @click="emit('abandon')"
              />
            </div>
          </div>

          <p class="pause-dialog__hint">Pulsa Espacio o Esc para reanudar.</p>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.pause-backdrop {
  position: fixed;
  inset: 0;
  z-index: 900;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(6, 22, 45, 0.78);
  backdrop-filter: blur(3px);
}

.pause-dialog {
  display: flex;
  flex-direction: column;
  width: min(490px, 100%);
  color: var(--color-text);
  background: #0e284d;
  border: 4px solid var(--color-border);
  border-top: 4px solid var(--gold);
  box-shadow:
    inset 3px 3px 0 rgba(124, 184, 240, 0.22),
    inset -3px -3px 0 rgba(0, 0, 0, 0.42),
    0 10px 0 var(--color-shadow),
    0 20px 44px rgba(0, 0, 0, 0.55);
  animation: pause-pop 0.12s ease-out;
}

@keyframes pause-pop {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.pause-dialog__header {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 18px 24px 16px;
  background: #091d3a;
  border-bottom: 3px solid var(--color-border);
  text-align: center;
}

.pause-dialog__eyebrow {
  font-family: var(--font-minecraft);
  font-size: 13px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.pause-dialog__title {
  font-family: var(--font-minecraft);
  font-size: 30px;
  line-height: 1.15;
  color: var(--gold-title);
  text-shadow: var(--text-shadow-pixel);
}

.pause-dialog__body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 22px 24px 20px;
}

.pause-dialog__notice {
  padding: 8px 12px;
  font-family: var(--font-minecraft);
  font-size: 15px;
  text-align: center;
  color: var(--gold-title);
  background: rgba(184, 135, 26, 0.2);
  border: 2px solid var(--gold-deep);
}

.pause-dialog__summary {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: rgba(6, 22, 45, 0.65);
  border: 3px solid var(--color-border);
}

.pause-dialog__side {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.pause-dialog__side--p1 {
  justify-content: space-between;
}

.pause-dialog__side--p2 {
  justify-content: space-between;
}

.pause-dialog__name {
  overflow: hidden;
  font-family: var(--font-minecraft);
  font-size: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pause-dialog__score {
  font-family: var(--font-pixel);
  font-size: 22px;
}

.pause-dialog__side--p1 .pause-dialog__score {
  color: #7ccbff;
}

.pause-dialog__side--p2 .pause-dialog__score {
  color: #ff8f8f;
}

.pause-dialog__dash {
  font-family: var(--font-pixel);
  font-size: 18px;
  color: var(--color-text-muted);
}

.pause-dialog__actions {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.pause-dialog__actions-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.pause-dialog__actions-row :deep(.menu-btn--md),
.pause-dialog__confirm-actions :deep(.menu-btn--md) {
  min-height: 50px;
  font-size: 21px;
}

.pause-dialog__confirm {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px;
  background: rgba(122, 31, 31, 0.42);
  border: 3px solid #4a0f0f;
}

.pause-dialog__confirm-text {
  font-family: var(--font-minecraft);
  font-size: 17px;
  color: #ffe2e2;
  text-align: center;
}

.pause-dialog__confirm-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (max-width: 480px) {
  .pause-dialog__actions-row,
  .pause-dialog__confirm-actions {
    grid-template-columns: 1fr;
  }
}

.pause-dialog__hint {
  font-family: var(--font-minecraft);
  font-size: 14px;
  color: var(--color-text-muted);
  text-align: center;
}

@media (prefers-reduced-motion: reduce) {
  .pause-dialog {
    animation: none;
  }
}
</style>
