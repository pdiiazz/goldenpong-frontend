import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import MatchView from '../views/MatchView.vue'
import PlayView from '../views/PlayView.vue'
import RankingsView from '../views/RankingsView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: 'Golden Pong' },
    },
    {
      path: '/jugar',
      name: 'play',
      component: PlayView,
      meta: { title: 'Jugar · Golden Pong' },
    },
    {
      path: '/partida',
      name: 'match',
      component: MatchView,
      meta: { title: 'Partida · Golden Pong' },
    },
    {
      path: '/rankings',
      name: 'rankings',
      component: RankingsView,
      meta: { title: 'Rankings · Golden Pong' },
    },
  ],
})

export default router
