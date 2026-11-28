import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import ItemCarrito from '../components/ItemCarrito'
import EncabezadoPagina from '../components/EncabezadoPagina'
import ResumenCompra from '../components/carrito/ResumenCompra'
import ValijaVacia from '../components/carrito/ValijaVacia'
import Cargando from '../components/comunes/Cargando'
import Mensaje from '../components/comunes/Mensaje'
import PasosCompra from '../components/pago/PasosCompra'
import { usePortadas } from '../hooks/usePortadas'
import { cambiarCantidad, eliminarItem, fetchVuelosDelCarrito } from '../redux/carritoSlice'
import { fetchVuelosDestacados } from '../redux/vuelosSlice'
import { calcularMillas, textoCantidadPasajes, vuelosSinAdulto } from '../utils/carrito'
import { ofertasDe } from '../utils/destinos'
import './Carrito.css'

function Carrito() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { carrito, vuelosDelCarrito, guardando, error } = useSelector((state) => state.carrito)
  const { vuelosDestacados } = useSelector((state) => state.vuelos)
  const carritoVacio = carrito?.items.length === 0
  // Con el carrito vacio se sugieren tres destinos en oferta
  const sugeridos = carritoVacio ? ofertasDe(vuelosDestacados).slice(0, 3) : []
  const portadas = usePortadas([
    ...(carrito?.items ?? []).map((item) => item.vueloId),
    ...sugeridos.map((vuelo) => vuelo.id),
  ])

  // El carrito lo pide App al iniciar sesión y cada cambio (agregar, sumar, eliminar, pagar) lo reemplaza con la
  // respuesta del back: acá solo se lee del store
  useEffect(() => {
    if (carritoVacio && vuelosDestacados.length === 0) {
      dispatch(fetchVuelosDestacados())
    }
  }, [carritoVacio, vuelosDestacados.length, dispatch])

  // Se piden solo los vuelos que todavía no están en el store
  const vueloIdsFaltantes = (carrito?.items ?? [])
    .map((item) => item.vueloId)
    .filter((vueloId) => !(vueloId in vuelosDelCarrito))
  const faltantes = [...new Set(vueloIdsFaltantes)].join(',')

  useEffect(() => {
    if (faltantes) {
      dispatch(fetchVuelosDelCarrito(faltantes.split(',').map(Number)))
    }
  }, [faltantes, dispatch])

  if (!carrito) {
    return (
      <div className="contenedor pagina">
        {error ? <Mensaje>{error}</Mensaje> : <Cargando texto="Cargando carrito…" />}
      </div>
    )
  }

  const calculo = calcularMillas(carrito, false, '')
  const sinAdulto = vuelosSinAdulto(carrito.items)
  const cantidadPasajes = carrito.items.reduce((total, item) => total + item.cantidad, 0)

  return (
    <>
      <EncabezadoPagina titulo="Mi carrito" subtitulo={textoCantidadPasajes(cantidadPasajes)} />

      <div className="contenedor sobre-encabezado">
        {error && <Mensaje>{error}</Mensaje>}

        {carrito.items.length === 0 ? (
          <ValijaVacia sugeridos={sugeridos} portadas={portadas} />
        ) : (
          <>
            <PasosCompra actual={0} />
            <div className="carrito-layout">
              <div className="carrito-items">
                {carrito.items.map((item) => (
                  <ItemCarrito
                    key={item.id}
                    item={item}
                    vuelo={vuelosDelCarrito[item.vueloId]}
                    imagen={portadas[item.vueloId]}
                    onCambiarCantidad={(pasaje, cantidad) => dispatch(cambiarCantidad({ itemId: pasaje.id, cantidad }))}
                    onEliminar={(pasaje) => dispatch(eliminarItem(pasaje.id))}
                    ocupado={guardando}
                  />
                ))}
              </div>

              <ResumenCompra
                items={carrito.items}
                calculo={calculo}
                aclaracion="Los precios ya incluyen los descuentos vigentes. En el próximo paso elegís cómo pagar."
                sinAdulto={sinAdulto}
                procesando={false}
                bloqueado={guardando || sinAdulto.length > 0}
                textoBoton="Continuar al pago"
                enlace={{ to: '/', texto: 'Seguir buscando vuelos' }}
                onConfirmar={() => navigate('/checkout')}
              />
            </div>
          </>
        )}
      </div>
    </>
  )
}

export default Carrito
