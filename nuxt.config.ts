// nuxt.config.ts
import { defineNuxtConfig } from 'nuxt/config' // SOLUCIÓN: Importación explícita para eliminar la alerta de TypeScript

export default defineNuxtConfig({
  compatibilityDate: '2026-06-16',
  devtools: { enabled: true },
  
  vite: {
    optimizeDeps: {
      include: [
        'three',
        'three/examples/jsm/loaders/STLLoader.js', // Mantenemos tu cargador nativo de STL
        'three/examples/jsm/controls/OrbitControls.js',
        'chess.js',
        'gsap',
        'socket.io-client',
        '@vue/devtools-core',
        '@vue/devtools-kit'
      ]
    }
  }
})