import { createSlice } from '@reduxjs/toolkit'
import { nombreDeRol } from '../utils/roles'
import { agregarPasajes } from './carritoSlice'
import { cancelarOrden, validarPasajeros } from './ordenesSlice'
import { cambiarRol, editarPerfil, registrarAdministrador } from './usuarioSlice'
import {
  alternarDescuento,
  cambiarEstadoVuelo,
  crearDescuento,
  crearDisponibilidad,
  editarDisponibilidad,
  editarVuelo,
  eliminarDescuento,
  eliminarDisponibilidad,
  eliminarFoto,
  subirFoto,
} from './vuelosSlice'

// No llama al back: escucha los fulfilled de otros slices y agrega el aviso
const agregar = (state, texto, enlace = null, error = false) => {
  state.ultimoId += 1
  state.lista = [...state.lista, { id: state.ultimoId, texto, enlace, error }]
}

const avisosSlice = createSlice({
  name: 'avisos',
  initialState: {
    lista: [],
    ultimoId: 0,
  },
  reducers: {
    cerrarAviso: (state, action) => {
      state.lista = state.lista.filter((aviso) => aviso.id !== action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(agregarPasajes.fulfilled, (state, action) => {
        agregar(state, action.payload.aviso, { a: '/carrito', texto: 'Ir al carrito' })
      })
      // Si el back rechaza a un pasajero, se avisa con su motivo
      .addCase(validarPasajeros.rejected, (state, action) => {
        agregar(state, action.error.message, null, true)
      })
      .addCase(cancelarOrden.fulfilled, (state, action) => {
        agregar(state, `Cancelaste la compra #${action.payload.id}. Los asientos volvieron a estar disponibles.`)
      })
      .addCase(editarPerfil.fulfilled, (state) => {
        agregar(state, 'Tus datos se guardaron correctamente.')
      })
      .addCase(registrarAdministrador.fulfilled, (state, action) => {
        agregar(state, `Se creó el administrador "${action.payload.username}". Ya puede iniciar sesión.`)
      })
      .addCase(cambiarRol.fulfilled, (state, action) => {
        agregar(
          state,
          `${action.payload.username} ahora es ${nombreDeRol(action.payload.rol)}. El cambio rige desde su próximo pedido.`,
        )
      })
      .addCase(editarVuelo.fulfilled, (state, action) => {
        agregar(state, `Se guardaron los cambios del vuelo ${action.payload.numeroVuelo}.`)
      })
      .addCase(cambiarEstadoVuelo.fulfilled, (state, action) => {
        agregar(state, action.payload.mensaje)
      })
      .addCase(eliminarFoto.fulfilled, (state, action) => {
        agregar(state, action.payload.mensaje)
      })
      .addCase(eliminarDescuento.fulfilled, (state, action) => {
        agregar(state, action.payload.mensaje)
      })
      .addCase(subirFoto.fulfilled, (state) => {
        agregar(state, 'Foto subida.')
      })
      .addCase(crearDescuento.fulfilled, (state) => {
        agregar(state, 'Descuento creado.')
      })
      .addCase(alternarDescuento.fulfilled, (state, action) => {
        agregar(state, action.payload.activo ? 'Descuento activado.' : 'Descuento pausado.')
      })
      .addCase(crearDisponibilidad.fulfilled, (state) => {
        agregar(state, 'Clase agregada. Ya se puede comprar.')
      })
      .addCase(editarDisponibilidad.fulfilled, (state, action) => {
        agregar(state, `Se actualizó la clase ${action.payload.claseNombre}.`)
      })
      .addCase(eliminarDisponibilidad.fulfilled, (state, action) => {
        agregar(state, `Se eliminó la clase ${action.payload.claseNombre} del vuelo.`)
      })
  },
})

export const { cerrarAviso } = avisosSlice.actions
export default avisosSlice.reducer
