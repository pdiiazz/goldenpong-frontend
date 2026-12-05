<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import homeBg from '@/assets/home-bg.svg'

const canvas = ref<HTMLCanvasElement | null>(null)

const bgImg = new Image()
bgImg.src = homeBg

// Scene coordinates match the 320x180 SVG viewBox.
const SCENE_W = 320
const SCENE_H = 180
const TABLE_Y = 104 // table top surface (matches side-view SVG)
const NET_X = 160

type Rally = { fromX: number; toX: number; dir: 1 | -1; duration: number; t: number; bounce: number; arc: number }

let raf = 0
let last = 0
let running = false

const match = {
  w: 0,
  h: 0,
  dpr: 1,
  leftX: 92,
  rightX: 228,
  leftY: 82,
  rightY: 82,
  ballX: 120,
  ballY: 76,
  rally: null as Rally | null,
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

function newRally(dir: 1 | -1): Rally {
  const fromX = dir === 1 ? 96 : 224
  const toX = dir === 1 ? 224 : 96
  return {
    fromX,
    toX,
    dir,
    duration: 0.95 + Math.random() * 0.45,
    t: 0,
    bounce: 0.35 + Math.random() * 0.2,
    arc: 14 + Math.random() * 6,
  }
}

function resetMatch() {
  match.rally = newRally(Math.random() > 0.5 ? 1 : -1)
  match.ballX = match.rally.fromX
  match.ballY = 76
  match.leftY = 76
  match.rightY = 76
}

function resize() {
  const c = canvas.value
  if (!c) return
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
  const rect = c.getBoundingClientRect()
  match.w = Math.max(320, Math.floor(rect.width))
  match.h = Math.max(240, Math.floor(rect.height))
  match.dpr = dpr
  c.width = Math.floor(match.w * dpr)
  c.height = Math.floor(match.h * dpr)
  const ctx = c.getContext('2d')
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (!match.rally) resetMatch()
}

function update(dt: number) {
  const r = match.rally ?? (match.rally = newRally(1))
  r.t += dt
  const p = clamp(r.t / r.duration, 0, 1)

  // Horizontal travel across the table.
  match.ballX = r.fromX + (r.toX - r.fromX) * p

  // Side-view arc: leaves one paddle blade, clears net, bounces on receiver side, reaches other blade.
  const startY = 80
  const endY = 80
  const tableY = TABLE_Y - 5
  const bounceAt = 0.62
  let y: number
  if (p < bounceAt) {
    const u = p / bounceAt
    y = startY + (tableY - startY) * u - Math.sin(u * Math.PI) * r.arc
  } else {
    const u = (p - bounceAt) / (1 - bounceAt)
    y = tableY + (endY - tableY) * u - Math.sin(u * Math.PI) * (r.arc * 0.28)
  }

  match.ballY = clamp(y, 44, tableY)

  // Paddles track the ball so the blade meets the contact point.
  // (paddle Y is the blade center; blade is drawn around py-8..py+4, handle below)
  const incomingLeft = r.dir === -1
  const incomingRight = r.dir === 1
  const targetLeft = incomingLeft ? match.ballY + 2 : 84
  const targetRight = incomingRight ? match.ballY + 2 : 84
  match.leftY += (clamp(targetLeft, 68, 94) - match.leftY) * 0.16
  match.rightY += (clamp(targetRight, 68, 94) - match.rightY) * 0.16

  // Hit reaction when reaching the end.
  if (p >= 1) {
    match.rally = newRally(r.dir === 1 ? -1 : 1)
    if (r.dir === 1) match.rightY -= 2
    else match.leftY -= 2
  }
}

function sceneTransform() {
  const { w, h } = match
  const scale = Math.max(w / SCENE_W, h / SCENE_H)
  const drawW = SCENE_W * scale
  const drawH = SCENE_H * scale
  const ox = (w - drawW) / 2
  const oy = (h - drawH) / 2
  return { ox, oy, scale }
}

function drawNet(ctx: CanvasRenderingContext2D) {
  // Thin net in the middle of the table (slightly thicker, stays inside blur).
  ctx.fillStyle = '#d8f1ff'
  ctx.fillRect(NET_X - 1, 84, 2, 22)
  ctx.fillStyle = '#eaf7ff'
  ctx.fillRect(NET_X - 1, 84, 2, 1)
}

function draw() {
  const c = canvas.value
  if (!c) return
  const ctx = c.getContext('2d')
  if (!ctx) return
  const { w, h } = match
  ctx.clearRect(0, 0, w, h)

  // Cover-transform the 320x180 scene (like background-size: cover).
  const { ox, oy, scale } = sceneTransform()

  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(scale, scale)

  // Base scene (lateral table) as before.
  if (bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(bgImg, 0, 0, SCENE_W, SCENE_H)
  } else {
    ctx.fillStyle = '#0a1d3a'
    ctx.fillRect(0, 0, SCENE_W, SCENE_H)
  }

  // Subtle moving shadow under the ball on the table plane.
  const shadowScale = clamp(1 - (TABLE_Y - 6 - match.ballY) / 60, 0.2, 1)
  ctx.fillStyle = 'rgba(10, 29, 58, 0.35)'
  ctx.fillRect(match.ballX - 3 * shadowScale, 106, 6 * shadowScale, 2)

  // Ball trail
  const r = match.rally
  if (r) {
    const p = clamp(r.t / r.duration, 0, 1)
    for (let i = 1; i <= 3; i++) {
      const tp = clamp(p - i * 0.03, 0, 1)
      const tx = r.fromX + (r.toX - r.fromX) * tp
      const baseArc = Math.sin(tp * Math.PI) * r.arc
      let ty = TABLE_Y - 6 - baseArc
      const bounceStart = 0.58
      if (tp > bounceStart) {
        const bp = (tp - bounceStart) / (1 - bounceStart)
        const bounce = Math.sin(bp * Math.PI) * (10 * r.bounce)
        ty += (1 - Math.cos(bp * Math.PI)) * 8 - bounce
      }
      ctx.fillStyle = `rgba(242, 212, 111, ${0.22 - i * 0.05})`
      ctx.fillRect(Math.round(tx), Math.round(ty), 2, 2)
    }
  }

  // Ball (golden)
  const bx = Math.round(match.ballX)
  const by = Math.round(match.ballY)
  ctx.fillStyle = '#8a5a10'
  ctx.beginPath()
  ctx.arc(bx, by, 3.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f2d46f'
  ctx.beginPath()
  ctx.arc(bx, by, 2.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fff6bf'
  ctx.fillRect(bx - 1, by - 1, 1, 1)

  // Paddles (pixel, angular, no white handle)
  const drawPaddle = (x: number, y: number, facing: 1 | -1) => {
    const px = Math.round(x)
    const py = Math.round(y)
    ctx.fillStyle = '#163d6a'
    // handle (blue)
    ctx.fillRect(px - 1, py + 4, 3, 8)
    ctx.fillRect(px - 2, py + 10, 5, 2)
    // blade (angular/pixelated)
    ctx.fillStyle = '#1f5a9a'
    ctx.fillRect(px - 5, py - 7, 10, 10)
    ctx.fillRect(px - 4, py - 8, 8, 12)
    ctx.fillStyle = '#3f86cc'
    ctx.fillRect(px - 4, py - 6, 8, 8)
    // face highlight / edge
    ctx.fillStyle = '#7cb8f0'
    ctx.fillRect(px - 4 + (facing === 1 ? 5 : 0), py - 6, 3, 8)
    ctx.fillRect(px - 3, py - 7, 6, 1)
  }
  drawPaddle(match.leftX, match.leftY, 1)
  drawPaddle(match.rightX, match.rightY, -1)

  drawNet(ctx)

  ctx.restore()
}

function frame(ts: number) {
  if (!running) return
  if (!last) last = ts
  const dt = Math.min(0.033, (ts - last) / 1000)
  last = ts
  update(dt)
  draw()
  raf = window.requestAnimationFrame(frame)
}

function start() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  resize()
  if (reduce.matches) {
    draw()
    // draw once more when bg loads
    bgImg.onload = () => {
      draw()
    }
    return
  }
  running = true
  last = 0
  bgImg.onload = () => {
    if (!running) draw()
  }
  raf = window.requestAnimationFrame(frame)
}

function stop() {
  running = false
  if (raf) window.cancelAnimationFrame(raf)
  raf = 0
}

function handleVisibility() {
  if (document.hidden) {
    stop()
  } else if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (!running) {
      running = true
      last = 0
      raf = window.requestAnimationFrame(frame)
    }
  }
}

onMounted(() => {
  resetMatch()
  start()
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', handleVisibility)
})

onBeforeUnmount(() => {
  stop()
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', handleVisibility)
})
</script>

<template>
  <div class="home-bg" aria-hidden="true">
    <canvas ref="canvas" class="home-bg__match"></canvas>
    <div class="home-bg__scanlines"></div>
  </div>
  <div class="home-bg__vignette" aria-hidden="true"></div>
</template>

<style scoped>
.home-bg {
  position: absolute;
  inset: -28px;
  z-index: 0;
  background: var(--color-background);
  filter: blur(10px) saturate(0.85) brightness(0.66);
  transform: scale(1.08);
  overflow: hidden;
}

.home-bg__match {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.home-bg__scanlines {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    to bottom,
    rgba(10, 29, 58, 0) 0px,
    rgba(10, 29, 58, 0) 3px,
    rgba(10, 29, 58, 0.18) 3px,
    rgba(10, 29, 58, 0.18) 4px
  );
  mix-blend-mode: multiply;
}

.home-bg__vignette {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    radial-gradient(ellipse 85% 70% at 50% 40%, rgba(124, 184, 240, 0.08), transparent 60%),
    radial-gradient(ellipse 120% 100% at 50% 50%, transparent 30%, rgba(6, 22, 45, 0.72) 100%),
    linear-gradient(to bottom, rgba(10, 29, 58, 0.45), rgba(10, 29, 58, 0.15) 35%, rgba(10, 29, 58, 0.6));
}
</style>
