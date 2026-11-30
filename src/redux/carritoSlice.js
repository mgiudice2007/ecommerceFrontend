import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { clienteApi } from './conexion'
import { cancelarOrden, confirmarCompra } from './ordenesSlice'
import { logout, vencerSesion } from './usuarioSlice'

export const fetchCarrito = createAsyncThunk('carrito/fetchCarrito', async () => {
  const { data } = await clienteApi.get('/api/carrito')
  return data
})

// Si un vuelo no se puede pedir queda en null y el carrito se muestra igual
export const fetchVuelosDelCarrito = createAsyncThunk('carrito/fetchVuelosDelCarrito', async (vueloIds) => {
  const unicos = [...new Set(vueloIds)]
  const respuestas = await Promise.allSettled(unicos.map((id) => clienteApi.get(`/api/vuelos/${id}`)))
  const vuelos = {}
  unicos.forEach((id, i) => {
    vuelos[id] = respuestas[i].status === 'fulfilled' ? respuestas[i].value.data : null
  })
  return vuelos
})

// Devuelven el carrito completo, que reemplaza al del store
export const agregarPasajes = createAsyncThunk('carrito/agregarPasajes', async ({ pasajes, aviso }) => {
  const { data } = await clienteApi.post('/api/carrito/pasajes', pasajes)
  return { carrito: data, aviso }
})

export const cambiarCantidad = createAsyncThunk('carrito/cambiarCantidad', async ({ itemId, cantidad }) => {
  const { data } = await clienteApi.put(`/api/carrito/items/${itemId}`, { cantidad })
  return data
})

export const eliminarItem = createAsyncThunk('carrito/eliminarItem', async (itemId) => {
  const { data } = await clienteApi.delete(`/api/carrito/items/${itemId}`)
  return data
})

const initialState = {
  carrito: null,
  vuelosDelCarrito: {},
  pasajesAgregados: false,
  loading: false,
  guardando: false,
  error: null,
}

const carritoSlice = createSlice({
  name: 'carrito',
  initialState,
  reducers: {
    reiniciarAgregado: (state) => {
      state.pasajesAgregados = false
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCarrito.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchCarrito.fulfilled, (state, action) => {
        state.loading = false
        state.carrito = action.payload
      })
      .addCase(fetchCarrito.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      // Al pagar el back vacía el carrito: hacemos lo mismo sin volver a pedirlo
      .addCase(confirmarCompra.fulfilled, (state, action) => {
        state.vuelosDelCarrito = {}
        if (state.carrito) {
          state.carrito.items = []
          state.carrito.total = 0
          state.carrito.millasAGanar = 0
          state.carrito.millasDisponibles =
            state.carrito.millasDisponibles - action.payload.millasUsadas + action.payload.millasGanadas
        }
      })
      .addCase(cancelarOrden.fulfilled, (state, action) => {
        if (state.carrito) {
          state.carrito.millasDisponibles = Math.max(
            state.carrito.millasDisponibles + action.payload.millasUsadas - action.payload.millasGanadas,
            0,
          )
        }
      })
      .addCase(logout.fulfilled, () => initialState)
      .addCase(logout.rejected, () => initialState)
      .addCase(vencerSesion, () => initialState)
      .addCase(fetchVuelosDelCarrito.pending, (state) => {
        state.error = null
      })
      .addCase(fetchVuelosDelCarrito.fulfilled, (state, action) => {
        state.vuelosDelCarrito = { ...state.vuelosDelCarrito, ...action.payload }
      })
      .addCase(fetchVuelosDelCarrito.rejected, (state, action) => {
        state.error = action.error.message
      })
      .addCase(agregarPasajes.pending, (state) => {
        state.guardando = true
        state.pasajesAgregados = false
        state.error = null
      })
      .addCase(agregarPasajes.fulfilled, (state, action) => {
        state.guardando = false
        state.carrito = action.payload.carrito
        state.pasajesAgregados = true
      })
      .addCase(agregarPasajes.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(cambiarCantidad.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(cambiarCantidad.fulfilled, (state, action) => {
        state.guardando = false
        state.carrito = action.payload
      })
      .addCase(cambiarCantidad.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(eliminarItem.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(eliminarItem.fulfilled, (state, action) => {
        state.guardando = false
        state.carrito = action.payload
      })
      .addCase(eliminarItem.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
  },
})

export const { reiniciarAgregado } = carritoSlice.actions
export default carritoSlice.reducer
