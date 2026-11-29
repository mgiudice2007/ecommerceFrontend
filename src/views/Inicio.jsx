import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Buscador from '../components/Buscador'
import Cargando from '../components/comunes/Cargando'
import Mensaje from '../components/comunes/Mensaje'
import AtajosBusqueda from '../components/inicio/AtajosBusqueda'
import Beneficios from '../components/inicio/Beneficios'
import Hero from '../components/inicio/Hero'
import LlamadoRegistro from '../components/inicio/LlamadoRegistro'
import SeccionDestinos from '../components/inicio/SeccionDestinos'
import SeccionMundo from '../components/inicio/SeccionMundo'
import TableroPartidas from '../components/inicio/TableroPartidas'
import { usePortadas } from '../hooks/usePortadas'
import { fetchVuelosDestacados } from '../redux/vuelosSlice'
import { argentinaDe, ATAJOS, destinosMostrados, mundoDe, ofertasDe, REGIONES } from '../utils/destinos'
import './Inicio.css'

function Inicio() {
  const dispatch = useDispatch()
  const estaLogueado = useSelector((state) => state.usuario.sesion) !== null
  const { aeropuertos } = useSelector((state) => state.catalogo)
  const { vuelosDestacados, loading, error } = useSelector((state) => state.vuelos)
  const vuelos = vuelosDestacados ?? []

  const [region, setRegion] = useState(REGIONES[0].categoria)

  // Los vuelos y sus portadas se piden una sola vez: volver al inicio no los pide de nuevo
  useEffect(() => {
    if (!vuelosDestacados) {
      dispatch(fetchVuelosDestacados())
    }
  }, [vuelosDestacados, dispatch])

  const portadas = usePortadas(destinosMostrados(vuelos).map((vuelo) => vuelo.id))

  const paisDe = (iata) => aeropuertos.find((a) => a.codigoIata === iata)?.pais

  const ofertas = ofertasDe(vuelos)
  const argentina = argentinaDe(vuelos)

  return (
    <>
      <Hero />

      <div className="contenedor inicio-buscador">
        <Buscador aeropuertos={aeropuertos} />
        <AtajosBusqueda atajos={ATAJOS} />
      </div>

      <Beneficios />

      {error && (
        <div className="contenedor">
          <Mensaje>{error}</Mensaje>
        </div>
      )}
      {loading && vuelos.length === 0 && <Cargando texto="Cargando vuelos…" className="contenedor" />}

      {vuelos.length > 0 && <TableroPartidas vuelos={vuelos} />}

      {ofertas.length > 0 && (
        <SeccionDestinos
          sobretitulo="Ofertas por tiempo limitado"
          titulo="Promociones imperdibles"
          vuelos={ofertas}
          paisDe={paisDe}
          portadas={portadas}
        />
      )}

      {argentina.length > 0 && (
        <SeccionDestinos
          sobretitulo="Viajá por el país"
          titulo="Destinos en Argentina"
          vuelos={argentina}
          paisDe={paisDe}
          portadas={portadas}
        />
      )}

      {vuelos.length > 0 && (
        <SeccionMundo
          regiones={REGIONES}
          region={region}
          onCambiarRegion={setRegion}
          vuelos={mundoDe(vuelos, region)}
          paisDe={paisDe}
          portadas={portadas}
        />
      )}

      {!estaLogueado && <LlamadoRegistro />}
    </>
  )
}

export default Inicio
