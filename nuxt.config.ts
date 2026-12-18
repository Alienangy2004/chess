// nuxt.config.ts
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  compatibilityDate: '2026-06-16',
  devtools: { enabled: true },

  runtimeConfig: {
    mongodbUri: process.env.MONGODB_URI || '',
    jwtSecret: process.env.JWT_SECRET || '',
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: process.env.SMTP_PORT || '587',
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    smtpFrom: process.env.SMTP_FROM || 'no-reply@ajedrez-magico.local',
    public: {
      socketUrl: process.env.NUXT_PUBLIC_SOCKET_URL || 'http://localhost:3001',
      appUrl: process.env.NUXT_PUBLIC_APP_URL || 'http://localhost:3000',
      googleClientId: process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID || ''
    }
  },

  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(self), xr-spatial-tracking=(self), microphone=()'
      }
    }
  },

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
