<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppMenuButton from '@/components/ui/AppMenuButton.vue'

const router = useRouter()
</script>

<template>
  <nav class="home-menu" aria-label="Main menu">
    <AppMenuButton label="Play" @click="router.push('/play')" />
    <AppMenuButton label="Rankings" @click="router.push('/rankings')" />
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
