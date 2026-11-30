import { configureStore } from '@reduxjs/toolkit'
import { FLUSH, PAUSE, PERSIST, PURGE, REGISTER, REHYDRATE, persistReducer, persistStore } from 'redux-persist'
import storageSession from 'redux-persist/es/storage/session'
import avisosReducer from './avisosSlice'
import carritoReducer from './carritoSlice'
import catalogoReducer from './catalogoSlice'
import embarqueReducer from './embarqueSlice'
import { fijarToken } from './conexion'
import ordenesReducer from './ordenesSlice'
import usuarioReducer from './usuarioSlice'
import vuelosReducer from './vuelosSlice'

// redux-persist guarda la sesión en sessionStorage para que sobreviva al F5
const usuarioPersistido = persistReducer(
  { key: 'usuario', storage: storageSession, whitelist: ['token', 'sesion', 'perfil'] },
  usuarioReducer,
)

export const store = configureStore({
  reducer: {
    avisos: avisosReducer,
    carrito: carritoReducer,
    catalogo: catalogoReducer,
    embarque: embarqueReducer,
    ordenes: ordenesReducer,
    usuario: usuarioPersistido,
    vuelos: vuelosReducer,
  },
  // Las acciones de redux-persist llevan funciones
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] },
    }),
})

export const persistor = persistStore(store)

// Le pasamos el token a axios cada vez que cambia
store.subscribe(() => fijarToken(store.getState().usuario.token))
