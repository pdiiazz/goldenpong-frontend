<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { Player } from '@/api'
import PlayerHead from '@/components/PlayView/PlayerHead.vue'
import AppMenuButton from '@/components/ui/AppMenuButton.vue'

const props = defineProps<{
  title: string
  tag: 'P1' | 'P2'
  accent: 'p1' | 'p2'
  players: Player[]
  loading: boolean
  loadError: string | null
  otherPlayerId: number | null
  selected: Player | null
  ready: boolean
}>()

const emit = defineEmits<{
  (e: 'update:selected', player: Player | null): void
  (e: 'update:ready', ready: boolean): void
  (e: 'request-select', player: Player): void
  (e: 'request-create'): void
  (e: 'request-edit', player: Player): void
}>()

const inputId = useId()
const query = ref('')

const isLocked = computed(() => props.selected !== null || props.ready)
const canInteract = computed(() => !props.loading && !props.loadError && !isLocked.value)

const filteredPlayers = computed(() => {
  const needle = query.value.trim().toLowerCase()
  const isNumeric = /^\d+$/.test(needle)

  const list = props.players.filter((player) => {
    if (!needle) return true
    if (player.name.toLowerCase().includes(needle)) return true
    if (isNumeric && String(player.id).includes(needle)) return true
    return false
  })

  return [...list].sort((a, b) => a.name.localeCompare(b.name))
})

function isTakenByOther(player: Player): boolean {
  return props.otherPlayerId !== null && player.id === props.otherPlayerId
}

function isCurrentSelected(player: Player): boolean {
  return props.selected !== null && player.id === props.selected.id
}

function onRowClick(player: Player) {
  if (!canInteract.value || isTakenByOther(player) || isCurrentSelected(player)) {
    return
  }
  emit('request-select', player)
}

function change() {
  emit('update:ready', false)
  emit('update:selected', null)
}

function markReady() {
  if (props.selected && !props.ready) {
    emit('update:ready', true)
  }
}

function requestEdit() {
  if (props.selected && !props.ready) {
    emit('request-edit', props.selected)
  }
}
</script>

<template>
  <section class="slot" :class="[`slot--${accent}`, { 'slot--ready': ready }]">
    <header class="slot__header">
      <div class="slot__heading">
        <span class="slot__tag" :class="`slot__tag--${accent}`">{{ tag }}</span>
        <h2 class="slot__title">{{ title }}</h2>
      </div>
    </header>

    <div class="slot__picker" :class="{ 'slot__picker--locked': isLocked }">
      <div class="slot__search">
        <label class="slot__label" :for="inputId">Buscar por nickname o ID</label>
        <div class="slot__input-wrap">
          <input
            :id="inputId"
            v-model="query"
            class="slot__input"
            type="text"
            autocomplete="off"
            placeholder="Escribe nickname o ID..."
            :disabled="!canInteract"
          />
          <button
            v-if="query && canInteract"
            type="button"
            class="slot__clear"
            aria-label="Limpiar búsqueda"
            @click="query = ''"
          >
            ×
          </button>
        </div>
      </div>

      <div class="slot__list-wrap">
        <div class="slot__list-box" :class="{ 'slot__list-box--locked': isLocked }">
          <p v-if="loading" class="slot__empty">Cargando jugadores...</p>
          <p v-else-if="loadError" class="slot__empty slot__empty--error">Lista no disponible.</p>
          <p v-else-if="players.length === 0" class="slot__empty">
            Sin jugadores de momento. Crea uno nuevo.
          </p>
          <p v-else-if="filteredPlayers.length === 0" class="slot__empty">
            No se han encontrado jugadores.
          </p>
          <ul v-else class="slot__results">
            <li v-for="player in filteredPlayers" :key="player.id">
              <button
                type="button"
                class="slot__result"
                :class="{
                  'slot__result--selected': isCurrentSelected(player),
                  'slot__result--taken': isTakenByOther(player),
                }"
                :disabled="!canInteract || isTakenByOther(player)"
                @click="onRowClick(player)"
              >
                <PlayerHead :name="player.name" :size="34" />
                <span class="slot__result-info">
                  <span class="slot__result-name">
                    {{ player.name }}
                    <span class="slot__result-id">#{{ player.id }}</span>
                  </span>
                  <span class="slot__result-stats">
                    <span class="slot__stat-win">V {{ player.games_won }}</span>
                    <span class="slot__stat-sep">·</span>
                    <span class="slot__stat-loss">D {{ player.games_lost }}</span>
                    <span class="slot__stat-sep">·</span>
                    <span class="slot__stat-pts">{{ player.total_points }} pts</span>
                  </span>
                </span>
                <span v-if="isTakenByOther(player)" class="slot__pill slot__pill--taken">
                  Ya elegido
                </span>
                <span v-else-if="isCurrentSelected(player)" class="slot__pill slot__pill--selected">
                  Elegido
                </span>
              </button>
            </li>
          </ul>
        </div>

        <div v-if="selected" class="slot__list-overlay" aria-hidden="true">
          <span class="slot__list-overlay-badge">Elegido</span>
        </div>
      </div>

      <AppMenuButton
        label="+ Crear jugador"
        size="sm"
        variant="secondary"
        :disabled="!canInteract"
        @click="emit('request-create')"
      />
    </div>

    <div
      class="slot__selected-box"
      :class="{
        'slot__selected-box--filled': !!selected,
        'slot__selected-box--ready': ready,
      }"
    >
      <template v-if="selected">
        <button
          type="button"
          class="slot__player"
          :class="{ 'slot__player--editable': !ready }"
          :disabled="ready"
          :title="ready ? undefined : 'Editar jugador'"
          @click="requestEdit"
        >
          <PlayerHead :name="selected.name" :size="48" />
          <span class="slot__player-info">
            <span class="slot__name">{{ selected.name }}</span>
            <span class="slot__stats">
              <span class="slot__stat-win">V {{ selected.games_won }}</span>
              <span class="slot__stat-sep">·</span>
              <span class="slot__stat-loss">D {{ selected.games_lost }}</span>
              <span class="slot__stat-sep">·</span>
              <span class="slot__stat-pts">{{ selected.total_points }} pts</span>
            </span>
          </span>
          <span v-if="!ready" class="slot__edit-hint" aria-hidden="true">Editar</span>
        </button>

        <div class="slot__actions" :class="{ 'slot__actions--single': ready }">
          <AppMenuButton
            label="Cambiar"
            size="sm"
            variant="ghost"
            :disabled="ready"
            @click="change"
          />
          <AppMenuButton v-if="!ready" label="Listo" size="sm" variant="success" @click="markReady" />
        </div>
      </template>

      <p v-else class="slot__placeholder">
        Selecciona un jugador de la lista o crea uno nuevo.
      </p>
    </div>

    <div v-if="ready && selected" class="slot__ready-overlay">
      <div class="slot__ready-card">
        <PlayerHead :name="selected.name" :size="68" />
        <p class="slot__ready-name">{{ selected.name }}</p>
        <p class="slot__ready-label">LISTO</p>
        <div class="slot__ready-action">
          <AppMenuButton label="Cambiar" size="sm" variant="neutral" @click="change" />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.slot {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding: 22px;
  overflow: hidden;
  border-top: 3px solid transparent;
}

.slot--p1 {
  border-top-color: #4fa8e8;
  background: linear-gradient(to bottom, rgba(79, 168, 232, 0.07), transparent 44%);
}

.slot--p2 {
  border-top-color: #e84c4c;
  background: linear-gradient(to bottom, rgba(232, 76, 76, 0.09), transparent 44%);
}

.slot__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 36px;
}

.slot__heading {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.slot__tag {
  flex-shrink: 0;
  padding: 2px 7px;
  font-family: var(--font-minecraft);
  font-size: 13px;
  line-height: 1.2;
  color: #0a1d3a;
  border: 2px solid var(--color-border);
}

.slot__tag--p1 {
  background: #6bc2ff;
}

.slot__tag--p2 {
  color: #fff5f5;
  background: #e04444;
}

.slot__title {
  font-family: var(--font-minecraft);
  font-size: 26px;
  line-height: 1.2;
  color: var(--gold-title);
  text-shadow: var(--text-shadow-pixel);
}

.slot__ready-overlay {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(16, 70, 44, 0.74);
  backdrop-filter: blur(5px);
  box-shadow:
    inset 0 0 0 3px rgba(68, 184, 122, 0.72),
    inset 0 0 48px rgba(10, 42, 26, 0.55);
  animation: ready-in 0.14s ease-out;
}

@keyframes ready-in {
  from {
    opacity: 0;
    transform: scale(0.97);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.slot__ready-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  max-width: 100%;
  text-align: center;
}

.slot__ready-name {
  max-width: 100%;
  overflow: hidden;
  font-family: var(--font-minecraft);
  font-size: 24px;
  color: #f0fff5;
  text-overflow: ellipsis;
  text-shadow: 2px 2px 0 #0a2417;
  white-space: nowrap;
}

.slot__ready-label {
  font-family: var(--font-minecraft);
  font-size: 44px;
  line-height: 1;
  letter-spacing: 0.08em;
  color: #b8ffcf;
  text-shadow:
    0 4px 0 #0a2417,
    2px 2px 0 #0a2417;
}

.slot__ready-action {
  width: 180px;
  margin-top: 6px;
}

.slot__picker {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.slot__picker--locked .slot__search {
  opacity: 0.55;
}

.slot__search {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.slot__label {
  font-family: var(--font-minecraft);
  font-size: 15px;
  color: var(--color-text-muted);
}

.slot__input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.slot__input {
  width: 100%;
  min-width: 0;
  padding: 9px 36px 9px 12px;
  font-family: var(--font-minecraft);
  font-size: 17px;
  color: var(--color-text);
  background: rgba(6, 22, 45, 0.88);
  border: 3px solid var(--color-border);
  outline: none;
}

.slot__input::placeholder {
  color: rgba(199, 230, 255, 0.45);
}

.slot__input:focus,
.slot__input:focus-visible {
  border-color: rgba(230, 195, 92, 0.72);
  outline: none;
  box-shadow: inset 0 0 0 1px rgba(230, 195, 92, 0.22);
}

.slot__input:disabled {
  cursor: not-allowed;
}

.slot__clear {
  position: absolute;
  right: 8px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  font-family: var(--font-minecraft);
  font-size: 18px;
  color: var(--color-text-muted);
}

.slot__clear:hover {
  color: var(--color-text);
}

.slot__list-wrap {
  position: relative;
}

.slot__list-box {
  height: 210px;
  padding: 6px;
  overflow-y: auto;
  background: rgba(6, 22, 45, 0.72);
  border: 3px solid var(--color-border);
  box-shadow:
    inset 3px 3px 0 rgba(0, 0, 0, 0.4),
    inset -2px -2px 0 rgba(124, 184, 240, 0.12);
}

.slot__list-box--locked {
  background: rgba(4, 12, 26, 0.9);
}

.slot__list-box--locked .slot__results {
  filter: brightness(0.68);
}

.slot__list-overlay {
  position: absolute;
  inset: 3px;
  z-index: 2;
  display: grid;
  place-items: center;
  pointer-events: none;
  background: rgba(4, 12, 26, 0.42);
}

.slot__list-overlay-badge {
  padding: 8px 18px;
  font-family: var(--font-minecraft);
  font-size: 20px;
  letter-spacing: 0.06em;
  color: var(--gold-title);
  background: rgba(10, 29, 58, 0.92);
  border: 3px solid var(--gold-deep);
  box-shadow:
    inset 2px 2px 0 rgba(246, 218, 122, 0.2),
    0 4px 0 rgba(0, 0, 0, 0.45);
  text-shadow: var(--text-shadow-pixel);
}

.slot__list-box::-webkit-scrollbar {
  width: 10px;
}

.slot__list-box::-webkit-scrollbar-track {
  background: rgba(6, 22, 45, 0.65);
}

.slot__list-box::-webkit-scrollbar-thumb {
  background: var(--color-surface);
  border: 2px solid var(--color-border);
}

.slot__empty {
  display: grid;
  place-items: center;
  height: 100%;
  padding: 12px;
  font-family: var(--font-minecraft);
  font-size: 16px;
  color: var(--color-text-muted);
  text-align: center;
}

.slot__empty--error {
  color: #ffb3b3;
}

.slot__results {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.slot__results > li {
  width: 100%;
}

.slot__result {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  font-family: var(--font-minecraft);
  color: var(--color-text);
  text-align: left;
  background: rgba(31, 90, 154, 0.52);
  border: 3px solid var(--color-border);
  box-shadow:
    inset 2px 2px 0 rgba(124, 184, 240, 0.2),
    inset -2px -2px 0 rgba(0, 0, 0, 0.3);
}

.slot__result:hover:not(:disabled) {
  background: var(--color-surface-hover);
}

.slot__result:active:not(:disabled) {
  transform: translateY(1px);
}

.slot__result--selected {
  background: rgba(42, 111, 186, 0.78);
  border-color: var(--gold-deep);
}

.slot__result--taken,
.slot__result:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.slot__result-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.slot__result-name {
  overflow: hidden;
  font-size: 17px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.slot__result-id {
  margin-left: 4px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.slot__result-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.slot__stat-win {
  color: #8ee0ad;
}

.slot__stat-loss {
  color: #f0a1a1;
}

.slot__stat-pts {
  color: #f6da7a;
}

.slot__stat-sep {
  color: rgba(199, 230, 255, 0.45);
}

.slot__pill {
  flex-shrink: 0;
  padding: 3px 8px;
  font-size: 12px;
  border: 2px solid var(--color-border);
}

.slot__pill--taken {
  color: #ffd9d9;
  background: rgba(122, 31, 31, 0.75);
}

.slot__pill--selected {
  color: #0a1d3a;
  background: var(--gold-title);
  border-color: var(--gold-deep);
}

.slot__selected-box {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  min-height: 148px;
  padding: 16px;
  background: rgba(6, 22, 45, 0.62);
  border: 3px dashed rgba(124, 184, 240, 0.35);
}

.slot__selected-box--filled {
  background: rgba(22, 61, 106, 0.55);
  border: 3px solid var(--color-border);
  box-shadow:
    inset 2px 2px 0 rgba(124, 184, 240, 0.22),
    inset -2px -2px 0 rgba(0, 0, 0, 0.35);
}

.slot__selected-box--ready {
  background: rgba(24, 72, 54, 0.45);
  border-color: #3ea36d;
  box-shadow:
    inset 2px 2px 0 rgba(92, 214, 141, 0.25),
    inset -2px -2px 0 rgba(0, 0, 0, 0.35);
}

.slot__placeholder {
  font-family: var(--font-minecraft);
  font-size: 16px;
  line-height: 1.4;
  color: var(--color-text-muted);
  text-align: center;
}

.slot__player {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-width: 0;
  padding: 8px 10px;
  color: inherit;
  text-align: left;
  background: rgba(6, 22, 45, 0.34);
  border: 2px solid transparent;
  transition:
    background-color 0.12s ease,
    border-color 0.12s ease;
}

.slot__player--editable {
  cursor: pointer;
}

.slot__player--editable:hover {
  background: rgba(42, 111, 186, 0.35);
  border-color: rgba(230, 195, 92, 0.65);
}

.slot__player--editable:active {
  transform: translateY(1px);
}

.slot__player--editable:focus-visible {
  outline: none;
  border-color: var(--gold-title);
}

.slot__player-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.slot__name {
  display: block;
  overflow: hidden;
  font-family: var(--font-minecraft);
  font-size: 22px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.slot__edit-hint {
  flex-shrink: 0;
  padding: 3px 8px;
  font-family: var(--font-minecraft);
  font-size: 13px;
  color: var(--gold-title);
  background: rgba(10, 29, 58, 0.8);
  border: 2px solid rgba(230, 195, 92, 0.45);
  transition:
    background-color 0.12s ease,
    border-color 0.12s ease;
}

.slot__player--editable:hover .slot__edit-hint {
  background: rgba(16, 44, 86, 0.95);
  border-color: var(--gold-title);
}

.slot__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-family: var(--font-minecraft);
  font-size: 14px;
  color: var(--color-text-muted);
}

.slot__actions {
  display: flex;
  gap: 10px;
}

.slot__actions > * {
  flex: 1;
}

.slot__actions--single {
  justify-content: flex-start;
}

.slot__actions--single > * {
  flex: 0 0 auto;
  width: 160px;
}

@media (max-width: 480px) {
  .slot {
    padding: 16px;
  }

  .slot__actions {
    flex-direction: column;
  }

  .slot__actions--single > * {
    width: 100%;
  }
}
</style>
