<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'

const links = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/todos', label: 'Todos' },
]
</script>

<template>
  <div class="min-h-screen bg-white font-sans text-ink antialiased">
    <header class="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <div class="font-semibold">TWD Vue Example</div>
        <nav aria-label="Main" class="flex items-center gap-5 text-sm font-medium">
          <RouterLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="border-b-2 border-transparent py-1 transition hover:text-brand-darker"
            exact-active-class="border-brand! text-brand-darker"
          >
            {{ link.label }}
          </RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-6 py-10">
      <RouterView />
    </main>
  </div>
</template>
