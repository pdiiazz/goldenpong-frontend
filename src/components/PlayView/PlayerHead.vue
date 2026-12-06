<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: string
    size?: number
  }>(),
  {
    size: 44,
  },
)

const palette = [
  '#e6c35c',
  '#7cb8f0',
  '#f2d46f',
  '#5aa0e6',
  '#c7e6ff',
  '#b8871a',
  '#3f86cc',
  '#fff4a8',
] as const

const color = computed(() => {
  let hash = 0
  for (const char of props.name) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }
  return palette[hash % palette.length] ?? palette[0]
})

const initial = computed(() => props.name.trim().charAt(0).toUpperCase() || '?')
</script>

<template>
  <span
    class="player-head"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      backgroundColor: color,
      fontSize: `${size * 0.5}px`,
    }"
    aria-hidden="true"
  >
    {{ initial }}
  </span>
</template>

<style scoped>
.player-head {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  border: 3px solid var(--color-border);
  box-shadow:
    inset 2px 2px 0 rgba(255, 255, 255, 0.35),
    inset -2px -2px 0 rgba(0, 0, 0, 0.28);
  font-family: var(--font-minecraft);
  line-height: 1;
  color: #0a1d3a;
  text-shadow: 1px 1px 0 rgba(255, 255, 255, 0.3);
  image-rendering: pixelated;
  user-select: none;
}
</style>
