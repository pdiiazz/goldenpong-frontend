<script setup lang="ts">
defineProps<{
  label: string
}>()
</script>

<template>
  <button type="button" class="menu-btn">
    <span class="menu-btn__label">{{ label }}</span>
  </button>
</template>

<style scoped>
.menu-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  width: 100%;
  min-height: 74px;
  padding: 16px 24px;
  font-family: var(--font-minecraft);
  font-size: 38px;
  letter-spacing: 0.04em;
  color: var(--color-text);
  background: var(--color-surface);
  border: var(--panel-border);
  box-shadow:
    inset 4px 4px 0 #3f86cc,
    inset -4px -4px 0 #163d6a,
    0 6px 0 var(--color-shadow),
    0 8px 0 rgba(0, 0, 0, 0.25);
  text-shadow: var(--text-shadow-pixel);
  transition:
    transform 0.06s steps(2, end),
    box-shadow 0.06s steps(2, end),
    filter 0.1s;
}

.menu-btn:hover {
  background: var(--color-surface-hover);
  color: #eaf7ff;
  filter: brightness(1.06);
}

.menu-btn:active {
  transform: translateY(4px);
  box-shadow:
    inset 4px 4px 0 #3f86cc,
    inset -4px -4px 0 #163d6a,
    0 2px 0 var(--color-shadow),
    0 3px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn:focus-visible {
  outline-color: var(--focus);
}

.menu-btn__label {
  position: relative;
  top: 2px;
}

@media (max-width: 420px) {
  .menu-btn {
    font-size: 15px;
    min-height: 56px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .menu-btn {
    transition: none;
  }
}
</style>
