<script setup lang="ts">
import { computed } from 'vue'
import type { StandingsKind } from '@/api'
import PlayerHead from '@/components/PlayView/PlayerHead.vue'
import type { RankingEntry } from './types'

const props = defineProps<{
  entries: RankingEntry[]
  mode: StandingsKind
}>()

const tiers = ['gold', 'silver', 'bronze'] as const
type PodiumTier = (typeof tiers)[number]

const podiumItems = computed(() =>
  props.entries.slice(0, 3).map((entry, index) => ({
    entry,
    tier: tiers[index] ?? ('bronze' as PodiumTier),
    avatarSize: index === 0 ? 64 : index === 1 ? 54 : 48,
  })),
)

const primaryUnit = computed(() => (props.mode === 'points' ? 'pts' : 'W'))
</script>

<template>
  <section class="podium" aria-label="Top 3 Podium">
    <article
      v-for="item in podiumItems"
      :key="`${item.tier}-${item.entry.position}-${item.entry.name}`"
      class="podium__slot"
      :class="`podium__slot--${item.tier}`"
    >
      <div class="podium__card">
        <div class="podium__emblem" aria-hidden="true">
          <!-- Pixel crown for 1st place -->
          <svg v-if="item.tier === 'gold'" viewBox="0 0 16 12" class="podium__crown">
            <rect x="1" y="2" width="2" height="6" fill="#f6da7a" />
            <rect x="7" y="1" width="2" height="7" fill="#fff4a8" />
            <rect x="13" y="2" width="2" height="6" fill="#f6da7a" />
            <rect x="3" y="5" width="4" height="3" fill="#e6c35c" />
            <rect x="9" y="5" width="4" height="3" fill="#e6c35c" />
            <rect x="1" y="8" width="14" height="3" fill="#b8871a" />
            <rect x="3" y="8" width="2" height="2" fill="#4fa8e8" />
            <rect x="7" y="8" width="2" height="2" fill="#e84c4c" />
            <rect x="11" y="8" width="2" height="2" fill="#5ce08b" />
          </svg>

          <!-- Pixel medal for 2nd (silver) and 3rd (bronze) place -->
          <svg v-else viewBox="0 0 14 16" class="podium__medal">
            <rect x="3" y="0" width="3" height="5" fill="#2c6eb5" />
            <rect x="8" y="0" width="3" height="5" fill="#4fa8e8" />
            <rect x="5" y="3" width="4" height="3" fill="#1a4678" />
            <rect
              x="3"
              y="6"
              width="8"
              height="8"
              :fill="item.tier === 'silver' ? '#b8cde0' : '#d68b52'"
            />
            <rect
              x="2"
              y="7"
              width="10"
              height="6"
              :fill="item.tier === 'silver' ? '#dbeaf7' : '#e6a36e'"
            />
            <rect
              x="4"
              y="8"
              width="6"
              height="4"
              :fill="item.tier === 'silver' ? '#7b97b5' : '#9c5627'"
            />
            <rect
              x="5"
              y="9"
              width="4"
              height="2"
              :fill="item.tier === 'silver' ? '#f2f8ff' : '#ffd1a6'"
            />
            <rect
              x="3"
              y="14"
              width="8"
              height="2"
              :fill="item.tier === 'silver' ? '#5f7a96' : '#733b18'"
            />
          </svg>
        </div>

        <div class="podium__identity">
          <PlayerHead :name="item.entry.name" :size="item.avatarSize" />
          <h3 class="podium__name" :title="item.entry.name">{{ item.entry.name }}</h3>
        </div>

        <div class="podium__stats">
          <span class="podium__primary">
            {{ item.entry.primaryValue }}
            <span class="podium__unit">{{ primaryUnit }}</span>
          </span>
          <span
            v-if="mode === 'wins' && item.entry.secondaryValue !== undefined"
            class="podium__secondary"
          >
            {{ item.entry.secondaryValue }} L
          </span>
        </div>
      </div>

      <div class="podium__pedestal">
        <span class="podium__rank">#{{ item.entry.position }}</span>
      </div>
    </article>
  </section>
</template>

<style scoped>
.podium {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 18px;
  padding: 12px 12px 4px;
}

.podium__slot {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  max-width: 280px;
  min-width: 0;
}

.podium__slot--silver {
  order: 1;
}

.podium__slot--gold {
  order: 2;
  max-width: 310px;
}

.podium__slot--bronze {
  order: 3;
}

.podium__card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 16px 14px 14px;
  text-align: center;
  border: 3px solid var(--color-border);
  border-bottom: none;
  box-shadow:
    inset 3px 3px 0 rgba(255, 255, 255, 0.14),
    inset -3px 0 0 rgba(0, 0, 0, 0.35);
}

.podium__slot--gold .podium__card {
  padding: 20px 16px 16px;
  background: linear-gradient(180deg, rgba(184, 135, 26, 0.34) 0%, rgba(16, 44, 84, 0.92) 100%);
  border-color: var(--gold-deep);
  border-top: 4px solid var(--gold-highlight);
  box-shadow:
    inset 3px 3px 0 rgba(255, 244, 168, 0.25),
    inset -3px 0 0 rgba(0, 0, 0, 0.35),
    0 -2px 24px rgba(230, 195, 92, 0.18);
}

.podium__slot--silver .podium__card {
  background: linear-gradient(180deg, rgba(142, 173, 204, 0.28) 0%, rgba(14, 38, 74, 0.9) 100%);
  border-color: #6b89a8;
  border-top: 4px solid #dcebf8;
}

.podium__slot--bronze .podium__card {
  background: linear-gradient(180deg, rgba(181, 108, 59, 0.28) 0%, rgba(14, 36, 70, 0.9) 100%);
  border-color: #8f4f27;
  border-top: 4px solid #f0b07a;
}

.podium__emblem {
  display: grid;
  place-items: center;
  height: 36px;
}

.podium__crown {
  width: 44px;
  height: 33px;
  filter: drop-shadow(0 3px 0 #06162d);
}

.podium__medal {
  width: 28px;
  height: 32px;
  filter: drop-shadow(0 3px 0 #06162d);
}

.podium__identity {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

.podium__name {
  width: 100%;
  overflow: hidden;
  font-family: var(--font-minecraft);
  font-size: 20px;
  line-height: 1.2;
  color: #eef7ff;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: var(--text-shadow-pixel);
}

.podium__slot--gold .podium__name {
  font-size: 22px;
  color: #fff8d6;
}

.podium__stats {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.podium__primary {
  font-family: var(--font-pixel);
  font-size: 18px;
  line-height: 1.3;
  text-shadow: var(--text-shadow-pixel);
}

.podium__slot--gold .podium__primary {
  font-size: 21px;
  color: var(--gold-title);
}

.podium__slot--silver .podium__primary {
  color: #e2effc;
}

.podium__slot--bronze .podium__primary {
  color: #f2b783;
}

.podium__unit {
  font-family: var(--font-minecraft);
  font-size: 15px;
  opacity: 0.9;
}

.podium__secondary {
  font-family: var(--font-minecraft);
  font-size: 15px;
  color: var(--color-text-muted);
  text-shadow: var(--text-shadow-pixel);
}

.podium__pedestal {
  display: grid;
  place-items: center;
  border: 3px solid var(--color-border);
  box-shadow:
    inset 3px 3px 0 rgba(255, 255, 255, 0.3),
    inset -3px -3px 0 rgba(0, 0, 0, 0.35),
    0 6px 0 var(--color-shadow);
}

.podium__slot--gold .podium__pedestal {
  min-height: 78px;
  background: linear-gradient(180deg, #e6c35c 0%, #b8871a 100%);
  border-color: #5c4007;
}

.podium__slot--silver .podium__pedestal {
  min-height: 56px;
  background: linear-gradient(180deg, #b8cde0 0%, #718eab 100%);
  border-color: #2f455e;
}

.podium__slot--bronze .podium__pedestal {
  min-height: 40px;
  background: linear-gradient(180deg, #d98e54 0%, #995324 100%);
  border-color: #4a230b;
}

.podium__rank {
  font-family: var(--font-pixel);
  font-size: 19px;
  color: #06162d;
  text-shadow: 1px 1px 0 rgba(255, 255, 255, 0.35);
}

.podium__slot--gold .podium__rank {
  font-size: 24px;
}

@media (max-width: 700px) {
  .podium {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    padding: 4px 0;
  }

  .podium__slot,
  .podium__slot--gold {
    order: initial;
    max-width: none;
    flex-direction: row-reverse;
  }

  .podium__pedestal {
    flex-shrink: 0;
    width: 72px;
    min-height: 0;
    box-shadow:
      inset 2px 2px 0 rgba(255, 255, 255, 0.28),
      inset -2px -2px 0 rgba(0, 0, 0, 0.35),
      0 4px 0 var(--color-shadow);
  }

  .podium__slot--gold .podium__pedestal,
  .podium__slot--silver .podium__pedestal,
  .podium__slot--bronze .podium__pedestal {
    min-height: 0;
  }

  .podium__card {
    flex: 1;
    flex-direction: row;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 14px;
    text-align: left;
    border-bottom: 3px solid var(--color-border);
    border-left: none;
    box-shadow:
      inset 2px 2px 0 rgba(255, 255, 255, 0.14),
      inset -2px -2px 0 rgba(0, 0, 0, 0.35),
      0 4px 0 var(--color-shadow);
  }

  .podium__slot--gold .podium__card {
    padding: 14px;
    border-bottom-color: var(--gold-deep);
  }

  .podium__slot--silver .podium__card {
    border-bottom-color: #6b89a8;
  }

  .podium__slot--bronze .podium__card {
    border-bottom-color: #8f4f27;
  }

  .podium__emblem {
    display: none;
  }

  .podium__identity {
    flex-direction: row;
    flex: 1;
    gap: 10px;
  }

  .podium__stats {
    align-items: flex-end;
    flex-shrink: 0;
  }

  .podium__primary,
  .podium__slot--gold .podium__primary {
    font-size: 15px;
  }
}
</style>
