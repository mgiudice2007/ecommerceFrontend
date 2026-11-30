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

// El back revisa los pasajeros antes del pago
export const validarPasajeros = createAsyncThunk('ordenes/validarPasajeros', async (pasajeros) => {
  await clienteApi.post('/api/carrito/pasajeros/validar', { pasajeros })
})

export const confirmarCompra = createAsyncThunk('ordenes/confirmarCompra', async (pedido) => {
  const { data } = await clienteApi.post('/api/carrito/checkout', pedido)
  return data
})

export const cancelarOrden = createAsyncThunk('ordenes/cancelarOrden', async (id) => {
  const { data } = await clienteApi.post(`/api/ordenes/${id}/cancelar`)
  return data
})

// Guardamos solo la dirección local del PDF
export const descargarPdf = createAsyncThunk('ordenes/descargarPdf', async (id) => {
  const { data } = await clienteApi.get(`/api/ordenes/${id}/pdf`, { responseType: 'blob' })
  return { id, url: URL.createObjectURL(data) }
})

const initialState = {
  ordenes: null,
  ordenActual: null,
  ordenConfirmada: null,
  // true cuando el back aprobó los pasajeros
  pasajerosValidados: false,
  // Documento que el back rechazó porque esa persona ya viaja en el vuelo
  documentoRechazado: null,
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
      state.pasajerosValidados = false
      state.documentoRechazado = null
      state.error = null
    },
    // Volver a los datos de los pasajeros: hay que validarlos de nuevo antes de pagar
    editarPasajeros: (state) => {
      state.pasajerosValidados = false
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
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
      .addCase(validarPasajeros.pending, (state) => {
        state.guardando = true
        state.documentoRechazado = null
        state.error = null
      })
      .addCase(validarPasajeros.fulfilled, (state) => {
        state.guardando = false
        state.pasajerosValidados = true
      })
      // El back lo nombra como "(DNI 30111222)": se busca para marcar su documento en rojo
      .addCase(validarPasajeros.rejected, (state, action) => {
        state.guardando = false
        const rechazado = action.meta.arg.find((pasajero) =>
          action.error.message.includes(`(${pasajero.tipoDocumento} ${pasajero.documento})`),
        )
        if (rechazado) {
          state.documentoRechazado = { tipoDocumento: rechazado.tipoDocumento, documento: rechazado.documento }
        }
      })
      .addCase(confirmarCompra.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      // Si la lista ya estaba cargada, la compra nueva va primera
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

export const { reiniciarConfirmada, editarPasajeros } = ordenesSlice.actions
export default ordenesSlice.reducer
