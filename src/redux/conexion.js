import axios from 'axios'

const BASE_URL = 'http://localhost:8080'

const mensajeDeError = (data, status) => {
  if (data?.fields) {
    return Object.values(data.fields).join('. ')
  }
  if (data?.error && !['Unauthorized', 'Forbidden'].includes(data.error)) {
    return data.error
  }
  if (status === 401) return 'Tenés que iniciar sesión'
  if (status === 403) return 'No tenés permiso para hacer esto'
  return 'Ocurrió un error inesperado'
}

export const clienteApi = axios.create({ baseURL: BASE_URL })

// store.js nos pasa el token cada vez que cambia
let token = null

export const fijarToken = (nuevoToken) => {
  token = nuevoToken
}

clienteApi.interceptors.request.use((config) => {
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Deja el mensaje del back en action.error.message
clienteApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    let datos = error.response?.data
    // El PDF trae el error como Blob
    if (datos instanceof Blob) {
      const texto = await datos.text()
      datos = texto.startsWith('{') ? JSON.parse(texto) : null
    }
    const mensaje = error.response
      ? mensajeDeError(datos, error.response.status)
      : 'No se pudo conectar con el servidor. ¿Está levantado el backend?'
    return Promise.reject(new Error(mensaje))
  },
)
