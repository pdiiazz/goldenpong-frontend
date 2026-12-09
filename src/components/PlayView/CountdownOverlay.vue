<script setup lang="ts">
import { computed } from 'vue'
import AppMenuButton from '@/components/ui/AppMenuButton.vue'

const props = defineProps<{
  count: number
  phase: 'countdown' | 'go'
}>()

const emit = defineEmits<{
  (e: 'cancel'): void
}>()

const colorClass = computed(() => {
  if (props.count >= 4) return 'countdown__number--white'
  if (props.count === 3) return 'countdown__number--yellow'
  if (props.count === 2) return 'countdown__number--orange'
  return 'countdown__number--red'
})
</script>

<template>
  <Teleport to="body">
    <div class="countdown" role="dialog" aria-modal="true" aria-live="assertive">
      <p v-if="phase === 'go'" class="countdown__go">Let's Play!</p>
      <p v-else class="countdown__number" :class="colorClass">{{ count }}</p>

      <div v-if="phase === 'countdown'" class="countdown__cancel">
        <AppMenuButton label="Cancel" size="sm" variant="danger" @click="emit('cancel')" />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.countdown {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(6, 22, 45, 0.78);
}

.countdown__number {
  font-family: var(--font-minecraft);
  font-size: clamp(9rem, 34vw, 20rem);
  line-height: 1;
  text-shadow:
    0 6px 0 rgba(0, 0, 0, 0.35),
    0 0 40px rgba(0, 0, 0, 0.4);
  user-select: none;
}

.countdown__number--white {
  color: #ffffff;
}

.countdown__number--yellow {
  color: #f6da7a;
}

.countdown__number--orange {
  color: #ff8c1a;
}

.countdown__number--red {
  color: #e03a3a;
}

.countdown__go {
  font-family: var(--font-minecraft);
  font-size: clamp(2.5rem, 9vw, 6rem);
  color: var(--gold-title);
  text-align: center;
  text-shadow: var(--text-shadow-pixel);
}

.countdown__cancel {
  position: absolute;
  bottom: 48px;
  left: 50%;
  width: min(220px, calc(100vw - 48px));
  transform: translateX(-50%);
}

@media (max-width: 420px) {
  .countdown__cancel {
    bottom: 24px;
  }
}
</style>
