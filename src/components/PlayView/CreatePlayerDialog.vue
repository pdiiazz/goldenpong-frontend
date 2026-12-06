<script setup lang="ts">
import axios from 'axios'
import { nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { createPlayer, type Player } from '@/api'
import AppMenuButton from '@/components/ui/AppMenuButton.vue'

defineProps<{
  slotTitle: string
  accent: 'p1' | 'p2'
}>()

const emit = defineEmits<{
  (e: 'created', player: Player): void
  (e: 'close'): void
}>()

const baseId = useId()
const nameInputRef = ref<HTMLInputElement | null>(null)
const confirmInputRef = ref<HTMLInputElement | null>(null)
const name = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const submitting = ref(false)
const errorMessage = ref<string | null>(null)
const nudging = ref(false)

let nudgeTimeout: number | undefined

function close() {
  if (!submitting.value) {
    emit('close')
  }
}

function triggerNudge() {
  nudging.value = false
  if (nudgeTimeout !== undefined) {
    window.clearTimeout(nudgeTimeout)
  }
  window.requestAnimationFrame(() => {
    nudging.value = true
    nudgeTimeout = window.setTimeout(() => {
      nudging.value = false
    }, 280)
  })
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    triggerNudge()
  }
}

async function submit() {
  if (submitting.value) return

  const trimmedName = name.value.trim()
  if (!trimmedName) {
    errorMessage.value = 'Escribe un nickname.'
    nameInputRef.value?.focus()
    return
  }

  if (!password.value.trim()) {
    errorMessage.value = 'Escribe una credencial.'
    return
  }

  if (!confirmPassword.value.trim()) {
    errorMessage.value = 'Confirma la credencial.'
    confirmInputRef.value?.focus()
    return
  }

  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Las credenciales no coinciden.'
    confirmInputRef.value?.focus()
    return
  }

  submitting.value = true
  errorMessage.value = null
  try {
    const created = await createPlayer({
      name: trimmedName,
      password: password.value,
    })
    emit('created', created)
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data
      if (typeof data === 'string' && data.trim()) {
        errorMessage.value = data.trim()
      } else if (error.response?.status === 400) {
        errorMessage.value = 'Datos incorrectos (hasta 50 caracteres).'
      } else {
        errorMessage.value = 'No se pudo crear el jugador.'
      }
    } else {
      errorMessage.value = 'No se pudo crear el jugador.'
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  nextTick(() => {
    nameInputRef.value?.focus()
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (nudgeTimeout !== undefined) {
    window.clearTimeout(nudgeTimeout)
  }
})
</script>

<template>
  <Teleport to="body">
    <div class="dialog-backdrop" role="presentation" @click.self="triggerNudge">
      <div class="dialog-shell">
        <div
          class="dialog"
          :class="[`dialog--${accent}`, { 'dialog--nudge': nudging }]"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="`${baseId}-title`"
        >
        <header class="dialog__header">
          <div class="dialog__header-text">
            <span class="dialog__eyebrow">{{ slotTitle }}</span>
            <h2 :id="`${baseId}-title`" class="dialog__title">Crear jugador</h2>
          </div>
          <button
            type="button"
            class="dialog__close"
            aria-label="Cerrar"
            :disabled="submitting"
            @click="close"
          >
            ×
          </button>
        </header>

        <div class="dialog__body">
          <form class="dialog__form" @submit.prevent="submit">
            <div class="dialog__field">
              <label class="dialog__label" :for="`${baseId}-name`">Nickname</label>
              <input
                :id="`${baseId}-name`"
                ref="nameInputRef"
                v-model="name"
                class="dialog__input"
                type="text"
                maxlength="50"
                autocomplete="username"
                placeholder="Tu nickname"
                :disabled="submitting"
              />
            </div>

            <div class="dialog__field">
              <label class="dialog__label" :for="`${baseId}-password`">Credencial</label>
              <div class="dialog__password-row">
                <input
                  :id="`${baseId}-password`"
                  v-model="password"
                  class="dialog__input"
                  :type="showPassword ? 'text' : 'password'"
                  maxlength="50"
                  autocomplete="new-password"
                  placeholder="Elige una credencial"
                  :disabled="submitting"
                />
                <button
                  type="button"
                  class="dialog__toggle"
                  :disabled="submitting"
                  @click="showPassword = !showPassword"
                >
                  {{ showPassword ? 'Ocultar' : 'Ver' }}
                </button>
              </div>
            </div>

            <div class="dialog__field">
              <label class="dialog__label" :for="`${baseId}-confirm-password`">
                Confirmar credencial
              </label>
              <div class="dialog__password-row">
                <input
                  :id="`${baseId}-confirm-password`"
                  ref="confirmInputRef"
                  v-model="confirmPassword"
                  class="dialog__input"
                  :type="showConfirmPassword ? 'text' : 'password'"
                  maxlength="50"
                  autocomplete="new-password"
                  placeholder="Repite la credencial"
                  :disabled="submitting"
                />
                <button
                  type="button"
                  class="dialog__toggle"
                  :disabled="submitting"
                  @click="showConfirmPassword = !showConfirmPassword"
                >
                  {{ showConfirmPassword ? 'Ocultar' : 'Ver' }}
                </button>
              </div>
            </div>

            <p v-if="errorMessage" class="dialog__error" role="alert">{{ errorMessage }}</p>

            <div class="dialog__actions">
              <AppMenuButton
                :label="submitting ? 'Creando...' : 'Crear'"
                type="submit"
                size="md"
                variant="success"
                :disabled="submitting"
              />
            </div>
          </form>
        </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 900;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(6, 22, 45, 0.78);
  backdrop-filter: blur(3px);
}

.dialog-shell {
  width: min(560px, 100%);
  animation: dialog-pop 0.12s ease-out;
}

.dialog {
  display: flex;
  flex-direction: column;
  width: 100%;
  color: var(--color-text);
  background: #0e284d;
  border: 4px solid var(--color-border);
  border-top: 4px solid var(--gold);
  box-shadow:
    inset 3px 3px 0 rgba(124, 184, 240, 0.22),
    inset -3px -3px 0 rgba(0, 0, 0, 0.4),
    0 10px 0 var(--color-shadow),
    0 20px 44px rgba(0, 0, 0, 0.55);
}

.dialog--p1 {
  border-top-color: #4fa8e8;
}

.dialog--p2 {
  border-top-color: #e84c4c;
}

.dialog--nudge {
  animation: dialog-nudge 0.26s ease-in-out;
}

@keyframes dialog-pop {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes dialog-nudge {
  0% {
    transform: translateY(0) scale(1);
  }
  30% {
    transform: translateY(-6px) scale(1.02);
  }
  65% {
    transform: translateY(2px) scale(0.99);
  }
  100% {
    transform: translateY(0) scale(1);
  }
}

.dialog__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 26px 18px;
  background: #091d3a;
  border-bottom: 3px solid var(--color-border);
}

.dialog__header-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dialog__eyebrow {
  font-family: var(--font-minecraft);
  font-size: 14px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.dialog__title {
  font-family: var(--font-minecraft);
  font-size: 32px;
  line-height: 1.15;
  color: var(--gold-title);
  text-shadow: var(--text-shadow-pixel);
}

.dialog__close {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  font-family: var(--font-minecraft);
  font-size: 24px;
  line-height: 1;
  color: #fff2f2;
  background: #8f2222;
  border: 3px solid #3a0b0b;
  box-shadow:
    inset 2px 2px 0 #d14940,
    inset -2px -2px 0 #571111,
    0 3px 0 #240606;
}

.dialog__close:hover:not(:disabled) {
  color: #ffffff;
  background: #ad2b2b;
}

.dialog__close:active:not(:disabled) {
  transform: translateY(2px);
  box-shadow:
    inset 2px 2px 0 #d14940,
    inset -2px -2px 0 #571111,
    0 1px 0 #240606;
}

.dialog__body {
  padding: 24px 26px 26px;
}

.dialog__form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.dialog__field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dialog__label {
  font-family: var(--font-minecraft);
  font-size: 18px;
  color: var(--color-text-muted);
}

.dialog__password-row {
  display: flex;
  gap: 10px;
}

.dialog__input {
  flex: 1;
  min-width: 0;
  padding: 14px 16px;
  font-family: var(--font-minecraft);
  font-size: 21px;
  color: var(--color-text);
  background: rgba(6, 22, 45, 0.88);
  border: 3px solid var(--color-border);
  outline: none;
}

.dialog__input::placeholder {
  color: rgba(199, 230, 255, 0.45);
}

.dialog__input:focus,
.dialog__input:focus-visible {
  border-color: rgba(230, 195, 92, 0.72);
  outline: none;
  box-shadow: inset 0 0 0 1px rgba(230, 195, 92, 0.22);
}

.dialog__input:disabled {
  opacity: 0.6;
}

.dialog__toggle {
  flex-shrink: 0;
  min-width: 104px;
  padding: 0 16px;
  font-family: var(--font-minecraft);
  font-size: 17px;
  color: var(--color-text);
  background: #163d6a;
  border: 3px solid var(--color-border);
  box-shadow:
    inset 2px 2px 0 #2a6fba,
    inset -2px -2px 0 #0a1d3a;
}

.dialog__toggle:hover:not(:disabled) {
  background: var(--color-surface-hover);
}

.dialog__toggle:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.dialog__error {
  padding: 10px 14px;
  font-family: var(--font-minecraft);
  font-size: 18px;
  color: #ffe0e0;
  background: rgba(145, 35, 35, 0.55);
  border: 3px solid #5c1212;
}

.dialog__actions {
  display: flex;
  gap: 14px;
  margin-top: 8px;
}

.dialog__actions > * {
  flex: 1;
}

@media (max-width: 480px) {
  .dialog__header {
    padding: 16px 18px;
  }

  .dialog__body {
    padding: 18px;
  }

  .dialog__actions {
    flex-direction: column-reverse;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dialog-shell,
  .dialog--nudge {
    animation: none;
  }
}
</style>
