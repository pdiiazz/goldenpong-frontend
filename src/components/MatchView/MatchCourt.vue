<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ServerSide } from '@/stores/matchSession'
import { playPaddleHit, playServe, playTableBounce } from '@/utils/matchAudio'

const props = defineProps<{
  currentServer: ServerSide
  paused: boolean
  finished: boolean
  muted: boolean
  showRulesIntro: boolean
  callout: { text: string; tone: 'p1' | 'p2' | 'gold' } | null
}>()

const emit = defineEmits<{
  (e: 'point', scorer: 1 | 2): void
  (e: 'serve-launched'): void
}>()

// Logical scene on a pixel grid (multiples of 8px for Minecraft-style textures).
const TABLE_W = 1000
const TABLE_H = 560
const FLOOR_X = 76
const FLOOR_Y = 48
const SCENE_W = TABLE_W + FLOOR_X * 2 // 1152
const SCENE_H = TABLE_H + FLOOR_Y * 2 // 656

// More demanding court parameters than the reference HTML.
const PADDLE_H = 92 // ~16.4% of table height
const PADDLE_SPEED = 530
const P1_HIT_X = 24
const P2_HIT_X = TABLE_W - 24
const SCORE_OUT_MARGIN = 22
const SIDE_EDGE_MARGIN = 22

const SERVE_VX = 460
const MAX_VX = 1020
const RALLY_ACCEL = 1.055
const BOUNCE_PROGRESS = 0.72

interface BallState {
  x: number
  y: number
  vx: number
  vy: number
  sx: number
  ex: number
  bounced: boolean
}

interface BounceRing {
  x: number
  y: number
  age: number
  duration: number
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  age: number
  life: number
}

interface TrailPoint {
  x: number
  y: number
  z: number
  age: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let staticSceneCanvas: HTMLCanvasElement | null = null

const keys: Record<string, boolean> = {}

let leftY = (TABLE_H - PADDLE_H) / 2
let rightY = (TABLE_H - PADDLE_H) / 2
let leftVel = 0
let rightVel = 0
let leftRecoil = 0
let rightRecoil = 0

let serving = true
let armed = false
let idleClock = 0

let ball: BallState = {
  x: P1_HIT_X + 26,
  y: TABLE_H / 2,
  vx: 0,
  vy: 0,
  sx: P1_HIT_X + 26,
  ex: P2_HIT_X,
  bounced: false,
}

let bounceRing: BounceRing | null = null
let particles: Particle[] = []
let trail: TrailPoint[] = []

let rafId = 0
let lastTimestamp = 0
let prefersReducedMotion = false

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function hash2d(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = (n ^ (n >>> 13)) * 1274126177
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}

function clearPressedKeys(): void {
  for (const key of Object.keys(keys)) {
    keys[key] = false
  }
}

const SERVE_CORNER_OFFSET = 16

function getServeCornerY(server: ServerSide): number {
  // Official serve from each player's right corner:
  // P1 (left) serves from bottom-left; P2 (right) serves from top-right.
  return server === 1 ? TABLE_H - PADDLE_H - SERVE_CORNER_OFFSET : SERVE_CORNER_OFFSET
}

function prepareServe(server: ServerSide, centerPaddles = false): void {
  if (centerPaddles) {
    leftY = (TABLE_H - PADDLE_H) / 2
    rightY = (TABLE_H - PADDLE_H) / 2
    leftVel = 0
    rightVel = 0
    leftRecoil = 0
    rightRecoil = 0
  }

  // Always position the server's paddle in their serve corner.
  const cornerY = getServeCornerY(server)
  if (server === 1) {
    leftY = cornerY
    leftVel = 0
  } else {
    rightY = cornerY
    rightVel = 0
  }

  serving = true
  armed = false
  trail = []

  const bx = server === 1 ? P1_HIT_X + 26 : P2_HIT_X - 26
  const by = cornerY + PADDLE_H / 2
  const ex = server === 1 ? P2_HIT_X : P1_HIT_X

  ball = {
    x: bx,
    y: by,
    vx: 0,
    vy: 0,
    sx: bx,
    ex,
    bounced: false,
  }
}

function resetCourt(): void {
  bounceRing = null
  particles = []
  trail = []
  clearPressedKeys()
  prepareServe(props.currentServer, true)
}

defineExpose({
  resetCourt,
  clearPressedKeys,
})

const EDGE_TRAP_ZONE = 64

function computeSafeVy(fromX: number, fromY: number, dir: 1 | -1, speedX: number, desiredVy: number): number {
  const endScoreX = dir === 1 ? TABLE_W + SCORE_OUT_MARGIN : -SCORE_OUT_MARGIN
  const travelTime = Math.max(0.05, Math.abs(endScoreX - fromX) / speedX)
  const minVy = (SIDE_EDGE_MARGIN - fromY) / travelTime
  const maxVy = (TABLE_H - SIDE_EDGE_MARGIN - fromY) / travelTime
  const clampedVy = clamp(desiredVy, minVy, maxVy)
  const projectedEndY = fromY + clampedVy * travelTime

  // If the ball leaves close to the top or bottom sideline and would hug
  // that same edge, automatically deflect it inward toward the table.
  const topTrapLimit = SIDE_EDGE_MARGIN + EDGE_TRAP_ZONE
  const bottomTrapLimit = TABLE_H - SIDE_EDGE_MARGIN - EDGE_TRAP_ZONE

  if (fromY <= topTrapLimit && projectedEndY <= topTrapLimit) {
    const inwardDelta = 110 + Math.random() * 90
    return clamp(inwardDelta / travelTime, minVy, maxVy)
  }

  if (fromY >= bottomTrapLimit && projectedEndY >= bottomTrapLimit) {
    const inwardDelta = 110 + Math.random() * 90
    return clamp(-inwardDelta / travelTime, minVy, maxVy)
  }

  return clampedVy
}

function spawnParticles(x: number, y: number, colors: readonly string[], count: number, dirBiasX = 0): void {
  if (prefersReducedMotion) return
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 70 + Math.random() * 170
    const color = colors[i % colors.length] ?? '#f6da7a'
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed + dirBiasX * (55 + Math.random() * 80),
      vy: Math.sin(angle) * speed,
      size: Math.random() < 0.55 ? 4 : 6,
      color,
      age: 0,
      life: 0.24 + Math.random() * 0.18,
    })
  }
}

function ballProgress(): number {
  const span = Math.abs(ball.ex - ball.sx)
  if (span < 1) return 0
  return clamp(Math.abs(ball.x - ball.sx) / span, 0, 1)
}

function ballHeightZ(): number {
  if (serving) {
    return 14 + Math.sin(idleClock * 5.2) * 2.5
  }
  const p = ballProgress()
  if (p < BOUNCE_PROGRESS) {
    const u = p / BOUNCE_PROGRESS
    return 14 * (1 - u) + 38 * 4 * u * (1 - u)
  }
  const q = (p - BOUNCE_PROGRESS) / (1 - BOUNCE_PROGRESS)
  return 22 * 4 * q * (1 - q) + 14 * q
}

function handlePaddleBounce(paddleY: number, paddleVelocity: number, dir: 1 | -1): void {
  const centerY = paddleY + PADDLE_H / 2
  const rel = clamp((ball.y - centerY) / (PADDLE_H / 2), -1, 1)
  const nextVx = Math.min(Math.abs(ball.vx) * RALLY_ACCEL, MAX_VX)
  const desiredVy = rel * nextVx * 0.56 + paddleVelocity * 0.16
  const safeVy = computeSafeVy(ball.x, ball.y, dir, nextVx, desiredVy)

  ball.x = dir === 1 ? P1_HIT_X + 6 : P2_HIT_X - 6
  ball.vx = nextVx * dir
  ball.vy = safeVy
  ball.sx = ball.x
  ball.ex = dir === 1 ? P2_HIT_X : P1_HIT_X
  ball.bounced = false

  if (dir === 1) {
    leftRecoil = 1
    spawnParticles(ball.x, ball.y, ['#7ccbff', '#4fa8e8', '#f6da7a', '#fff6bf'], 9, 1)
  } else {
    rightRecoil = 1
    spawnParticles(ball.x, ball.y, ['#ff8f8f', '#e84c4c', '#f6da7a', '#fff6bf'], 9, -1)
  }

  const speedFactor = (nextVx - SERVE_VX) / (MAX_VX - SERVE_VX)
  playPaddleHit(props.muted, speedFactor)
}

function stepPhysics(dt: number): void {
  idleClock += dt

  // Update effects even while waiting for a serve.
  leftRecoil = Math.max(0, leftRecoil - dt * 8.5)
  rightRecoil = Math.max(0, rightRecoil - dt * 8.5)

  if (bounceRing) {
    bounceRing.age += dt
    if (bounceRing.age >= bounceRing.duration) {
      bounceRing = null
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    if (!p) continue
    p.age += dt
    if (p.age >= p.life) {
      particles.splice(i, 1)
      continue
    }
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vx *= 1 - Math.min(0.9, dt * 4.5)
    p.vy *= 1 - Math.min(0.9, dt * 4.5)
  }

  for (let i = trail.length - 1; i >= 0; i--) {
    const tp = trail[i]
    if (!tp) continue
    tp.age += dt
    if (tp.age > 0.14) {
      trail.splice(i, 1)
    }
  }

  if (props.paused || props.finished) return

  // Paddle movement (while waiting to serve, the server's paddle stays in its corner).
  const leftUp = Boolean(keys['w'])
  const leftDown = Boolean(keys['s'])
  const rightUp = Boolean(keys['arrowup'])
  const rightDown = Boolean(keys['arrowdown'])

  const prevLeftY = leftY
  const prevRightY = rightY

  const lockLeftForServe = serving && props.currentServer === 1
  const lockRightForServe = serving && props.currentServer === -1

  if (!lockLeftForServe) {
    if (leftUp && !leftDown) leftY -= PADDLE_SPEED * dt
    if (leftDown && !leftUp) leftY += PADDLE_SPEED * dt
  }
  if (!lockRightForServe) {
    if (rightUp && !rightDown) rightY -= PADDLE_SPEED * dt
    if (rightDown && !rightUp) rightY += PADDLE_SPEED * dt
  }

  leftY = clamp(leftY, 0, TABLE_H - PADDLE_H)
  rightY = clamp(rightY, 0, TABLE_H - PADDLE_H)

  leftVel = dt > 0 ? (leftY - prevLeftY) / dt : 0
  rightVel = dt > 0 ? (rightY - prevRightY) / dt : 0

  // Serve phase: the ball waits in the server's corner and launches diagonally on key press.
  if (serving) {
    const dir = props.currentServer
    const cornerY = getServeCornerY(dir)
    if (dir === 1) leftY = cornerY
    else rightY = cornerY

    ball.x = dir === 1 ? P1_HIT_X + 26 : P2_HIT_X - 26
    ball.y = cornerY + PADDLE_H / 2
    ball.sx = ball.x
    ball.ex = dir === 1 ? P2_HIT_X : P1_HIT_X

    const srvUp = dir === 1 ? leftUp : rightUp
    const srvDown = dir === 1 ? leftDown : rightDown

    if (!srvUp && !srvDown) {
      armed = true
    }

    if (armed && (srvUp || srvDown)) {
      // Diagonal serve toward the opponent's opposite quadrant.
      const endScoreX = dir === 1 ? TABLE_W + SCORE_OUT_MARGIN : -SCORE_OUT_MARGIN
      const travelTime = Math.max(0.05, Math.abs(endScoreX - ball.x) / SERVE_VX)
      const targetY =
        dir === 1
          ? srvUp
            ? 65 + Math.random() * 95
            : 145 + Math.random() * 105
          : srvDown
            ? TABLE_H - (65 + Math.random() * 95)
            : TABLE_H - (145 + Math.random() * 105)
      const desiredVy = (targetY - ball.y) / travelTime

      ball.vx = SERVE_VX * dir
      ball.vy = computeSafeVy(ball.x, ball.y, dir, SERVE_VX, desiredVy)
      ball.bounced = false
      serving = false
      if (dir === 1) leftRecoil = 0.85
      else rightRecoil = 0.85
      spawnParticles(ball.x, ball.y, ['#f6da7a', '#fff6bf'], 6, dir)
      playServe(props.muted)
      emit('serve-launched')
    }
    return
  }

  // Ball movement during the rally.
  const prevX = ball.x
  ball.x += ball.vx * dt
  ball.y = clamp(ball.y + ball.vy * dt, SIDE_EDGE_MARGIN, TABLE_H - SIDE_EDGE_MARGIN)

  if (!prefersReducedMotion) {
    trail.push({ x: ball.x, y: ball.y, z: ballHeightZ(), age: 0 })
    if (trail.length > 7) {
      trail.shift()
    }
  }

  // Bounce on the opponent's side of the table at 72% of travel.
  if (!ball.bounced && ballProgress() >= BOUNCE_PROGRESS) {
    ball.bounced = true
    bounceRing = { x: ball.x, y: ball.y, age: 0, duration: 0.34 }
    spawnParticles(ball.x, ball.y, ['#eaf6ff', '#f6da7a'], 5, 0)
    playTableBounce(props.muted)
  }

  // Paddle collision (continuous crossing check to prevent tunneling at high speed).
  const hitMargin = 10
  const hitsLeft = ball.y >= leftY - hitMargin && ball.y <= leftY + PADDLE_H + hitMargin
  const hitsRight = ball.y >= rightY - hitMargin && ball.y <= rightY + PADDLE_H + hitMargin

  if (ball.vx < 0 && prevX >= P1_HIT_X - 6 && ball.x <= P1_HIT_X + 10 && hitsLeft) {
    handlePaddleBounce(leftY, leftVel, 1)
    return
  }

  if (ball.vx > 0 && prevX <= P2_HIT_X + 6 && ball.x >= P2_HIT_X - 10 && hitsRight) {
    handlePaddleBounce(rightY, rightVel, -1)
    return
  }

  // Score a point when the ball passes the baseline.
  if (ball.x < -SCORE_OUT_MARGIN) {
    emit('point', 2)
    prepareServe(props.currentServer, false)
  } else if (ball.x > TABLE_W + SCORE_OUT_MARGIN) {
    emit('point', 1)
    prepareServe(props.currentServer, false)
  }
}

// Generates the static layer once: Minecraft-style light wood plank floor + pixel-art blue table.
function buildStaticSceneCanvas(): HTMLCanvasElement {
  const off = document.createElement('canvas')
  off.width = SCENE_W
  off.height = SCENE_H
  const ctx = off.getContext('2d')
  if (!ctx) return off

  ctx.imageSmoothingEnabled = false

  // 1) Pixelated light wood floor (Minecraft oak/birch plank style).
  const T = 8 // 8x8 px per Minecraft texel
  const cols = Math.ceil(SCENE_W / T)
  const rows = Math.ceil(SCENE_H / T)
  const plankRows = 4 // 32px tall per plank
  const plankCols = 16 // 128px wide per plank

  const woodMidPalette = ['#e3cea0', '#dcc493', '#e8d5aa', '#d7bc87'] as const

  for (let ty = 0; ty < rows; ty++) {
    const plankRowIndex = Math.floor(ty / plankRows)
    const rowInPlank = ty % plankRows
    const colOffset = (plankRowIndex % 2) * (plankCols / 2)

    for (let tx = 0; tx < cols; tx++) {
      const shiftedX = tx + colOffset
      const plankColIndex = Math.floor(shiftedX / plankCols)
      const colInPlank = shiftedX % plankCols

      const plankSeed = hash2d(plankColIndex + 17, plankRowIndex + 31)
      const texNoise = hash2d(tx + 3, ty + 9)

      let color: string

      if (rowInPlank === plankRows - 1) {
        // Bottom horizontal groove of the plank.
        color = texNoise < 0.35 ? '#ad8c57' : '#bb9b64'
      } else if (colInPlank === 0) {
        // Vertical seam between planks.
        color = rowInPlank === 0 ? '#be9e68' : '#a88651'
      } else if (rowInPlank === 0) {
        // Highlighted top bevel of the plank.
        color = texNoise < 0.25 ? '#f5e7c3' : '#eedeb6'
      } else {
        // Plank body with subtle pixelated grain.
        const baseIdx = Math.floor(plankSeed * woodMidPalette.length) % woodMidPalette.length
        color = woodMidPalette[baseIdx] ?? '#e3cea0'
        if (texNoise < 0.12) {
          color = '#cda971'
        } else if (texNoise > 0.86) {
          color = '#f0e1b9'
        } else if (colInPlank === 1 && rowInPlank === 1) {
          color = '#ebd9ae'
        }
      }

      ctx.fillStyle = color
      ctx.fillRect(tx * T, ty * T, T, T)
    }
  }

  // Subtle dark wood perimeter trim (room border).
  ctx.fillStyle = '#6f502b'
  ctx.fillRect(0, 0, SCENE_W, 8)
  ctx.fillRect(0, SCENE_H - 8, SCENE_W, 8)
  ctx.fillRect(0, 0, 8, SCENE_H)
  ctx.fillRect(SCENE_W - 8, 0, 8, SCENE_H)

  ctx.fillStyle = '#8c673a'
  ctx.fillRect(8, 8, SCENE_W - 16, 4)
  ctx.fillRect(8, 8, 4, SCENE_H - 16)

  // 2) Pixelated shadow cast by the table onto the wooden floor.
  ctx.fillStyle = 'rgba(54, 34, 14, 0.38)'
  ctx.fillRect(FLOOR_X + 12, FLOOR_Y + 14, TABLE_W + 4, TABLE_H + 4)
  ctx.fillStyle = 'rgba(54, 34, 14, 0.22)'
  ctx.fillRect(FLOOR_X + 18, FLOOR_Y + 20, TABLE_W + 4, TABLE_H + 4)

  // 3) Outer table border (dark blue pixel frame).
  ctx.fillStyle = '#08172e'
  ctx.fillRect(FLOOR_X - 8, FLOOR_Y - 8, TABLE_W + 16, TABLE_H + 16)
  ctx.fillStyle = '#143866'
  ctx.fillRect(FLOOR_X - 4, FLOOR_Y - 4, TABLE_W + 8, TABLE_H + 8)

  // 4) Pixel-art blue table surface with subtle block texture.
  const tableCols = Math.ceil(TABLE_W / T)
  const tableRows = Math.ceil(TABLE_H / T)
  const tablePalette = ['#1b5696', '#1d5b9e', '#19518e', '#2060a6'] as const

  for (let ty = 0; ty < tableRows; ty++) {
    for (let tx = 0; tx < tableCols; tx++) {
      const n = hash2d(tx + 101, ty + 211)
      const checker = (tx + ty) % 2 === 0 ? 0 : 1
      const idx = n < 0.16 ? 2 : n > 0.86 ? 3 : checker
      ctx.fillStyle = tablePalette[idx] ?? '#1b5696'
      ctx.fillRect(FLOOR_X + tx * T, FLOOR_Y + ty * T, T, T)
    }
  }

  // Subtle inner top and bottom table bevel.
  ctx.fillStyle = 'rgba(199, 230, 255, 0.12)'
  ctx.fillRect(FLOOR_X, FLOOR_Y, TABLE_W, 4)
  ctx.fillStyle = 'rgba(6, 22, 45, 0.22)'
  ctx.fillRect(FLOOR_X, FLOOR_Y + TABLE_H - 4, TABLE_W, 4)

  // 5) Official pixelated white court lines.
  const lineInset = 10
  ctx.fillStyle = '#eaf6ff'
  // Top and bottom
  ctx.fillRect(FLOOR_X + lineInset, FLOOR_Y + lineInset, TABLE_W - lineInset * 2, 6)
  ctx.fillRect(FLOOR_X + lineInset, FLOOR_Y + TABLE_H - lineInset - 6, TABLE_W - lineInset * 2, 6)
  // Left and right
  ctx.fillRect(FLOOR_X + lineInset, FLOOR_Y + lineInset, 6, TABLE_H - lineInset * 2)
  ctx.fillRect(FLOOR_X + TABLE_W - lineInset - 6, FLOOR_Y + lineInset, 6, TABLE_H - lineInset * 2)

  // Horizontal center line for doubles/service.
  ctx.fillStyle = 'rgba(234, 246, 255, 0.72)'
  ctx.fillRect(FLOOR_X + lineInset + 6, FLOOR_Y + TABLE_H / 2 - 2, TABLE_W - (lineInset + 6) * 2, 4)

  // 6) Pixelated net in the center of the table.
  const netX = FLOOR_X + TABLE_W / 2
  // Net shadow on the right side
  ctx.fillStyle = 'rgba(6, 20, 42, 0.34)'
  ctx.fillRect(netX + 4, FLOOR_Y - 4, 8, TABLE_H + 8)

  // Pixelated mesh (checkerboard)
  ctx.fillStyle = '#0e284c'
  ctx.fillRect(netX - 4, FLOOR_Y - 8, 8, TABLE_H + 16)
  for (let ny = FLOOR_Y - 4; ny < FLOOR_Y + TABLE_H + 4; ny += 8) {
    ctx.fillStyle = '#c8e6ff'
    ctx.fillRect(netX - 4, ny, 4, 4)
    ctx.fillStyle = '#8ebce6'
    ctx.fillRect(netX, ny + 4, 4, 4)
  }

  // White top tape of the net
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(netX - 2, FLOOR_Y - 8, 4, TABLE_H + 16)

  // Pixelated metal posts at top and bottom
  const drawNetPost = (py: number) => {
    ctx.fillStyle = '#121a26'
    ctx.fillRect(netX - 10, py, 20, 14)
    ctx.fillStyle = '#405069'
    ctx.fillRect(netX - 8, py + 2, 16, 10)
    ctx.fillStyle = '#758aa8'
    ctx.fillRect(netX - 6, py + 2, 8, 4)
  }
  drawNetPost(FLOOR_Y - 18)
  drawNetPost(FLOOR_Y + TABLE_H + 4)

  return off
}

function drawPixelPaddle(
  ctx: CanvasRenderingContext2D,
  side: 1 | 2,
  topY: number,
  recoil: number,
): void {
  const isLeft = side === 1
  const kick = Math.round(recoil * 8) * (isLeft ? 1 : -1)
  const edgeX = FLOOR_X + (isLeft ? P1_HIT_X : P2_HIT_X) + kick
  const cy = Math.round((FLOOR_Y + topY + PADDLE_H / 2) / 4) * 4
  const P = 4

  // Player colors (P1 blue, P2 red) matching PlayView.
  const palette = isLeft
    ? {
        outline: '#081b36',
        dark: '#1d5fa8',
        main: '#4fa8e8',
        light: '#8dd2ff',
        dot: '#2877c7',
      }
    : {
        outline: '#360909',
        dark: '#9e2222',
        main: '#e84c4c',
        light: '#ff9090',
        dot: '#bf2c2c',
      }

  // Shadow cast by the paddle.
  ctx.fillStyle = 'rgba(10, 18, 32, 0.34)'
  const bladeX = isLeft ? edgeX - 28 : edgeX - 4
  ctx.fillRect(bladeX + 4, cy - 42, 32, 88)

  // Pixel-art wooden handle extending toward the outer floor.
  const handleStartX = isLeft ? bladeX - 24 : bladeX + 32
  ctx.fillStyle = '#38220d'
  ctx.fillRect(handleStartX - P, cy - 12, 28 + P, 24)
  ctx.fillStyle = '#b98345'
  ctx.fillRect(handleStartX, cy - 8, 24, 16)
  ctx.fillStyle = '#e6be82'
  ctx.fillRect(handleStartX, cy - 8, 24, 4)
  ctx.fillStyle = '#8c5d2a'
  ctx.fillRect(handleStartX, cy + 4, 24, 4)
  // Slightly wider pommel at the end of the handle
  const pommelX = isLeft ? handleStartX - P : handleStartX + 20
  ctx.fillStyle = '#38220d'
  ctx.fillRect(pommelX - (isLeft ? P : 0), cy - 16, 12, 32)
  ctx.fillStyle = '#d3a163'
  ctx.fillRect(pommelX + (isLeft ? 0 : 0), cy - 12, 8, 24)

  // Pixelated paddle blade (stepped rounded silhouette, exact ~92px height = hitbox).
  const bx = bladeX
  const by = cy - 46

  // Dark outline
  ctx.fillStyle = palette.outline
  ctx.fillRect(bx + P, by, 32 - P * 2, 92)
  ctx.fillRect(bx, by + P * 2, 32, 92 - P * 4)

  // Inner wood edge/rim
  ctx.fillStyle = palette.dark
  ctx.fillRect(bx + P, by + P, 32 - P * 2, 92 - P * 2)

  // Main rubber face
  ctx.fillStyle = palette.main
  ctx.fillRect(bx + P, by + P * 2, 32 - P * 2, 92 - P * 4)
  ctx.fillRect(bx + P * 2, by + P, 32 - P * 4, 92 - P * 2)

  // Highlighted striking edge facing the opponent
  ctx.fillStyle = palette.light
  const strikeX = isLeft ? bx + 32 - P * 2 : bx + P
  ctx.fillRect(strikeX, by + P * 2, P, 92 - P * 4)
  ctx.fillRect(bx + P * 2, by + P, 32 - P * 4, P)

  // Subtle rubber dimple dot texture
  ctx.fillStyle = palette.dot
  for (let gx = bx + P * 2; gx <= bx + 32 - P * 3; gx += P * 2) {
    for (let gy = by + P * 3; gy <= by + 92 - P * 4; gy += P * 3) {
      ctx.fillRect(gx, gy, P, P)
    }
  }
}

function drawGoldenPixelBall(ctx: CanvasRenderingContext2D): void {
  const bx = Math.round(FLOOR_X + ball.x)
  const by = Math.round(FLOOR_Y + ball.y)
  const z = ballHeightZ()

  // Pixelated golden trail during the rally.
  for (let i = 0; i < trail.length; i++) {
    const tp = trail[i]
    if (!tp) continue
    const alpha = Math.max(0, (1 - tp.age / 0.14) * 0.32)
    const size = i > trail.length - 3 ? 6 : 4
    ctx.fillStyle = `rgba(246, 218, 122, ${alpha.toFixed(2)})`
    ctx.fillRect(
      Math.round(FLOOR_X + tp.x - size / 2),
      Math.round(FLOOR_Y + tp.y - tp.z * 0.72 - size / 2),
      size,
      size,
    )
  }

  // Ball shadow on the table.
  const shadowW = Math.round(16 + z * 0.08)
  const shadowH = Math.round(8 + z * 0.04)
  ctx.fillStyle = 'rgba(6, 20, 42, 0.34)'
  ctx.fillRect(Math.round(bx - shadowW / 2), Math.round(by + 3 - shadowH / 2), shadowW, shadowH)
  ctx.fillStyle = 'rgba(6, 20, 42, 0.2)'
  ctx.fillRect(Math.round(bx - shadowW / 2 - 2), Math.round(by + 3 - shadowH / 2 + 2), shadowW + 4, shadowH - 4)

  // Expanding pixel ring at the bounce point.
  if (bounceRing) {
    const t = bounceRing.age / bounceRing.duration
    const alpha = Math.max(0, 1 - t)
    const rw = Math.round(14 + t * 34)
    const rh = Math.round(8 + t * 18)
    const rx = Math.round(FLOOR_X + bounceRing.x)
    const ry = Math.round(FLOOR_Y + bounceRing.y)
    ctx.strokeStyle = `rgba(255, 244, 168, ${(alpha * 0.85).toFixed(2)})`
    ctx.lineWidth = 3
    ctx.strokeRect(Math.round(rx - rw / 2), Math.round(ry - rh / 2), rw, rh)
  }

  // Pixel-art golden ball elevated by z.
  const drawY = Math.round(by - z * 0.72)
  const r = Math.round(8 + z * 0.08) // ~8..12 px
  const p = 2

  // Dark gold outline
  ctx.fillStyle = '#754808'
  ctx.fillRect(bx - r, drawY - r + p, r * 2, r * 2 - p * 2)
  ctx.fillRect(bx - r + p, drawY - r, r * 2 - p * 2, r * 2)

  // Warm bottom shading
  ctx.fillStyle = '#d49a24'
  ctx.fillRect(bx - r + p, drawY - r + p, r * 2 - p * 2, r * 2 - p * 2)

  // Main gold body
  ctx.fillStyle = '#f6da7a'
  ctx.fillRect(bx - r + p, drawY - r + p, r * 2 - p * 3, r * 2 - p * 3)

  // Top-left pixel specular highlight
  ctx.fillStyle = '#fff9d9'
  ctx.fillRect(bx - r + p * 2, drawY - r + p * 2, p * 2, p * 2)
}

function drawParticles(ctx: CanvasRenderingContext2D): void {
  for (const p of particles) {
    const alpha = Math.max(0, 1 - p.age / p.life)
    ctx.globalAlpha = alpha
    ctx.fillStyle = p.color
    ctx.fillRect(Math.round(FLOOR_X + p.x - p.size / 2), Math.round(FLOOR_Y + p.y - p.size / 2), p.size, p.size)
  }
  ctx.globalAlpha = 1
}

function render(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.imageSmoothingEnabled = false
  if (!staticSceneCanvas) {
    staticSceneCanvas = buildStaticSceneCanvas()
  }

  ctx.drawImage(staticSceneCanvas, 0, 0)
  drawPixelPaddle(ctx, 1, leftY, leftRecoil)
  drawPixelPaddle(ctx, 2, rightY, rightRecoil)
  drawGoldenPixelBall(ctx)
  drawParticles(ctx)
}

function loop(ts: number): void {
  if (!lastTimestamp) lastTimestamp = ts
  const dt = Math.min(0.033, Math.max(0, (ts - lastTimestamp) / 1000))
  lastTimestamp = ts

  stepPhysics(dt)
  render()
  rafId = window.requestAnimationFrame(loop)
}

function handleKeyDown(event: KeyboardEvent): void {
  const key = event.key.toLowerCase()
  if (key === 'arrowup' || key === 'arrowdown') {
    event.preventDefault()
  }
  if (props.paused || props.finished) return
  if (key === 'w' || key === 's' || key === 'arrowup' || key === 'arrowdown') {
    keys[key] = true
  }
}

function handleKeyUp(event: KeyboardEvent): void {
  const key = event.key.toLowerCase()
  if (key === 'w' || key === 's' || key === 'arrowup' || key === 'arrowdown') {
    keys[key] = false
  }
}

watch(
  () => props.paused,
  (isPaused) => {
    if (isPaused) {
      clearPressedKeys()
    } else {
      lastTimestamp = 0
    }
  },
)

watch(
  () => props.finished,
  (isFinished) => {
    if (isFinished) {
      clearPressedKeys()
    }
  },
)

watch(
  () => props.currentServer,
  (nextServer) => {
    if (serving) {
      prepareServe(nextServer, false)
    }
  },
)

onMounted(() => {
  prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  staticSceneCanvas = buildStaticSceneCanvas()
  prepareServe(props.currentServer, true)
  render()

  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
  lastTimestamp = 0
  rafId = window.requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  if (rafId) window.cancelAnimationFrame(rafId)
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
})
</script>

<template>
  <div class="court-stage">
    <div class="court-frame">
      <canvas
        ref="canvasRef"
        class="court-canvas"
        :width="SCENE_W"
        :height="SCENE_H"
        aria-label="Golden Pong table tennis court"
      ></canvas>

      <Transition name="callout">
        <div
          v-if="showRulesIntro && !paused && !finished"
          class="court-rules"
          role="status"
          aria-live="polite"
        >
          <p class="court-rules__title">Before You Start</p>
          <ul class="court-rules__list">
            <li>First to <strong>11 points</strong>, win by <strong>2</strong>.</li>
            <li><strong>2 serves</strong> per player (alternating every point from 10-10) from the corner.</li>
            <li>P1: <strong>W / S</strong> · P2: <strong>↑ / ↓</strong> · Pause: <strong>Space</strong></li>
          </ul>
          <p class="court-rules__hint">Move your paddle to serve and start</p>
        </div>
      </Transition>

      <Transition name="callout">
        <div
          v-if="callout && !paused && !finished"
          class="court-callout"
          :class="`court-callout--${callout.tone}`"
          role="status"
          aria-live="polite"
        >
          {{ callout.text }}
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.court-stage {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 0;
  padding: 6px 14px 12px;
  container-type: size;
}

.court-frame {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: min(calc(100cqw - 28px), calc((100cqh - 18px) * 1152 / 656));
  aspect-ratio: 1152 / 656;
  border: 4px solid #3a2410;
  box-shadow:
    inset 0 0 0 2px #9c7442,
    0 8px 0 var(--color-shadow),
    0 16px 36px rgba(0, 0, 0, 0.52);
  background: #d7bc87;
}

.court-canvas {
  display: block;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.court-rules {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  max-width: min(520px, 84%);
  padding: 16px 24px;
  font-family: var(--font-minecraft);
  text-align: center;
  pointer-events: none;
  color: var(--color-text);
  background: rgba(8, 23, 46, 0.9);
  border: 3px solid var(--gold);
  box-shadow:
    inset 2px 2px 0 rgba(124, 184, 240, 0.18),
    0 6px 0 var(--color-shadow),
    0 12px 28px rgba(0, 0, 0, 0.48);
}

.court-rules__title {
  font-size: clamp(18px, 2vw, 23px);
  color: var(--gold-title);
  text-shadow: var(--text-shadow-pixel);
}

.court-rules__list {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 0;
  list-style: none;
  font-size: clamp(14px, 1.4vw, 17px);
  line-height: 1.35;
}

.court-rules__list strong {
  color: var(--gold-title);
}

.court-rules__hint {
  margin-top: 2px;
  font-size: clamp(13px, 1.25vw, 15px);
  color: var(--color-text-muted);
}

.court-callout {
  position: absolute;
  top: 16%;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
  padding: 8px 20px;
  font-family: var(--font-minecraft);
  font-size: clamp(18px, 2.2vw, 28px);
  line-height: 1.2;
  letter-spacing: 0.04em;
  white-space: nowrap;
  pointer-events: none;
  color: #ffffff;
  background: rgba(8, 23, 46, 0.92);
  border: 3px solid var(--gold);
  box-shadow:
    0 5px 0 var(--color-shadow),
    0 10px 22px rgba(0, 0, 0, 0.45);
  text-shadow: var(--text-shadow-pixel);
}

.court-callout--p1 {
  color: #cfeaff;
  border-color: #4fa8e8;
}

.court-callout--p2 {
  color: #ffd9d9;
  border-color: #e84c4c;
}

.court-callout--gold {
  color: var(--gold-title);
  border-color: var(--gold);
}

.callout-enter-active,
.callout-leave-active {
  transition:
    opacity 0.16s ease,
    transform 0.16s ease;
}

.callout-enter-from,
.callout-leave-to {
  opacity: 0;
  transform: translate(-50%, -8px) scale(0.95);
}

@media (prefers-reduced-motion: reduce) {
  .callout-enter-active,
  .callout-leave-active {
    transition: none;
  }
}
</style>
