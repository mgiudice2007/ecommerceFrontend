import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import GaleriaFotos from '../components/GaleriaFotos'
import Cargando from '../components/comunes/Cargando'
import Mensaje from '../components/comunes/Mensaje'
import AccionesCompra from '../components/detalle/AccionesCompra'
import AvisoVistaAdmin from '../components/detalle/AvisoVistaAdmin'
import ElegirAsientos from '../components/detalle/ElegirAsientos'
import Itinerario from '../components/detalle/Itinerario'
import ListaClases from '../components/detalle/ListaClases'
import PanelCompra from '../components/detalle/PanelCompra'
import PortadaVuelo from '../components/detalle/PortadaVuelo'
import ResumenSeleccion from '../components/detalle/ResumenSeleccion'
import { agregarPasajes, reiniciarAgregado } from '../redux/carritoSlice'
import { fetchFotosVuelo, fetchMapaAsientos, fetchVuelo } from '../redux/vuelosSlice'
import { leerPasajeros, textoPasajeros } from '../utils/pasajeros'
import { urlParaElegirVuelta, urlTrasLogin } from '../utils/viaje'
import { motivoSinVenta } from '../utils/vuelos'
import './DetalleVuelo.css'

function DetalleVuelo() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const sesion = useSelector((state) => state.usuario.sesion)
  const estaLogueado = sesion !== null
  const esComprador = sesion?.rol === 'COMPRADOR'
  const esAdmin = sesion?.rol === 'ADMIN'
  const dispatch = useDispatch()
  const { clases } = useSelector((state) => state.catalogo)
  const { vueloActual, fotosVuelo, mapaAsientos, errorMapa, error } = useSelector((state) => state.vuelos)
  const { carrito, pasajesAgregados, guardando: agregando, error: errorAlAgregar } = useSelector((state) => state.carrito)

  // El store guarda el último vuelo que se pidió: solo sirve si es el de esta página
  const vuelo = vueloActual?.id === Number(id) ? vueloActual : null
  const fotos = fotosVuelo.vueloId === Number(id) ? fotosVuelo.lista : []

  const [claseElegidaId, setClaseElegidaId] = useState(null)
  const [pasajeros, setPasajeros] = useState(leerPasajeros(searchParams))
  const [claseInicial] = useState(searchParams.get('clase'))
  const [asientos, setAsientos] = useState(searchParams.get('asientos') ? searchParams.get('asientos').split(',') : [])
  // Si después de agregar hay que seguir con el vuelo de vuelta
  const [seguirConVuelta, setSeguirConVuelta] = useState(false)

  // El vuelo se pide cada vez que se abre: otros compradores pueden haber ocupado lugares
  useEffect(() => {
    dispatch(reiniciarAgregado())
    dispatch(fetchVuelo(id))
  }, [id, dispatch])

  // Las fotos no cambian mientras se compra: se piden solo si las del store son de otro vuelo
  const fotosDeId = fotosVuelo.vueloId
  useEffect(() => {
    if (fotosDeId !== Number(id)) {
      dispatch(fetchFotosVuelo(Number(id)))
    }
  }, [fotosDeId, id, dispatch])

  // La clase elegida es la que tocó el usuario; si no tocó ninguna, la de la URL o la primera con lugar
  const disponibilidades = vuelo?.disponibilidades ?? []
  const claseDeLaUrl = disponibilidades.find((d) => String(d.id) === claseInicial && d.hayStock)
  const elegida =
    disponibilidades.find((d) => d.id === claseElegidaId) ?? claseDeLaUrl ?? disponibilidades.find((d) => d.hayStock) ?? null

  const elegidaId = elegida?.id

  useEffect(() => {
    if (elegidaId) {
      dispatch(fetchMapaAsientos(elegidaId))
    }
  }, [elegidaId, dispatch])

  // Cuando el back confirma los pasajes de la ida, se sigue a la búsqueda de la vuelta (el aviso lo pone el slice de avisos)
  if (pasajesAgregados && seguirConVuelta) {
    return <Navigate to={urlParaElegirVuelta(searchParams, pasajeros)} />
  }

  if (error && !vuelo) {
    return (
      <div className="contenedor pagina">
        <Mensaje>{error}</Mensaje>
        <Link to="/">← Volver al inicio</Link>
      </div>
    )
  }

  if (!vuelo) {
    return <Cargando pagina texto="Cargando vuelo…" />
  }

  const sinVenta = motivoSinVenta(vuelo)
  const mapaDeLaClase = elegida && mapaAsientos.disponibilidadId === elegida.id
  // Los asientos que ya están en el carrito para esta clase se ven ocupados: no se pueden elegir dos veces
  const enElCarrito = (carrito?.items ?? []).filter((item) => item.disponibilidadId === elegida?.id).flatMap((item) => item.asientos)
  const mapa = mapaDeLaClase ? { ...mapaAsientos.datos, ocupados: [...mapaAsientos.datos.ocupados, ...enElCarrito] } : null
  const faltanAsientos = pasajeros.adultos + pasajeros.ninos - asientos.length
  const agregado = pasajesAgregados && !seguirConVuelta
  const eligiendoIda = searchParams.get('viaje') === 'idavuelta' && searchParams.get('tramo') === 'ida'

  const elegirClase = (disponibilidad) => {
    setClaseElegidaId(disponibilidad.id)
    setAsientos([])
    dispatch(reiniciarAgregado())
  }

  const cambiarPasajeros = (nuevos) => {
    setPasajeros(nuevos)
    setAsientos(asientos.slice(0, nuevos.adultos + nuevos.ninos))
    dispatch(reiniciarAgregado())
  }

  const cambiarAsientos = (nuevos) => {
    setAsientos(nuevos)
    dispatch(reiniciarAgregado())
  }

  const agregarAlCarrito = (irAVuelta = false) => {
    if (!estaLogueado) {
      const desde = urlTrasLogin(location.pathname, searchParams, pasajeros, elegida?.id, asientos)
      navigate('/login', { state: { desde } })
      return
    }

    setSeguirConVuelta(irAVuelta)
    // El texto del aviso viaja con la acción: el slice de avisos lo muestra cuando el back confirma
    const aviso = irAVuelta
      ? 'Tu vuelo de ida ya está en el carrito. Ahora elegí el vuelo de vuelta.'
      : `Agregaste ${textoPasajeros(pasajeros)} en ${elegida.claseNombre} al carrito (asientos ${asientos.join(', ')}).`
    dispatch(agregarPasajes({ pasajes: { disponibilidadId: elegida.id, ...pasajeros, asientos }, aviso }))
  }

  const agregarOtros = () => {
    setAsientos([])
    dispatch(reiniciarAgregado())
  }

  return (
    <>
      {esAdmin && <AvisoVistaAdmin vueloId={vuelo.id} />}

      <PortadaVuelo vuelo={vuelo} imagen={fotos[0]?.imagen} />

      <div className="contenedor detalle-cuerpo">
        <div className="detalle-layout">
          <div className="detalle-principal">
            <Itinerario vuelo={vuelo} />

            <ListaClases
              disponibilidades={vuelo.disponibilidades}
              clases={clases}
              elegida={elegida}
              onElegir={elegirClase}
            />

            {!sinVenta && elegida && (
              <ElegirAsientos
                clase={elegida}
                pasajeros={pasajeros}
                asientos={asientos}
                mapa={mapa}
                error={mapaDeLaClase ? '' : (errorMapa ?? '')}
                ocupado={agregando}
                onCambio={cambiarAsientos}
              />
            )}

            {fotos.length > 1 && (
              <section>
                <h2 className="detalle-subtitulo">Conocé {vuelo.destinoCiudad}</h2>
                <GaleriaFotos fotos={fotos} destinoIata={vuelo.destinoIata} destinoCiudad={vuelo.destinoCiudad} />
              </section>
            )}
          </div>

          <PanelCompra motivoSinVenta={sinVenta} hayClase={elegida !== null}>
            <ResumenSeleccion clase={elegida} pasajeros={pasajeros} onCambiarPasajeros={cambiarPasajeros} />

            {/* El aviso de que se agregó sale flotante; el error queda acá, a la vista hasta que se corrija */}
            {errorAlAgregar && <Mensaje>{errorAlAgregar}</Mensaje>}

            <AccionesCompra
              agregado={agregado}
              estaLogueado={estaLogueado}
              esComprador={esComprador}
              agregando={agregando}
              faltanAsientos={faltanAsientos}
              eligiendoIda={eligiendoIda}
              onAgregar={agregarAlCarrito}
              onAgregarOtros={agregarOtros}
            />
          </PanelCompra>
        </div>
      </div>
    </>
  )
}

export default DetalleVuelo
