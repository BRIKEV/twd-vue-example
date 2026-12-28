import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { twd } from 'twd-js/vite-plugin';
import { configDefaults } from 'vitest/config';
import istanbul from 'vite-plugin-istanbul';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
    twd({
      testFilePattern: '/**/*.twd.test.ts',
    }),
    istanbul({
      include: 'src/**/*',
      exclude: ['node_modules', '**/*.twd.test.ts', 'src/twd-tests/**'],
      requireEnv: !process.env.CI,
      extension: ['.ts', '.vue'],
      checkProd: false,
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    exclude: [...configDefaults.exclude, "**/*.twd.test.*"],
  },
  server: {
    watch: {
      ignored: ["**/data/data.json", "**data/routes.json"],
    },
  },
})
