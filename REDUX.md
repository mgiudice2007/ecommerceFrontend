# Redux en BCA Airlines

Guía para explicar el estado global del frontend. Todo lo que viene del backend pasa por un slice: **ningún componente llama al backend**.

## Cómo viaja un pedido

1. La vista despacha un thunk en un `useEffect` (lecturas, y solo si el dato todavía no está en el store) o en un evento (`onSubmit`, `onClick`).
2. El thunk hace la llamada con `clienteApi` y devuelve `data`:

   ```js
   export const fetchVuelo = createAsyncThunk('vuelos/fetchVuelo', async (id) => {
     const { data } = await clienteApi.get(`/api/vuelos/${id}`)
     return data
   })
   ```

3. El slice responde en `extraReducers` a los tres estados del pedido:
   - `pending`: prende `loading` (leer) o `guardando` (escribir) y limpia `error`.
   - `fulfilled`: guarda la respuesta.
   - `rejected`: guarda `action.error.message`.
4. La vista lee el resultado con `useSelector`.

## Archivos base

- **`src/main.jsx`:** el `<Provider store={store}>` envuelve a toda la app, una sola vez. Adentro, `<PersistGate>` espera a recuperar la sesión guardada antes de dibujar la app. No usamos `StrictMode`: en desarrollo monta todo dos veces y en Redux DevTools cada pedido salía duplicado.
- **`src/redux/store.js`:** junta los 7 slices. Se suscribe al store para pasarle el token a `conexion.js` cada vez que cambia.
  - Con **redux-persist**, el slice `usuario` se guarda en `sessionStorage`, pero solo `token`, `sesion` y `perfil`.
  - Así un F5 no te saca de la sesión. Cerrar la pestaña sí la borra.
  - El resto del store no se guarda: se vuelve a pedir al backend.
- **`src/redux/conexion.js`:** un único cliente de axios con la URL del backend y dos interceptores:
  - **Pedido:** agrega `Authorization: Bearer <token>` si hay sesión.
  - **Respuesta:** si el backend responde con error, lo convierte en `new Error(mensajeDelBackend)`. Así `action.error.message` trae el texto real ("Usuario o contraseña incorrectos") y los thunks no necesitan `try/catch`.

## Reglas que seguimos

- **Sin GET después de un POST, PUT o DELETE:** el backend devuelve lo que cambió y el reducer lo agrega (spread), lo reemplaza (`findIndex`) o lo saca (`filter`). Si el cambio toca a otro slice, ese slice escucha la misma acción: al pagar, `usuario` actualiza las millas y `carrito` se vacía con la orden que devolvió el back.
- **No se pide lo que ya está en el store:** `null` quiere decir "todavía no se pidió". Volver al inicio, a una búsqueda ya hecha, a Mis compras, al carrito o al panel no repite el GET; las portadas y las fotos de un vuelo se piden una sola vez. Las excepciones, con su porqué: el vuelo y sus asientos en el detalle (otros compradores ocupan lugares) y la lista de usuarios del admin (la gente se registra sola en cualquier momento). El panel tiene un botón "Actualizar ventas" para traer las ventas nuevas a pedido.
- **Un slice por funcionalidad, no por tabla:** la sesión y los usuarios van juntos.
- **Estados separados por operación:** `loading` para leer y `guardando` para escribir, y en algunos casos un error propio (`errorMapa`).
- **Navegar después de un cambio sin `.then` ni `useEffect`:** el reducer deja el resultado en el store (`sesion`, `ordenConfirmada`, `vueloGuardado`, `registrado`, `pasajesAgregados`). La vista está suscripta, se vuelve a dibujar sola y, si el resultado está, devuelve `<Navigate>` (renderizado condicional). La pantalla de destino borra la marca al montarse (`reiniciarConfirmada`, `reiniciarRegistrado`, `reiniciarGuardado`).
- **Avisos sin que ninguna vista mire el store:** el slice `avisos` escucha los `fulfilled` de las acciones que cambian algo y agrega el aviso. Ninguna vista despacha avisos.
- **Datos con su dueño:** el store guarda a qué pedido pertenece cada dato. Por ejemplo `fotosVuelo = { vueloId, lista }` y `resultadoBusqueda.consulta`. La vista solo los usa si son de la pantalla actual, así nunca muestra los de otra.
- **Formularios que se vacían solos:** el padre les cambia la `key` cuando el backend confirma el alta. Si el backend rechaza, el formulario conserva lo escrito.
- **Lo que solo le importa a una pantalla queda en `useState`:** filtros, pestaña elegida, qué fila se está editando, el formulario que se está escribiendo.
- **Ningún componente toca `localStorage` ni `sessionStorage`:** la sesión la guarda y la recupera redux-persist.

## Los slices

### `catalogo`

Datos fijos que usan muchas pantallas: aeropuertos, categorías y clases.

- **Thunks:** `fetchAeropuertos`, `fetchCategorias`, `fetchClases`.
- **Estado:** `aeropuertos`, `categorias`, `clases`, `error`.
- **Quién lo usa:** `App` los pide una sola vez al abrir; las vistas solo los leen.

### `vuelos`

Todo lo que es de un vuelo: inicio, búsqueda, detalle y panel del administrador.

- **Lecturas:**
  - `fetchVuelosDestacados` y `fetchPortadas` (inicio).
  - `fetchBusqueda` (ida, o ida y vuelta).
  - `fetchVuelo`, `fetchFotosVuelo`, `fetchDescuentosVuelo` y `fetchMapaAsientos` (detalle).
  - `fetchResumenPanel` y `fetchVuelosPanel` (panel).
- **Escrituras:**
  - Vuelo: `crearVuelo`, `editarVuelo`, `cambiarEstadoVuelo`.
  - Fotos: `subirFoto`, `eliminarFoto`.
  - Descuentos: `crearDescuento`, `alternarDescuento`, `eliminarDescuento`.
  - Clases del vuelo: `crearDisponibilidad`, `editarDisponibilidad`, `eliminarDisponibilidad`.
- **Estado:** `vuelosDestacados`, `portadas`, `resultadoBusqueda`, `vueloActual`, `fotosVuelo`, `descuentosVuelo`, `mapaAsientos`, `errorMapa`, `vuelosPanel`, `resumenPanel`, `vueloGuardado`, `loading`, `guardando`, `error`.
- **Acción:** `reiniciarGuardado`.
- **Cuidado:**
  - Al eliminar un vuelo desde el panel, el reducer lo saca de la lista y descuenta sus asientos del resumen, sin volver a pedir nada.
  - Al cambiar las clases de un vuelo, `actualizarFilaDelPanel` reemplaza su fila del panel y corrige los asientos del resumen.
  - Al crear un vuelo, queda como `vueloActual` (la pantalla de gestión no lo pide) y el resumen suma uno. Como el back ordena por id, el vuelo nuevo se agrega al final de la última página del panel, sin volver a pedirla.

### `carrito`

Los pasajes que el comprador va a pagar.

- **Thunks:** `fetchCarrito`, `fetchVuelosDelCarrito`, `agregarPasajes`, `cambiarCantidad`, `eliminarItem`. Las tres que cambian el carrito devuelven el carrito completo, que reemplaza al del store. `agregarPasajes` recibe `{ pasajes, aviso }`: el texto del aviso vuelve junto con el carrito para que lo muestre el slice `avisos`.
- **Estado:** `carrito`, `vuelosDelCarrito`, `pasajesAgregados`, `loading`, `guardando`, `error`.
- **Acción:** `reiniciarAgregado`.
- **Escucha a otros slices:**
  - `confirmarCompra.fulfilled` (de `ordenes`): el carrito queda vacío y las millas disponibles se actualizan con la orden.
  - `cancelarOrden.fulfilled` (de `ordenes`): vuelven las millas usadas y se descuentan las ganadas.
  - `logout` y `vencerSesion` (de `usuario`): no queda el carrito del usuario anterior.
- **El contador del navbar** se calcula con el carrito del store.

### `ordenes`

Las compras del comprador y el pago.

- **Thunks:** `fetchOrdenes`, `fetchOrden`, `confirmarCompra` (el POST del pago), `cancelarOrden`.
- **Thunks:** también `descargarPdf`, que guarda en `pdf` la dirección local del archivo (`{ id, url }`). El botón pasa a ser un enlace "Guardar PDF".
- **Estado:** `ordenes`, `ordenActual`, `ordenConfirmada`, `pdf`, `descargandoPdf`, `loading`, `guardando`, `error`.
- **Acción:** `reiniciarConfirmada`.
- **Cómo funciona:**
  - Al pagar, la orden que devuelve el backend queda en `ordenActual` y, si la lista ya estaba cargada, se agrega primera. La pantalla de compra exitosa la lee de ahí, sin pedirla.
  - El detalle de una compra la busca en `ordenActual` o en la lista; solo la pide si no está (por ejemplo, con F5).
  - Cancelar reemplaza la orden en la lista y en el detalle.

### `usuario`

Sesión y cuentas juntas.

- **Thunks:** `login`, `logout`, `registrarUsuario`, `registrarAdministrador`, `fetchPerfil`, `editarPerfil`, `fetchUsuarios`, `cambiarRol`.
- **Estado:** `token`, `sesion`, `perfil`, `usuarios`, `registrado`, `administradoresCreados`, `sesionVencida`, `loading`, `guardando`, `error`.
  - `sesion` es el id, usuario, rol y vencimiento, leídos del JWT.
- **Acciones:** `reiniciarError`, `reiniciarRegistrado`, `vencerSesion`.
- **Escucha a `ordenes`:** con `confirmarCompra.fulfilled` y `cancelarOrden.fulfilled` actualiza `perfil.millas` con la misma cuenta que hace el back (`millasUsadas` y `millasGanadas` vienen en la orden). No se vuelve a pedir el perfil.
- **Cómo funciona:**
  - Con sesión iniciada, `App` pide el perfil y, si es comprador, el carrito, solo si todavía no están en el store.
  - Después de registrarse se va al login con el usuario ya escrito (el back no devuelve token al registrar).
  - Un `setTimeout` en `App` despacha `vencerSesion` cuando vence el token, aunque haya vencido mientras la pestaña estaba cerrada. `vencerSesion` deja `sesionVencida` en verdadero y el login muestra el aviso.
  - Se guarda en `sessionStorage` (redux-persist): `token`, `sesion` y `perfil`.
  - `RutaProtegida` lee la `sesion` para dejar pasar o mandar al login.

### `embarque`

Validación del pase de embarque por el administrador.

- **Thunks:** `fetchPase` (buscar por código), `embarcarPasajero`.
- **Estado:** `pase`, `loading`, `error`.
- **Acción:** `limpiarPase`.

### `avisos`

Los mensajes flotantes de éxito. No llama al backend.

- **Acción:** `cerrarAviso(id)` (sincrónica: no va al back, por eso está en `reducers`).
- **Estado:** `lista`, `ultimoId`.
- **Cómo funciona:** en `extraReducers` escucha los `fulfilled` de otros slices (cancelar una compra, guardar el perfil, cambiar un rol, editar un vuelo, sus clases, descuentos y fotos, agregar pasajes) y agrega el aviso. El componente `Avisos` los lee del store y cada uno despacha `cerrarAviso` solo a los 6 segundos o al tocar la cruz.
