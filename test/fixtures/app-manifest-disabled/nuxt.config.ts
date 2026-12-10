export default defineNuxtConfig({
  modules: ['../../../src/module'],
  compatibilityDate: '2024-11-01',
  devtools: { enabled: false },
  experimental: { appManifest: false },
  skewProtection: {
    storage: { driver: 'memory' },
  },
})
