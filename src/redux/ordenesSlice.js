import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { clienteApi } from './conexion'
import { logout, vencerSesion } from './usuarioSlice'

export const fetchOrdenes = createAsyncThunk('ordenes/fetchOrdenes', async () => {
  const { data } = await clienteApi.get('/api/ordenes')
  return data
})

export const fetchOrden = createAsyncThunk('ordenes/fetchOrden', async (id) => {
  const { data } = await clienteApi.get(`/api/ordenes/${id}`)
  return data
})

// El pago: el backend devuelve la orden ya creada
export const confirmarCompra = createAsyncThunk('ordenes/confirmarCompra', async (pedido) => {
  const { data } = await clienteApi.post('/api/carrito/checkout', pedido)
  return data
})

// El backend devuelve la orden ya cancelada
export const cancelarOrden = createAsyncThunk('ordenes/cancelarOrden', async (id) => {
  const { data } = await clienteApi.post(`/api/ordenes/${id}/cancelar`)
  return data
})

// El PDF llega como archivo (blob): el store guarda solo su dirección local (blob:...) para que la vista lo baje
export const descargarPdf = createAsyncThunk('ordenes/descargarPdf', async (id) => {
  const { data } = await clienteApi.get(`/api/ordenes/${id}/pdf`, { responseType: 'blob' })
  return { id, url: URL.createObjectURL(data) }
})

const initialState = {
  ordenes: null,
  ordenActual: null,
  // Id de la orden que se acaba de pagar, hasta que la vista lo consume para ir a la pantalla de compra exitosa
  ordenConfirmada: null,
  // PDF de la última orden que se pidió ({ id, url }): si se vuelve a la misma orden, se baja sin pedirlo de nuevo
  pdf: null,
  descargandoPdf: false,
  loading: false,
  guardando: false,
  error: null,
}

const ordenesSlice = createSlice({
  name: 'ordenes',
  initialState,
  reducers: {
    reiniciarConfirmada: (state) => {
      state.ordenConfirmada = null
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Al salir de la sesión no queda nada de las compras del usuario anterior
      .addCase(logout.fulfilled, () => initialState)
      .addCase(logout.rejected, () => initialState)
      .addCase(vencerSesion, () => initialState)
      .addCase(fetchOrdenes.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchOrdenes.fulfilled, (state, action) => {
        state.loading = false
        state.ordenes = action.payload
      })
      .addCase(fetchOrdenes.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(fetchOrden.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchOrden.fulfilled, (state, action) => {
        state.loading = false
        state.ordenActual = action.payload
      })
      .addCase(fetchOrden.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(confirmarCompra.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      // El back devuelve la orden creada: si la lista ya estaba cargada, la compra nueva va primera (es la más reciente)
      .addCase(confirmarCompra.fulfilled, (state, action) => {
        state.guardando = false
        state.ordenActual = action.payload
        state.ordenConfirmada = action.payload.id
        if (state.ordenes) {
          state.ordenes = [action.payload, ...state.ordenes]
        }
      })
      .addCase(confirmarCompra.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(cancelarOrden.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(cancelarOrden.fulfilled, (state, action) => {
        state.guardando = false
        if (state.ordenes) {
          const indice = state.ordenes.findIndex((orden) => orden.id === action.payload.id)
          if (indice !== -1) {
            state.ordenes[indice] = action.payload
          }
        }
        if (state.ordenActual?.id === action.payload.id) {
          state.ordenActual = action.payload
        }
      })
      .addCase(cancelarOrden.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(descargarPdf.pending, (state) => {
        state.descargandoPdf = true
        state.error = null
      })
      .addCase(descargarPdf.fulfilled, (state, action) => {
        state.descargandoPdf = false
        state.pdf = action.payload
      })
      .addCase(descargarPdf.rejected, (state, action) => {
        state.descargandoPdf = false
        state.error = action.error.message
      })
  },
})

export const { reiniciarConfirmada } = ordenesSlice.actions
export default ordenesSlice.reducer
