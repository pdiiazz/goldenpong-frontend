<script setup lang="ts">
import AppMenuButton from '@/components/ui/AppMenuButton.vue'
</script>

<template>
  <nav class="home-menu" aria-label="Menú principal">
    <AppMenuButton label="Jugar" />
    <AppMenuButton label="Rankings" />
  </nav>
</template>

<style scoped>
.home-menu {
  width: min(520px, 100%);
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 8px;
}
</style>
