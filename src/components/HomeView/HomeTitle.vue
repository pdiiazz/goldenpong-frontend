<script setup lang="ts">
defineProps<{
  splash: string
}>()
</script>

<template>
  <header class="hero">
    <p class="hero__eyebrow">Arcade table tennis</p>

    <div class="hero__title-wrap">
      <h1 class="hero__title" aria-label="Golden Pong">
        <span class="hero__title-line">
          <span class="title-word">GOLDEN</span>
        </span>
        <span class="hero__title-line hero__title-line--bottom">
          <span class="title-word">P</span>
          <span class="ball-o" aria-hidden="true">
            <svg class="ball-o__svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
              <defs>
                <linearGradient id="ballShade" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#fff8c6" />
                  <stop offset="45%" stop-color="#f2d46f" />
                  <stop offset="100%" stop-color="#b8871a" />
                </linearGradient>
              </defs>
              <!-- shadow -->
              <rect x="5" y="14" width="8" height="2" fill="#2a1a04" opacity="0.55" />
              <!-- ball body (pixel circle) -->
              <rect x="5" y="2" width="6" height="1" fill="#8a5a10" />
              <rect x="3" y="3" width="10" height="1" fill="#8a5a10" />
              <rect x="2" y="4" width="12" height="1" fill="#8a5a10" />
              <rect x="2" y="5" width="12" height="6" fill="#8a5a10" />
              <rect x="2" y="11" width="12" height="1" fill="#8a5a10" />
              <rect x="3" y="12" width="10" height="1" fill="#8a5a10" />
              <rect x="5" y="13" width="6" height="1" fill="#8a5a10" />
              <!-- fill -->
              <rect x="5" y="3" width="6" height="1" fill="url(#ballShade)" />
              <rect x="3" y="4" width="10" height="1" fill="url(#ballShade)" />
              <rect x="3" y="5" width="10" height="6" fill="url(#ballShade)" />
              <rect x="3" y="11" width="10" height="1" fill="url(#ballShade)" />
              <rect x="5" y="12" width="6" height="1" fill="url(#ballShade)" />
              <!-- highlight -->
              <rect x="4" y="4" width="2" height="1" fill="#fffbe0" />
              <rect x="4" y="5" width="1" height="2" fill="#fffbe0" />
              <!-- seam / ping pong line -->
              <rect x="9" y="5" width="1" height="1" fill="#d8b84a" />
              <rect x="10" y="6" width="1" height="2" fill="#d8b84a" />
              <rect x="10" y="8" width="1" height="1" fill="#c99b2a" />
              <rect x="9" y="9" width="1" height="1" fill="#c99b2a" />
              <!-- lower shade -->
              <rect x="10" y="10" width="2" height="1" fill="#c08a1e" opacity="0.7" />
              <rect x="6" y="12" width="4" height="1" fill="#b07a18" opacity="0.7" />
            </svg>
          </span>
          <span class="title-word">NG</span>
        </span>
      </h1>
      <p class="hero__splash">{{ splash }}</p>
    </div>
  </header>
</template>

<style scoped>
.hero {
  text-align: center;
  margin-bottom: 10px;
}

.hero__eyebrow {
  font-family: var(--font-minecraft);
  font-size: 20px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin-bottom: 10px;
  text-shadow: var(--text-shadow-pixel);
}

.hero__title-wrap {
  position: relative;
  display: inline-block;
  padding: 0 28px;
  margin-top: -24px;
}

.hero__title {
  font-family: var(--font-pixel);
  line-height: 1;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: var(--gold-title);
  -webkit-text-stroke: 0.095em #5a360c;
  paint-order: stroke fill;
  transform: perspective(700px) rotateX(12deg);
  transform-origin: center bottom;
  /* Grosor + relieve posterior (estilo logo Minecraft) */
  text-shadow:
    2px 0 0 #6a4410,
    -2px 0 0 #6a4410,
    0 1px 0 #8a5a10,
    1px 1px 0 #7e5210,
    -1px 1px 0 #7e5210,
    0 2px 0 #7e5210,
    0 3px 0 #724810,
    0 4px 0 #66400e,
    0 5px 0 #5a380c,
    0 6px 0 #4e300a,
    0 7px 0 #422808,
    0 8px 0 #362006,
    0 9px 0 #2a1804,
    0 10px 0 #1f1203,
    0 11px 0 #160d02,
    0 12px 0 #100901,
    0 13px 0 #100901,
    0 14px 0 #0a0601,
    0 15px 0 #0a0601,
    0 16px 0 #070401,
    0 17px 0 #050300,
    0 18px 0 #030200,
    0 19px 2px rgba(0, 0, 0, 0.32),
    0 20px 14px rgba(0, 0, 0, 0.38);
}

.hero__title-line {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 0.02em;
  font-size: clamp(3.4rem, 11.5vw, 7.6rem);
}

.hero__title-line--bottom {
  font-size: clamp(4.2rem, 14vw, 9rem);
  color: var(--gold-title-alt);
}

.title-word {
  display: inline-block;
}

.ball-o {
  display: inline-flex;
  align-items: flex-end;
  justify-content: center;
  width: 0.92em;
  height: 1em;
  margin: 0 0 0 -0.1em;
  flex-shrink: 0;
  transform: translateY(0.02em);
  filter: drop-shadow(3px 3px 0 #2a1804) drop-shadow(5px 5px 0 rgba(0, 0, 0, 0.25));
}

.ball-o__svg {
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
}

.hero__splash {
  position: absolute;
  right: -18px;
  bottom: 8px;
  font-family: var(--font-minecraft);
  font-size: clamp(18px, 2.6vw, 28px);
  line-height: 1.2;
  color: var(--color-text);
  text-shadow: var(--text-shadow-pixel);
  transform: rotate(-14deg);
  max-width: 240px;
  text-align: center;
  animation: pulse 1.8s ease-in-out infinite;
  pointer-events: none;
}

@keyframes pulse {
  0%,
  100% {
    transform: rotate(-14deg) scale(1);
  }
  50% {
    transform: rotate(-14deg) scale(1.08);
  }
}

@media (max-width: 700px) {
  .hero__splash {
    position: static;
    display: block;
    margin: 20px auto 0;
    transform: rotate(-8deg);
    max-width: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero__splash {
    animation: none;
  }
}
</style>
