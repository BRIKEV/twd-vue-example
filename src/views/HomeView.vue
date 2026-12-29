<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
const increment = () => {
  count.value += 1
}

const features = [
  {
    title: 'Real browser',
    text: 'Tests click through this app in the page you are looking at, not in a simulated DOM.',
  },
  {
    title: 'Mocked network',
    text: 'Components, router and axios all run for real. Only the API responses are replaced.',
  },
  {
    title: 'Checked mocks',
    text: 'Every mock is validated against the OpenAPI contract, so it cannot drift from the API.',
  },
]
</script>

<template>
  <section class="py-12 text-center sm:py-20">
    <h1
      class="mx-auto max-w-3xl bg-linear-to-r from-brand-dark to-accent bg-clip-text pb-2 text-5xl font-black tracking-tight text-transparent sm:text-7xl"
      data-testid="welcome-title"
    >
      Welcome to TWD
    </h1>
    <p class="mx-auto mt-6 max-w-xl text-xl text-ink-muted">
      Test While Developing: in-browser tests for a Vue 3 app, next to the code you are writing.
    </p>

    <div class="mt-10 flex flex-wrap items-center justify-center gap-4">
      <button class="btn btn-primary min-w-40" data-testid="counter-button" @click="increment">
        Count is {{ count }}
      </button>
      <a
        href="https://twd.dev/"
        target="_blank"
        rel="noopener noreferrer"
        class="btn bg-mute hover:bg-line"
      >
        Read the docs
      </a>
    </div>
    <p class="mt-4 text-sm text-ink-muted">Click the counter: one of the tests does the same.</p>
  </section>

  <section aria-label="What the tests do" class="grid gap-8 border-t border-line pt-12 sm:grid-cols-3">
    <div v-for="feature in features" :key="feature.title">
      <h2 class="text-lg font-semibold">{{ feature.title }}</h2>
      <p class="mt-2 text-ink-muted">{{ feature.text }}</p>
    </div>
  </section>
</template>
