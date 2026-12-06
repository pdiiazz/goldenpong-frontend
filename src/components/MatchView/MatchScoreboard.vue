<script setup lang="ts">
import PlayerHead from '@/components/PlayView/PlayerHead.vue'
import type { MatchPlayerInfo, ServerSide } from '@/stores/matchSession'

defineProps<{
  player1: MatchPlayerInfo
  player2: MatchPlayerInfo
  points1: number
  points2: number
  currentServer: ServerSide
  isDeuce: boolean
  matchPointPlayer: 1 | 2 | null
  paused: boolean
  finished: boolean
  muted: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-pause'): void
  (e: 'toggle-mute'): void
}>()
</script>

<template>
  <header class="hud" aria-label="Marcador de partida">
    <!-- Jugador 1 (Izquierda / Azul) -->
    <div
      class="hud__player hud__player--p1"
      :class="{ 'hud__player--serving': currentServer === 1 && !finished }"
    >
      <PlayerHead :name="player1.name" :size="44" />

      <div class="hud__identity">
        <div class="hud__name-row">
          <span class="hud__tag hud__tag--p1">P1</span>
          <span class="hud__name" :title="player1.name">{{ player1.name }}</span>
        </div>
        <div class="hud__meta">
          <span class="hud__keys" title="Controles Jugador 1">W / S</span>
        </div>
      </div>

      <div class="hud__score hud__score--p1" aria-label="Puntos Jugador 1">
        {{ points1 }}
      </div>
    </div>

    <!-- Centro: VS / estado especial + controles compactos -->
    <div class="hud__center">
      <span
        v-if="finished || isDeuce || matchPointPlayer !== null"
        class="hud__badge hud__badge--alert"
      >
        <template v-if="finished">FINAL</template>
        <template v-else-if="isDeuce">DEUCE</template>
        <template v-else>BOLA DE PARTIDO</template>
      </span>
      <span v-else class="hud__badge">VS</span>

      <div class="hud__controls">
        <button
          type="button"
          class="hud__ctrl-btn"
          :class="{ 'hud__ctrl-btn--muted': muted }"
          :aria-label="muted ? 'Activar sonido' : 'Silenciar sonido'"
          :title="muted ? 'Activar sonido' : 'Silenciar sonido'"
          @click="emit('toggle-mute')"
        >
          <svg viewBox="0 0 16 16" class="hud__icon-svg" aria-hidden="true">
            <rect x="2" y="6" width="3" height="4" fill="currentColor" />
            <rect x="5" y="4" width="2" height="8" fill="currentColor" />
            <rect x="7" y="2" width="2" height="12" fill="currentColor" />
            <template v-if="!muted">
              <rect x="11" y="5" width="2" height="6" fill="#f6da7a" />
              <rect x="13" y="3" width="2" height="10" fill="#f6da7a" />
            </template>
            <template v-else>
              <rect x="11" y="5" width="2" height="2" fill="#e84c4c" />
              <rect x="13" y="7" width="2" height="2" fill="#e84c4c" />
              <rect x="11" y="9" width="2" height="2" fill="#e84c4c" />
              <rect x="13" y="5" width="2" height="2" fill="#e84c4c" />
              <rect x="11" y="7" width="2" height="2" fill="#e84c4c" />
              <rect x="13" y="9" width="2" height="2" fill="#e84c4c" />
            </template>
          </svg>
        </button>

        <button
          type="button"
          class="hud__ctrl-btn"
          :class="{ 'hud__ctrl-btn--active': paused }"
          :disabled="finished"
          :aria-label="paused ? 'Reanudar partida' : 'Pausar partida'"
          title="Pausa (Espacio / Esc)"
          @click="emit('toggle-pause')"
        >
          <svg viewBox="0 0 16 16" class="hud__icon-svg" aria-hidden="true">
            <template v-if="paused">
              <rect x="4" y="3" width="2" height="10" fill="currentColor" />
              <rect x="6" y="4" width="2" height="8" fill="currentColor" />
              <rect x="8" y="5" width="2" height="6" fill="currentColor" />
              <rect x="10" y="6" width="2" height="4" fill="currentColor" />
            </template>
            <template v-else>
              <rect x="3" y="3" width="4" height="10" fill="currentColor" />
              <rect x="9" y="3" width="4" height="10" fill="currentColor" />
            </template>
          </svg>
        </button>
      </div>
    </div>

    <!-- Jugador 2 (Derecha / Rojo) -->
    <div
      class="hud__player hud__player--p2"
      :class="{ 'hud__player--serving': currentServer === -1 && !finished }"
    >
      <div class="hud__score hud__score--p2" aria-label="Puntos Jugador 2">
        {{ points2 }}
      </div>

      <div class="hud__identity hud__identity--right">
        <div class="hud__name-row hud__name-row--right">
          <span class="hud__name" :title="player2.name">{{ player2.name }}</span>
          <span class="hud__tag hud__tag--p2">P2</span>
        </div>
        <div class="hud__meta hud__meta--right">
          <span class="hud__keys" title="Controles Jugador 2">↑ / ↓</span>
        </div>
      </div>

      <PlayerHead :name="player2.name" :size="44" />
    </div>
  </header>
</template>

<style scoped>
.hud {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  width: min(1240px, calc(100% - 28px));
  margin: 10px auto 4px;
  padding: 8px 14px;
  background: rgba(10, 29, 58, 0.94);
  border: 4px solid var(--color-border);
  box-shadow:
    inset 3px 3px 0 rgba(124, 184, 240, 0.2),
    inset -3px -3px 0 rgba(0, 0, 0, 0.42),
    0 6px 0 var(--color-shadow);
  flex-shrink: 0;
}

.hud__player {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 6px 10px;
  background: rgba(6, 22, 45, 0.62);
  border: 3px solid #06162d;
  transition: border-color 0.12s steps(2, end);
}

.hud__player--p1 {
  border-left: 4px solid #4fa8e8;
}

.hud__player--p2 {
  justify-content: flex-end;
  border-right: 4px solid #e84c4c;
}

.hud__player--serving {
  border-color: var(--gold-title);
  box-shadow:
    inset 0 0 0 2px rgba(246, 218, 122, 0.35),
    0 0 0 1px var(--gold-deep);
}

.hud__identity {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.hud__identity--right {
  align-items: flex-end;
  text-align: right;
}

.hud__name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
}

.hud__name-row--right {
  justify-content: flex-end;
}

.hud__tag {
  flex-shrink: 0;
  padding: 1px 6px;
  font-family: var(--font-minecraft);
  font-size: 13px;
  line-height: 1.3;
  color: #06162d;
  border: 2px solid #06162d;
}

.hud__tag--p1 {
  background: #6bc2ff;
}

.hud__tag--p2 {
  background: #ff7c7c;
}

.hud__name {
  overflow: hidden;
  font-family: var(--font-minecraft);
  font-size: clamp(16px, 1.8vw, 22px);
  line-height: 1.15;
  color: var(--color-text);
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: var(--text-shadow-pixel);
}

.hud__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.hud__meta--right {
  justify-content: flex-end;
}

.hud__keys {
  padding: 1px 7px;
  font-family: var(--font-minecraft);
  font-size: 13px;
  line-height: 1.3;
  color: var(--color-text-muted);
  background: rgba(22, 61, 106, 0.7);
  border: 2px solid #0a1d3a;
}

.hud__score {
  min-width: 56px;
  padding: 4px 10px;
  font-family: var(--font-pixel);
  font-size: clamp(22px, 2.5vw, 32px);
  line-height: 1.1;
  text-align: center;
  background: #081833;
  border: 3px solid #040d1c;
  box-shadow: inset 2px 2px 0 rgba(0, 0, 0, 0.45);
  text-shadow: 2px 2px 0 #040d1c;
}

.hud__score--p1 {
  color: #7ccbff;
}

.hud__score--p2 {
  color: #ff8f8f;
}

.hud__center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 0 4px;
}

.hud__badge {
  font-family: var(--font-minecraft);
  font-size: 16px;
  line-height: 1.1;
  letter-spacing: 0.08em;
  color: var(--gold-title);
  text-shadow: var(--text-shadow-pixel);
  white-space: nowrap;
}

.hud__badge--alert {
  padding: 2px 8px;
  font-size: 13px;
  background: rgba(184, 135, 26, 0.25);
  border: 2px solid var(--gold);
}

.hud__controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hud__ctrl-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  color: var(--color-text);
  background: rgba(18, 52, 96, 0.85);
  border: 2px solid #2b67a8;
  box-shadow: 0 2px 0 #06162d;
  transition:
    border-color 0.1s,
    background 0.1s,
    transform 0.06s steps(2, end);
}

.hud__ctrl-btn:hover:not(:disabled) {
  background: #1f5a9a;
  border-color: var(--gold);
}

.hud__ctrl-btn:active:not(:disabled) {
  transform: translateY(2px);
  box-shadow: none;
}

.hud__ctrl-btn:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.hud__ctrl-btn--muted {
  color: #f0b6b6;
  border-color: #8f3232;
}

.hud__ctrl-btn--active {
  color: var(--gold-title);
  border-color: var(--gold);
}

.hud__icon-svg {
  width: 16px;
  height: 16px;
}

@media (max-width: 820px) {
  .hud {
    gap: 8px;
    padding: 6px 8px;
  }

  .hud__keys {
    display: none;
  }

  .hud__score {
    min-width: 44px;
    padding: 4px 6px;
  }
}
</style>
