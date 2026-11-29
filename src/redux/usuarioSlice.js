import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { leerToken } from '../utils/token'
import { clienteApi } from './conexion'
import { cancelarOrden, confirmarCompra } from './ordenesSlice'

// Sesión y usuarios van juntos: quién está logueado, su perfil y la administración de cuentas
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
  // token, sesion y perfil los guarda redux-persist en sessionStorage (ver store.js): sobreviven a F5
  token: null,
  sesion: null,
  perfil: null,
  usuarios: null,
  // Verdadero desde que el backend confirma el registro hasta que la vista lo consume para iniciar sesión
  registrado: false,
  // Cantidad de administradores creados: sirve para vaciar el formulario cuando se crea uno
  administradoresCreados: 0,
  // Verdadero cuando la sesión se cerró porque venció el token: el login muestra el aviso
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
    // El token venció: se cierra la sesión sin avisarle al backend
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
      // Si el backend no responde igual se cierra la sesión en el navegador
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
      // La orden que devuelve el back trae las millas que se usaron y las que se ganaron: con eso se actualiza
      // el saldo del perfil sin volver a pedirlo (es la misma cuenta que hace el back)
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
