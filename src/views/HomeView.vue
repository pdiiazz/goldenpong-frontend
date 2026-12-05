<script setup lang="ts">
import HomeBackground from '@/components/HomeView/HomeBackground.vue'
import HomeMenu from '@/components/HomeView/HomeMenu.vue'
import HomeTitle from '@/components/HomeView/HomeTitle.vue'

const splashes = [
  '¡A por el oro!',
  '2 jugadores, 1 teclado',
  'W/S contra las flechas',
  'A 11 puntos, con 2 de ventaja',
  '¡La bola no espera a nadie!',
  'Saque, set, partido',
] as const

const splash: string = splashes[Math.floor(Math.random() * splashes.length)] ?? '¡A por el oro!'
</script>

<template>
  <main class="home">
    <HomeBackground />

    <div class="home__content">
      <HomeTitle :splash="splash" />
      <HomeMenu />
    </div>

    <p class="home__corner home__corner--left">Golden Pong 1.0</p>
    <p class="home__corner home__corner--right">Copyright Golden Pong 2026. No distribuir.</p>
  </main>
</template>

<style scoped>
.home {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 20px 24px;
  background: var(--color-background);
  color: var(--color-text);
  isolation: isolate;
}

.home__content {
  position: relative;
  z-index: 2;
  width: min(760px, 100%);
  min-height: calc(100vh - 56px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 28px;
  padding: 24px 0 8px;
}

.home__corner {
  position: absolute;
  bottom: 18px;
  z-index: 2;
  margin: 0;
  font-family: var(--font-minecraft);
  font-size: 18px;
  line-height: 1.4;
  color: var(--color-text);
  text-shadow: var(--text-shadow-pixel);
  letter-spacing: 0.02em;
  max-width: min(360px, calc(100vw - 36px));
}

.home__corner--left {
  left: 18px;
  text-align: left;
}

.home__corner--right {
  right: 18px;
  text-align: right;
}

@media (max-width: 700px) {
  .home__corner {
    position: static;
    margin-top: 14px;
    text-align: center;
    max-width: none;
  }

  .home__content {
    min-height: auto;
  }
}
</style>
