<!-- app/components/AuthModal.vue -->
<template>
  <div class="modal-backdrop" @click.self="emit('close')">
    <div class="auth-card animate-pop" role="dialog" aria-modal="true" aria-label="Autenticación">
      <button class="btn-close" aria-label="Cerrar" @click="emit('close')">×</button>

      <div class="auth-header">
        <span class="crest">⚡</span>
        <h2>
          {{
            activeTab === 'login'
              ? 'Acceso al Gran Comedor'
              : activeTab === 'register'
                ? 'Registro del Ministerio'
                : 'Recuperar Encantamiento'
          }}
        </h2>
      </div>

      <div class="auth-tabs">
        <button :class="{ active: activeTab === 'login' }" @click="switchTab('login')">
          Iniciar Sesión
        </button>
        <button :class="{ active: activeTab === 'register' }" @click="switchTab('register')">
          Registrarse
        </button>
        <button :class="{ active: activeTab === 'recover' }" @click="switchTab('recover')">
          Recuperar
        </button>
      </div>

      <form class="auth-form" @submit.prevent="submitForm">
        <div v-if="activeTab === 'register'" class="field">
          <label for="auth-username">Nombre de Mago / Bruja</label>
          <input
            id="auth-username"
            v-model="username"
            type="text"
            minlength="3"
            maxlength="24"
            placeholder="Ej. Hermione_99"
            required
          />
        </div>

        <div class="field">
          <label for="auth-email">Correo Electrónico</label>
          <input
            id="auth-email"
            v-model="email"
            type="email"
            placeholder="mago@hogwarts.edu"
            required
          />
        </div>

        <div v-if="activeTab !== 'recover'" class="field">
          <label for="auth-password">Contraseña (mín. 8 caracteres)</label>
          <input
            id="auth-password"
            v-model="password"
            type="password"
            minlength="8"
            maxlength="128"
            placeholder="••••••••"
            required
          />
        </div>

        <p v-if="statusMessage" class="feedback" :class="statusType">
          {{ statusMessage }}
        </p>

        <button type="submit" class="btn-primary" :disabled="loading">
          {{
            loading
              ? 'Verificando...'
              : activeTab === 'login'
                ? 'Entrar con mi Cuenta'
                : activeTab === 'register'
                  ? 'Crear Cuenta Segura'
                  : 'Solicitar Recuperación'
          }}
        </button>
      </form>

      <div
        v-if="activeTab !== 'recover' && hasGoogleClientId"
        class="google-auth-section"
        :class="{ 'is-loading': loading }"
      >
        <div class="auth-divider">
          <span>o continúa con</span>
        </div>
        <div ref="googleButtonRef" class="google-btn-host" />
        <p v-if="googleError" class="google-fallback-note">
          {{ googleError }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { AuthenticationManager } from '../core/AuthenticationManager'
import type { UserProfile } from '../../shared/chess/types'

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleIdentityApi {
  initialize: (config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
  }) => void
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon'
      theme?: 'outline' | 'filled_blue' | 'filled_black'
      size?: 'large' | 'medium' | 'small'
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
      shape?: 'rectangular' | 'pill' | 'circle' | 'square'
      logo_alignment?: 'left' | 'center'
      width?: number
    }
  ) => void
}

type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: GoogleIdentityApi
    }
  }
}

const GOOGLE_GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

const props = defineProps<{
  authManager: AuthenticationManager
}>()

const emit = defineEmits<{
  (e: 'auth-success', user: UserProfile): void
  (e: 'close'): void
}>()

const runtimeConfig = useRuntimeConfig()
const googleClientId = computed(() =>
  String(runtimeConfig.public?.googleClientId || '').trim()
)
const hasGoogleClientId = computed(() => googleClientId.value.length > 0)

const activeTab = ref<'login' | 'register' | 'recover'>('login')
const username = ref('')
const email = ref('')
const password = ref('')
const statusMessage = ref('')
const statusType = ref<'error' | 'success' | 'info'>('info')
const loading = ref(false)
const googleButtonRef = ref<HTMLDivElement | null>(null)
const googleError = ref('')
let isUnmounted = false
let googleInitializedForClient = ''

function getGoogleIdApi(): GoogleIdentityApi | null {
  if (typeof window === 'undefined') return null
  return (window as GoogleWindow).google?.accounts?.id ?? null
}

function loadGoogleIdentityScript(): Promise<GoogleIdentityApi> {
  const existingApi = getGoogleIdApi()
  if (existingApi) return Promise.resolve(existingApi)

  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('DOM no disponible'))
      return
    }

    const handleLoaded = () => {
      const api = getGoogleIdApi()
      if (api) resolve(api)
      else reject(new Error('Google Identity Services no se inicializó.'))
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_GSI_SCRIPT_SRC}"]`
    )
    if (existingScript) {
      if (existingScript.dataset.loaded === 'true') {
        handleLoaded()
        return
      }
      existingScript.addEventListener('load', handleLoaded, { once: true })
      existingScript.addEventListener(
        'error',
        () => reject(new Error('No se pudo cargar el script de Google.')),
        { once: true }
      )
      return
    }

    const script = document.createElement('script')
    script.src = GOOGLE_GSI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true'
        handleLoaded()
      },
      { once: true }
    )
    script.addEventListener(
      'error',
      () => reject(new Error('No se pudo cargar el script de Google.')),
      { once: true }
    )
    document.head.appendChild(script)
  })
}

async function handleGoogleCredential(response: GoogleCredentialResponse) {
  if (isUnmounted || loading.value) return
  if (!response?.credential) {
    statusType.value = 'error'
    statusMessage.value = 'No se recibió la credencial de Google.'
    return
  }

  statusMessage.value = ''
  loading.value = true

  try {
    const res = await props.authManager.loginWithGoogle(response.credential)
    if (res.ok && res.usuario) {
      emit('auth-success', res.usuario)
      emit('close')
    } else {
      statusType.value = 'error'
      statusMessage.value = res.message || 'No se pudo iniciar sesión con Google.'
    }
  } finally {
    loading.value = false
  }
}

async function renderGoogleButton() {
  if (isUnmounted || !hasGoogleClientId.value || activeTab.value === 'recover') return
  await nextTick()
  const host = googleButtonRef.value
  if (!host || isUnmounted) return

  googleError.value = ''
  try {
    const gsi = await loadGoogleIdentityScript()
    if (isUnmounted || !googleButtonRef.value) return

    if (googleInitializedForClient !== googleClientId.value) {
      gsi.initialize({
        client_id: googleClientId.value,
        callback: handleGoogleCredential,
        auto_select: false,
        cancel_on_tap_outside: true
      })
      googleInitializedForClient = googleClientId.value
    }

    const container = googleButtonRef.value
    container.replaceChildren()
    const measuredWidth = Math.floor(container.parentElement?.clientWidth || 340)
    const buttonWidth = Math.min(368, Math.max(240, measuredWidth))

    gsi.renderButton(container, {
      type: 'standard',
      theme: 'filled_black',
      size: 'large',
      text: activeTab.value === 'register' ? 'signup_with' : 'signin_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      width: buttonWidth
    })
  } catch {
    if (!isUnmounted) {
      googleError.value = 'El acceso con Google no está disponible en este momento.'
    }
  }
}

onMounted(() => {
  void renderGoogleButton()
})

onBeforeUnmount(() => {
  isUnmounted = true
})

watch([activeTab, googleClientId], () => {
  void renderGoogleButton()
})

function switchTab(tab: 'login' | 'register' | 'recover') {
  activeTab.value = tab
  statusMessage.value = ''
}

async function submitForm() {
  statusMessage.value = ''
  loading.value = true

  try {
    if (activeTab.value === 'login') {
      const res = await props.authManager.login(email.value, password.value)
      if (res.ok && res.usuario) {
        emit('auth-success', res.usuario)
        emit('close')
      } else {
        statusType.value = 'error'
        statusMessage.value = res.message || 'Credenciales inválidas.'
      }
    } else if (activeTab.value === 'register') {
      const res = await props.authManager.register(username.value, email.value, password.value)
      if (res.ok && res.usuario) {
        emit('auth-success', res.usuario)
        emit('close')
      } else {
        statusType.value = 'error'
        statusMessage.value = res.message || 'Error en el registro.'
      }
    } else {
      const res = await props.authManager.requestPasswordRecovery(email.value)
      statusType.value = res.ok ? 'success' : 'info'
      statusMessage.value = res.message || 'Solicitud procesada.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.85);
  backdrop-filter: blur(10px);
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.auth-card {
  width: 100%;
  max-width: 420px;
  background: linear-gradient(160deg, #0f172a 0%, #090d1a 100%);
  border: 1px solid rgba(245, 158, 11, 0.55);
  border-radius: 18px;
  padding: 26px;
  color: #f8fafc;
  position: relative;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75);
  font-family: system-ui, -apple-system, sans-serif;
}

.btn-close {
  position: absolute;
  top: 12px;
  right: 16px;
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1.7rem;
  cursor: pointer;
}

.auth-header {
  text-align: center;
  margin-bottom: 16px;
}

.crest {
  font-size: 1.8rem;
}

.auth-header h2 {
  margin: 6px 0 0;
  color: #fbbf24;
  font-size: 1.3rem;
}

.auth-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-bottom: 18px;
}

.auth-tabs button {
  padding: 8px;
  border-radius: 8px;
  border: 1px solid #334155;
  background: #111827;
  color: #cbd5e1;
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 600;
}

.auth-tabs button.active {
  background: rgba(217, 119, 6, 0.25);
  border-color: #f59e0b;
  color: #fde68a;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.field label {
  font-size: 0.82rem;
  color: #94a3b8;
}

.field input {
  padding: 11px 12px;
  border-radius: 9px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #f8fafc;
  font-size: 0.94rem;
}

.field input:focus {
  outline: none;
  border-color: #f59e0b;
}

.feedback {
  margin: 0;
  padding: 9px 11px;
  border-radius: 8px;
  font-size: 0.84rem;
  line-height: 1.35;
}

.feedback.error {
  background: rgba(239, 68, 68, 0.16);
  border: 1px solid rgba(239, 68, 68, 0.45);
  color: #fca5a5;
}

.feedback.success {
  background: rgba(16, 185, 129, 0.16);
  border: 1px solid rgba(16, 185, 129, 0.45);
  color: #6ee7b7;
}

.feedback.info {
  background: rgba(56, 189, 248, 0.15);
  border: 1px solid rgba(56, 189, 248, 0.4);
  color: #bae6fd;
}

.btn-primary {
  padding: 12px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #d97706, #b45309);
  color: #fff;
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
  margin-top: 4px;
}

.btn-primary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.google-auth-section {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: opacity 0.2s ease;
}

.google-auth-section.is-loading {
  opacity: 0.6;
  pointer-events: none;
}

.auth-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #94a3b8;
  font-size: 0.78rem;
}

.auth-divider::before,
.auth-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(148, 163, 184, 0.28);
}

.google-btn-host {
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.google-fallback-note {
  margin: 0;
  text-align: center;
  font-size: 0.78rem;
  color: #94a3b8;
}

.animate-pop {
  animation: pop 0.22s ease-out;
}

@keyframes pop {
  from {
    transform: scale(0.94);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
</style>
