// nuxt.config.ts
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  compatibilityDate: '2026-06-16',
  devtools: { enabled: true },

  app: {
    head: {
      title: 'Ajedrez Mágico 3D Interactivo | Gestos + AR + Holograma',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no' },
        { name: 'description', content: 'Ajedrez Mágico 3D con seguimiento de manos MediaPipe, WebXR AR, modelos 3D y efectos holográficos' }
      ]
    }
  },

  vite: {
    optimizeDeps: {
      include: [
        'three',
        'three/examples/jsm/loaders/STLLoader.js',
        'three/examples/jsm/loaders/GLTFLoader.js',
        'three/examples/jsm/controls/OrbitControls.js',
        'chess.js',
        'gsap',
        'socket.io-client',
        '@mediapipe/tasks-vision',
        '@vue/devtools-core',
        '@vue/devtools-kit'
      ]
    }
  }
})
