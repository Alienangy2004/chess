<!-- components/AuthModal.vue -->
<script setup>
import { ref } from 'vue'

const emit = defineEmits(['auth-success', 'close'])

const esLogin = ref(true)
const username = ref('')
const email = ref('')
const password = ref('')
const errorMensaje = ref('')
const cargando = ref(false)

async function procesarFormulario() {
  errorMensaje.value = ''
  cargando.value = true

  // CORREGIDA: Ruta limpia para registrar usuarios apuntando al backend nativo de Nuxt
  const url = esLogin.value ? '/api/auth/login' : '/api/auth/register'
  const payload = esLogin.value 
    ? { email: email.value, password: password.value }
    : { username: username.value, email: email.value, password: password.value }

  try {
    const respuesta = await $fetch(url, {
      method: 'POST',
      body: payload
    })

    if (respuesta.status === 'success') {
      if (esLogin.value) {
        localStorage.setItem('magical_chess_token', respuesta.token)
        emit('auth-success', respuesta.usuario)
      } else {
        esLogin.value = true
        errorMensaje.value = '¡Registro exitoso! Por favor inicia sesión.'
      }
    }
  } catch (err) {
    errorMensaje.value = err.data?.statusMessage || 'Ocurrió un error inesperado.'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="modal-backdrop-auth">
    <div class="card card-auth animate-pop">
      <button class="btn-close-modal" @click="emit('close')">×</button>
      <h2 class="titulo-auth">{{ esLogin ? '🧙‍♂️ INICIAR SESIÓN' : '📜 REGISTRO MÁGICO' }}</h2>
      
      <form @submit.prevent="procesarFormulario" class="form-auth">
        <div v-if="!esLogin" class="input-group-auth">
          <label>Nombre de Mago / Bruja:</label>
          <input v-model="username" type="text" placeholder="Ej. RonWeasley99" required />
        </div>

        <div class="input-group-auth">
          <label>Correo Electrónico:</label>
          <input v-model="email" type="email" placeholder="mago@hogwarts.edu" required />
        </div>

        <div class="input-group-auth">
          <label>Encantamiento (Contraseña):</label>
          <input v-model="password" type="password" placeholder="••••••••" required />
        </div>

        <p v-if="errorMensaje" class="msg-error-auth">{{ errorMensaje }}</p>

        <button type="submit" class="btn-submit-auth" :disabled="cargando">
          {{ cargando ? 'Lanzando hechizo...' : (esLogin ? 'Entrar al Gran Comedor' : 'Registrar Credenciales') }}
        </button>
      </form>

      <p class="toggle-auth" @click="esLogin = !esLogin">
        {{ esLogin ? '¿No tienes cuenta? Regístrate aquí' : '¿Ya tienes cuenta? Inicia sesión' }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop-auth { position: fixed; inset: 0; background: rgba(8, 12, 21, 0.95); z-index: 500; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(8px); }
.card-auth { background: #0f172a; border: 2px solid #d97706; padding: 35px; border-radius: 20px; width: 90%; max-width: 400px; position: relative; color: white; font-family: system-ui, sans-serif; box-shadow: 0 25px 50px rgba(0,0,0,0.5); }
.btn-close-modal { position: absolute; top: 15px; right: 20px; background: none; border: none; color: #94a3b8; font-size: 1.8rem; cursor: pointer; }
.titulo-auth { text-align: center; color: #fbbf24; margin-top: 0; font-size: 1.5rem; letter-spacing: 1px; }
.form-auth { display: flex; flex-direction: column; gap: 15px; margin-top: 20px; }
.input-group-auth { display: flex; flex-direction: column; gap: 5px; }
.input-group-auth label { font-size: 0.85rem; color: #94a3b8; text-align: left; }
.input-group-auth input { padding: 12px; border-radius: 8px; border: 1px solid #475569; background: #1e293b; color: white; font-size: 1rem; width: 100%; box-sizing: border-box; }
.btn-submit-auth { background: #d97706; color: white; padding: 13px; border: none; border-radius: 10px; font-weight: bold; font-size: 1rem; cursor: pointer; margin-top: 10px; transition: background 0.2s; width: 100%; }
.btn-submit-auth:hover { background: #b45309; }
.btn-submit-auth:disabled { background: #475569; cursor: not-allowed; }
.msg-error-auth { color: #f87171; font-size: 0.9rem; margin: 0; text-align: center; font-weight: 500; }
.toggle-auth { text-align: center; font-size: 0.9rem; color: #fbbf24; cursor: pointer; margin-top: 20px; text-decoration: underline; }
.animate-pop { animation: pop 0.25s cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes pop {
  0% { transform: scale(0.9); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
</style>