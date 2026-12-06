<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    type?: 'button' | 'submit'
    size?: 'lg' | 'md' | 'sm'
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'neutral'
    disabled?: boolean
  }>(),
  {
    type: 'button',
    size: 'lg',
    variant: 'primary',
    disabled: false,
  },
)
</script>

<template>
  <button
    :type="type"
    class="menu-btn"
    :class="[`menu-btn--${size}`, `menu-btn--${variant}`]"
    :disabled="disabled"
  >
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
  font-family: var(--font-minecraft);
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
    filter 0.1s,
    background 0.1s;
}

.menu-btn--lg {
  min-height: 74px;
  padding: 16px 24px;
  font-size: 38px;
}

.menu-btn--md {
  min-height: 56px;
  padding: 12px 20px;
  font-size: 26px;
  border-width: 3px;
  box-shadow:
    inset 3px 3px 0 #3f86cc,
    inset -3px -3px 0 #163d6a,
    0 5px 0 var(--color-shadow),
    0 6px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--sm {
  min-height: 44px;
  padding: 8px 14px;
  font-size: 18px;
  border-width: 3px;
  box-shadow:
    inset 3px 3px 0 #3f86cc,
    inset -3px -3px 0 #163d6a,
    0 4px 0 var(--color-shadow),
    0 5px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--secondary {
  background: #163d6a;
  box-shadow:
    inset 3px 3px 0 #2a6fba,
    inset -3px -3px 0 #0a1d3a,
    0 5px 0 var(--color-shadow),
    0 7px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--secondary:hover {
  background: #1f5a9a;
}

.menu-btn--ghost {
  color: #eaf6ff;
  background: #275382;
  box-shadow:
    inset 3px 3px 0 #447db8,
    inset -3px -3px 0 #183557,
    0 4px 0 var(--color-shadow),
    0 5px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--ghost:hover {
  background: #3268a1;
}

.menu-btn--danger {
  background: #7a1f1f;
  border-color: #121720;
  box-shadow:
    inset 3px 3px 0 #c0392b,
    inset -3px -3px 0 #4a0f0f,
    0 4px 0 #121720,
    0 5px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--danger:hover {
  background: #962626;
}

.menu-btn--success {
  background: #236946;
  box-shadow:
    inset 3px 3px 0 #3ea36d,
    inset -3px -3px 0 #133d28,
    0 4px 0 #0a2417,
    0 5px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--success:hover {
  background: #2c8056;
}

.menu-btn--neutral {
  color: #f4f7fc;
  background: #465369;
  border-color: #121720;
  box-shadow:
    inset 3px 3px 0 #687894,
    inset -3px -3px 0 #2d3646,
    0 4px 0 #121720,
    0 5px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--neutral:hover {
  background: #55647e;
}

.menu-btn:hover {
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

.menu-btn--md:active,
.menu-btn--sm:active {
  transform: translateY(3px);
  box-shadow:
    inset 3px 3px 0 #3f86cc,
    inset -3px -3px 0 #163d6a,
    0 1px 0 var(--color-shadow),
    0 2px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--secondary:active {
  box-shadow:
    inset 3px 3px 0 #2a6fba,
    inset -3px -3px 0 #0a1d3a,
    0 1px 0 var(--color-shadow),
    0 2px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--ghost:active {
  box-shadow:
    inset 3px 3px 0 #447db8,
    inset -3px -3px 0 #183557,
    0 1px 0 var(--color-shadow),
    0 2px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--danger:active {
  box-shadow:
    inset 3px 3px 0 #c0392b,
    inset -3px -3px 0 #4a0f0f,
    0 1px 0 #121720,
    0 2px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--success:active {
  box-shadow:
    inset 3px 3px 0 #3ea36d,
    inset -3px -3px 0 #133d28,
    0 1px 0 #0a2417,
    0 2px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn--neutral:active {
  box-shadow:
    inset 3px 3px 0 #687894,
    inset -3px -3px 0 #2d3646,
    0 1px 0 #121720,
    0 2px 0 rgba(0, 0, 0, 0.25);
}

.menu-btn:disabled,
.menu-btn:disabled:hover,
.menu-btn:disabled:active {
  cursor: not-allowed;
  background: var(--color-surface);
  filter: grayscale(0.75) brightness(0.65);
  transform: none;
}

.menu-btn:focus-visible {
  outline-color: var(--focus);
}

.menu-btn__label {
  position: relative;
  top: 2px;
}

@media (max-width: 420px) {
  .menu-btn--lg {
    font-size: 15px;
    min-height: 56px;
  }

  .menu-btn--md {
    font-size: 14px;
    min-height: 44px;
  }

  .menu-btn--sm {
    font-size: 12px;
    min-height: 36px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .menu-btn {
    transition: none;
  }
}
</style>
