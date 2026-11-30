import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { consultasDeBusqueda } from '../utils/busqueda'
import { asientosDe, estaOperativo } from '../utils/vuelos'
import { clienteApi } from './conexion'
import { logout, vencerSesion } from './usuarioSlice'

const POR_PAGINA_PANEL = 20

const pedirImagen = async (fotoId) => {
  const { data: imagen } = await clienteApi.get(`/api/fotos/${fotoId}`)
  return `data:${imagen.tipo};base64,${imagen.file}`
}

const pedirPortada = async (vueloId) => {
  const { data: fotos } = await clienteApi.get('/api/fotos', { params: { vueloId } })
  return fotos.length === 0 ? null : pedirImagen(fotos[0].id)
}

// Al salir se borra lo del usuario; lo público (inicio, portadas, búsqueda) queda
const limpiarSesion = (state) => {
  state.vueloActual = null
  state.fotosVuelo = { vueloId: null, lista: [] }
  state.descuentosVuelo = { vueloId: null, lista: [] }
  state.mapaAsientos = { disponibilidadId: null, datos: null }
  state.vuelosPanel = { pagina: 0, texto: '', datos: null }
  state.resumenPanel = null
  state.vueloGuardado = null
  state.error = null
}

// El back ordena por id: el vuelo nuevo va al final de la última página del panel
const sumarAlPanel = (state, vuelo) => {
  const pagina = state.vuelosPanel.datos
  if (!pagina || state.vuelosPanel.texto !== '') return
  const enLaUltima = pagina.totalPages === 0 || pagina.number === pagina.totalPages - 1
  if (enLaUltima && pagina.content.length < POR_PAGINA_PANEL) {
    pagina.content = [...pagina.content, vuelo]
  }
  pagina.totalElements += 1
  pagina.totalPages = Math.ceil(pagina.totalElements / POR_PAGINA_PANEL)
}

// Actualiza la fila del panel después de cambiar las clases
const actualizarFilaDelPanel = (state) => {
  const lista = state.vuelosPanel.datos?.content
  const indice = lista ? lista.findIndex((vuelo) => vuelo.id === state.vueloActual.id) : -1
  if (indice === -1) return
  if (state.resumenPanel) {
    const antes = asientosDe(lista[indice])
    const ahora = asientosDe(state.vueloActual)
    state.resumenPanel.asientosTotales += ahora.totales - antes.totales
    state.resumenPanel.asientosVendidos += ahora.vendidos - antes.vendidos
  }
  lista[indice] = state.vueloActual
}

const leerArchivo = (archivo) =>
  new Promise((resolve) => {
    const lector = new FileReader()
    lector.onload = () => resolve(lector.result)
    lector.readAsDataURL(archivo)
  })

export const fetchVuelosDestacados = createAsyncThunk('vuelos/fetchVuelosDestacados', async () => {
  const { data } = await clienteApi.get('/api/vuelos', { params: { page: 0, size: 60 } })
  return data.content.filter((vuelo) => estaOperativo(vuelo) && vuelo.hayStock)
})

export const fetchPortadas = createAsyncThunk('vuelos/fetchPortadas', async (vueloIds) => {
  const unicos = [...new Set(vueloIds)]
  const respuestas = await Promise.allSettled(unicos.map((id) => pedirPortada(id)))
  const portadas = {}
  unicos.forEach((id, i) => {
    portadas[id] = respuestas[i].status === 'fulfilled' ? respuestas[i].value : null
  })
  return portadas
})

// Si es ida y vuelta se piden los dos tramos
export const fetchBusqueda = createAsyncThunk('vuelos/fetchBusqueda', async (consulta) => {
  const tramos = consultasDeBusqueda(consulta)
  const { data: ida } = await clienteApi.get('/api/vuelos', { params: tramos.ida })
  if (!tramos.vuelta) {
    return { consulta, ida, vuelta: null }
  }
  const { data: vuelta } = await clienteApi.get('/api/vuelos', { params: tramos.vuelta })
  return { consulta, ida, vuelta }
})

export const fetchVuelo = createAsyncThunk('vuelos/fetchVuelo', async (id) => {
  const { data } = await clienteApi.get(`/api/vuelos/${id}`)
  return data
})

export const fetchFotosVuelo = createAsyncThunk('vuelos/fetchFotosVuelo', async (vueloId) => {
  const { data: fotos } = await clienteApi.get('/api/fotos', { params: { vueloId } })
  const imagenes = await Promise.all(fotos.map((foto) => pedirImagen(foto.id)))
  return { vueloId, lista: fotos.map((foto, i) => ({ ...foto, imagen: imagenes[i] })) }
})

export const fetchDescuentosVuelo = createAsyncThunk('vuelos/fetchDescuentosVuelo', async (vueloId) => {
  const { data } = await clienteApi.get('/api/descuentos', { params: { vueloId } })
  return { vueloId, lista: data }
})

export const fetchMapaAsientos = createAsyncThunk('vuelos/fetchMapaAsientos', async (disponibilidadId) => {
  const { data } = await clienteApi.get(`/api/disponibilidades/${disponibilidadId}/asientos`)
  return { disponibilidadId, datos: data }
})

export const fetchResumenPanel = createAsyncThunk('vuelos/fetchResumenPanel', async () => {
  const { data } = await clienteApi.get('/api/vuelos/resumen')
  return data
})

export const fetchVuelosPanel = createAsyncThunk('vuelos/fetchVuelosPanel', async ({ pagina, texto }) => {
  const { data } = await clienteApi.get('/api/vuelos', {
    params: { page: pagina, size: POR_PAGINA_PANEL, texto: texto || undefined },
  })
  return { pagina, texto, datos: data }
})

export const crearVuelo = createAsyncThunk('vuelos/crearVuelo', async (vuelo) => {
  const { data } = await clienteApi.post('/api/vuelos', vuelo)
  return data
})

// El id va solo en la URL
export const editarVuelo = createAsyncThunk('vuelos/editarVuelo', async ({ id, vuelo }) => {
  const { data } = await clienteApi.put(`/api/vuelos/${id}`, vuelo)
  return data
})

export const cambiarEstadoVuelo = createAsyncThunk('vuelos/cambiarEstadoVuelo', async ({ id, estado }) => {
  const { data } = await clienteApi.patch(`/api/vuelos/${id}/estado`, { estado })
  return { id, ...data }
})

export const subirFoto = createAsyncThunk('vuelos/subirFoto', async ({ vueloId, archivo }) => {
  const formulario = new FormData()
  formulario.append('vueloId', vueloId)
  formulario.append('file', archivo)
  const { data } = await clienteApi.post('/api/fotos', formulario)
  return { ...data, imagen: await leerArchivo(archivo) }
})

export const eliminarFoto = createAsyncThunk('vuelos/eliminarFoto', async (foto) => {
  const { data } = await clienteApi.delete(`/api/fotos/${foto.id}`)
  return { id: foto.id, ...data }
})

export const crearDescuento = createAsyncThunk('vuelos/crearDescuento', async ({ vueloId, descuento }) => {
  const { data } = await clienteApi.post('/api/descuentos', { ...descuento, vueloId, valor: Number(descuento.valor) })
  return data
})

export const alternarDescuento = createAsyncThunk('vuelos/alternarDescuento', async ({ vueloId, descuento }) => {
  const { data } = await clienteApi.put(`/api/descuentos/${descuento.id}`, {
    vueloId,
    tipoDescuento: descuento.tipoDescuento,
    valor: descuento.valor,
    fechaDesde: descuento.fechaDesde,
    fechaHasta: descuento.fechaHasta,
    activo: !descuento.activo,
  })
  return data
})

export const eliminarDescuento = createAsyncThunk('vuelos/eliminarDescuento', async (descuento) => {
  const { data } = await clienteApi.delete(`/api/descuentos/${descuento.id}`)
  return { id: descuento.id, ...data }
})

export const crearDisponibilidad = createAsyncThunk('vuelos/crearDisponibilidad', async ({ vueloId, clase }) => {
  const { data } = await clienteApi.post('/api/disponibilidades', {
    vueloId,
    claseId: Number(clase.claseId),
    asientosTotales: Number(clase.asientosTotales),
    precio: Number(clase.precio),
  })
  return data
})

export const editarDisponibilidad = createAsyncThunk(
  'vuelos/editarDisponibilidad',
  async ({ vueloId, disponibilidad, valores }) => {
    const { data } = await clienteApi.put(`/api/disponibilidades/${disponibilidad.id}`, {
      vueloId,
      claseId: disponibilidad.claseId,
      asientosTotales: Number(valores.asientosTotales),
      precio: Number(valores.precio),
    })
    return data
  },
)

export const eliminarDisponibilidad = createAsyncThunk('vuelos/eliminarDisponibilidad', async (disponibilidad) => {
  await clienteApi.delete(`/api/disponibilidades/${disponibilidad.id}`)
  return disponibilidad
})

const vuelosSlice = createSlice({
  name: 'vuelos',
  initialState: {
    // null = todavía no se pidieron
    vuelosDestacados: null,
    portadas: {},
    resultadoBusqueda: null,
    vueloActual: null,
    fotosVuelo: { vueloId: null, lista: [] },
    descuentosVuelo: { vueloId: null, lista: [] },
    mapaAsientos: { disponibilidadId: null, datos: null },
    errorMapa: null,
    vuelosPanel: { pagina: 0, texto: '', datos: null },
    resumenPanel: null,
    vueloGuardado: null,
    loading: false,
    guardando: false,
    error: null,
  },
  reducers: {
    reiniciarGuardado: (state) => {
      state.vueloGuardado = null
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVuelosDestacados.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchVuelosDestacados.fulfilled, (state, action) => {
        state.loading = false
        state.vuelosDestacados = action.payload
      })
      .addCase(fetchVuelosDestacados.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(fetchPortadas.pending, (state) => {
        state.error = null
      })
      .addCase(fetchPortadas.fulfilled, (state, action) => {
        state.portadas = { ...state.portadas, ...action.payload }
      })
      .addCase(fetchPortadas.rejected, (state, action) => {
        state.error = action.error.message
      })
      .addCase(fetchBusqueda.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchBusqueda.fulfilled, (state, action) => {
        state.loading = false
        state.resultadoBusqueda = action.payload
      })
      .addCase(fetchBusqueda.rejected, (state, action) => {
        state.loading = false
        state.resultadoBusqueda = null
        state.error = action.error.message
      })
      .addCase(fetchVuelo.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchVuelo.fulfilled, (state, action) => {
        state.loading = false
        state.vueloActual = action.payload
      })
      .addCase(fetchVuelo.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(fetchFotosVuelo.pending, (state) => {
        state.error = null
      })
      .addCase(fetchFotosVuelo.fulfilled, (state, action) => {
        state.fotosVuelo = action.payload
      })
      .addCase(fetchFotosVuelo.rejected, (state, action) => {
        state.error = action.error.message
      })
      .addCase(fetchDescuentosVuelo.pending, (state) => {
        state.error = null
      })
      .addCase(fetchDescuentosVuelo.fulfilled, (state, action) => {
        state.descuentosVuelo = action.payload
      })
      .addCase(fetchDescuentosVuelo.rejected, (state, action) => {
        state.error = action.error.message
      })
      .addCase(fetchMapaAsientos.pending, (state) => {
        state.errorMapa = null
      })
      .addCase(fetchMapaAsientos.fulfilled, (state, action) => {
        state.mapaAsientos = action.payload
      })
      .addCase(fetchMapaAsientos.rejected, (state, action) => {
        state.errorMapa = action.error.message
      })
      .addCase(fetchResumenPanel.pending, (state) => {
        state.error = null
      })
      .addCase(fetchResumenPanel.fulfilled, (state, action) => {
        state.resumenPanel = action.payload
      })
      .addCase(fetchResumenPanel.rejected, (state, action) => {
        state.error = action.error.message
      })
      .addCase(fetchVuelosPanel.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchVuelosPanel.fulfilled, (state, action) => {
        state.loading = false
        state.vuelosPanel = action.payload
      })
      .addCase(fetchVuelosPanel.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(crearVuelo.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(crearVuelo.fulfilled, (state, action) => {
        state.guardando = false
        state.vueloGuardado = action.payload
        state.vueloActual = action.payload
        state.fotosVuelo = { vueloId: action.payload.id, lista: [] }
        state.descuentosVuelo = { vueloId: action.payload.id, lista: [] }
        sumarAlPanel(state, action.payload)
        if (state.resumenPanel) {
          state.resumenPanel.vuelos += 1
        }
      })
      .addCase(crearVuelo.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(editarVuelo.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(editarVuelo.fulfilled, (state, action) => {
        state.guardando = false
        state.vueloGuardado = action.payload
        if (state.vueloActual?.id === action.payload.id) {
          state.vueloActual = action.payload
        }
        const lista = state.vuelosPanel.datos?.content
        const indice = lista ? lista.findIndex((vuelo) => vuelo.id === action.payload.id) : -1
        if (indice !== -1) {
          lista[indice] = action.payload
        }
      })
      .addCase(editarVuelo.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(cambiarEstadoVuelo.pending, (state) => {
        state.error = null
      })
      .addCase(cambiarEstadoVuelo.fulfilled, (state, action) => {
        const { id, estado } = action.payload
        const lista = state.vuelosPanel.datos.content
        const indice = lista.findIndex((vuelo) => vuelo.id === id)
        if (indice !== -1) {
          if (estado === 'ELIMINADO') {
            const asientos = asientosDe(lista[indice])
            state.vuelosPanel.datos.content = lista.filter((vuelo) => vuelo.id !== id)
            state.vuelosPanel.datos.totalElements -= 1
            state.resumenPanel.vuelos -= 1
            state.resumenPanel.asientosVendidos -= asientos.vendidos
            state.resumenPanel.asientosTotales -= asientos.totales
          } else {
            lista[indice].estado = estado
          }
        }
      })
      .addCase(cambiarEstadoVuelo.rejected, (state, action) => {
        state.error = action.error.message
      })
      .addCase(subirFoto.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(subirFoto.fulfilled, (state, action) => {
        state.guardando = false
        state.fotosVuelo.lista = [...state.fotosVuelo.lista, action.payload]
      })
      .addCase(subirFoto.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(eliminarFoto.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(eliminarFoto.fulfilled, (state, action) => {
        state.guardando = false
        state.fotosVuelo.lista = state.fotosVuelo.lista.filter((foto) => foto.id !== action.payload.id)
      })
      .addCase(eliminarFoto.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(crearDescuento.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(crearDescuento.fulfilled, (state, action) => {
        state.guardando = false
        state.descuentosVuelo.lista = [...state.descuentosVuelo.lista, action.payload]
      })
      .addCase(crearDescuento.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(alternarDescuento.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(alternarDescuento.fulfilled, (state, action) => {
        state.guardando = false
        const lista = state.descuentosVuelo.lista
        const indice = lista.findIndex((descuento) => descuento.id === action.payload.id)
        if (indice !== -1) {
          lista[indice] = action.payload
        }
      })
      .addCase(alternarDescuento.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(eliminarDescuento.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(eliminarDescuento.fulfilled, (state, action) => {
        state.guardando = false
        state.descuentosVuelo.lista = state.descuentosVuelo.lista.filter((descuento) => descuento.id !== action.payload.id)
      })
      .addCase(eliminarDescuento.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(crearDisponibilidad.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(crearDisponibilidad.fulfilled, (state, action) => {
        state.guardando = false
        state.vueloActual.disponibilidades = [...state.vueloActual.disponibilidades, action.payload]
        actualizarFilaDelPanel(state)
      })
      .addCase(crearDisponibilidad.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(editarDisponibilidad.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(editarDisponibilidad.fulfilled, (state, action) => {
        state.guardando = false
        const lista = state.vueloActual.disponibilidades
        const indice = lista.findIndex((disponibilidad) => disponibilidad.id === action.payload.id)
        if (indice !== -1) {
          lista[indice] = action.payload
        }
        actualizarFilaDelPanel(state)
      })
      .addCase(editarDisponibilidad.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(eliminarDisponibilidad.pending, (state) => {
        state.guardando = true
        state.error = null
      })
      .addCase(eliminarDisponibilidad.fulfilled, (state, action) => {
        state.guardando = false
        state.vueloActual.disponibilidades = state.vueloActual.disponibilidades.filter(
          (disponibilidad) => disponibilidad.id !== action.payload.id,
        )
        actualizarFilaDelPanel(state)
      })
      .addCase(eliminarDisponibilidad.rejected, (state, action) => {
        state.guardando = false
        state.error = action.error.message
      })
      .addCase(logout.fulfilled, limpiarSesion)
      .addCase(logout.rejected, limpiarSesion)
      .addCase(vencerSesion, limpiarSesion)
  },
})

export const { reiniciarGuardado } = vuelosSlice.actions
export default vuelosSlice.reducer
