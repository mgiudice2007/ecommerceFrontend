import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { leerToken } from '../utils/token'
import { clienteApi } from './conexion'
import { cancelarOrden, confirmarCompra } from './ordenesSlice'

// Auth y usuarios van juntos: el token es del usuario
export const login = createAsyncThunk('usuario/login', async (credenciales) => {
  const { data } = await clienteApi.post('/api/auth/login', credenciales)
  return data
})

export const logout = createAsyncThunk('usuario/logout', async () => {
  const { data } = await clienteApi.post('/api/auth/logout')
  return data
})

export const registrarUsuario = createAsyncThunk('usuario/registrarUsuario', async (datos) => {
  const { data } = await clienteApi.post('/api/auth/registro', datos)
  return data
})

export const registrarAdministrador = createAsyncThunk('usuario/registrarAdministrador', async (datos) => {
  const { data } = await clienteApi.post('/api/auth/registro/administrador', datos)
  return data
})

export const fetchPerfil = createAsyncThunk('usuario/fetchPerfil', async () => {
  const { data } = await clienteApi.get('/api/auth/me')
  return data
})

export const editarPerfil = createAsyncThunk('usuario/editarPerfil', async (perfil) => {
  const { data } = await clienteApi.put('/api/auth/me', perfil)
  return data
})

export const fetchUsuarios = createAsyncThunk('usuario/fetchUsuarios', async () => {
  const { data } = await clienteApi.get('/api/usuarios')
  return data
})

export const cambiarRol = createAsyncThunk('usuario/cambiarRol', async ({ id, rol }) => {
  const { data } = await clienteApi.put(`/api/usuarios/${id}/rol`, { rol })
  return data
})

const initialState = {
  // Estos tres los guarda redux-persist
  token: null,
  sesion: null,
  perfil: null,
  usuarios: null,
  registrado: false,
  // Sirve para vaciar el formulario cuando se crea uno
  administradoresCreados: 0,
  sesionVencida: false,
  loading: false,
  guardando: false,
  error: null,
}

const usuarioSlice = createSlice({
  name: 'usuario',
  initialState,
  reducers: {
    reiniciarError: (state) => {
      state.error = null
    },
    reiniciarRegistrado: (state) => {
      state.registrado = false
    },
    // Venció el token: se cierra sin avisarle al back
    vencerSesion: () => ({ ...initialState, sesionVencida: true }),
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.guardando = true
        state.error = null
        state.sesionVencida = false
      })
      .addCase(login.fulfilled, (state, action) => {
        state.guardando = false
        state.token = action.payload.token
        state.sesion = leerToken(action.payload.token)
      })
      .addCase(login.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(logout.pending, (state) => {
        state.guardando = true
      })
      // Aunque el back no responda, se cierra igual
      .addCase(logout.fulfilled, () => initialState)
      .addCase(logout.rejected, () => initialState)
      .addCase(registrarUsuario.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(registrarUsuario.fulfilled, (state) => {
        state.guardando = false
        state.registrado = true
      })
      .addCase(registrarUsuario.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(registrarAdministrador.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(registrarAdministrador.fulfilled, (state) => {
        state.guardando = false
        state.administradoresCreados += 1
      })
      .addCase(registrarAdministrador.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(fetchPerfil.pending, (state) => {
        state.error = null
      })
      .addCase(fetchPerfil.fulfilled, (state, action) => {
        state.perfil = action.payload
      })
      .addCase(fetchPerfil.rejected, (state, action) => {
        state.error = action.error.message
      })
      .addCase(editarPerfil.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(editarPerfil.fulfilled, (state, action) => {
        state.guardando = false
        state.perfil = action.payload
      })
      .addCase(editarPerfil.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(fetchUsuarios.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchUsuarios.fulfilled, (state, action) => {
        state.loading = false
        state.usuarios = action.payload
      })
      .addCase(fetchUsuarios.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(cambiarRol.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(cambiarRol.fulfilled, (state, action) => {
        state.guardando = false
        const indice = state.usuarios.findIndex((usuario) => usuario.id === action.payload.id)
        if (indice !== -1) {
          state.usuarios[indice] = action.payload
        }
      })
      .addCase(cambiarRol.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      // La misma cuenta de millas que hace el back, sin volver a pedir el perfil
      .addCase(confirmarCompra.fulfilled, (state, action) => {
        if (state.perfil) {
          state.perfil.millas = state.perfil.millas - action.payload.millasUsadas + action.payload.millasGanadas
        }
      })
      .addCase(cancelarOrden.fulfilled, (state, action) => {
        if (state.perfil) {
          state.perfil.millas = Math.max(state.perfil.millas + action.payload.millasUsadas - action.payload.millasGanadas, 0)
        }
      })
  },
})

export const { reiniciarError, reiniciarRegistrado, vencerSesion } = usuarioSlice.actions
export default usuarioSlice.reducer
