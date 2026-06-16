// nuxt.config.ts
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  vite: {
    optimizeDeps: {
      include: [
        'three',
        'three/examples/jsm/loaders/STLLoader.js',
        'three/examples/jsm/controls/OrbitControls.js',
        'chess.js',
        'gsap' // Precargamos GSAP
      ]
    }
  }
})