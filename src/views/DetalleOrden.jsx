import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import Confirmacion from '../components/Confirmacion'
import Cargando from '../components/comunes/Cargando'
import Mensaje from '../components/comunes/Mensaje'
import Boleto from '../components/ordenes/Boleto'
import BotonPdf from '../components/ordenes/BotonPdf'
import EncabezadoOrden from '../components/ordenes/EncabezadoOrden'
import { cancelarOrden, descargarPdf, fetchOrden } from '../redux/ordenesSlice'
import { textoCancelacion } from '../utils/ordenes'
import './DetalleOrden.css'

function DetalleOrden() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const { ordenes, ordenActual, guardando: cancelando, error, pdf, descargandoPdf } = useSelector(
    (state) => state.ordenes,
  )

  // La orden se busca primero en el store (la última que se abrió o la lista de Mis compras); solo si no está
  // (por ejemplo, con F5 en esta página) se le pide al back
  const orden =
    (ordenActual?.id === Number(id) ? ordenActual : null) ?? ordenes?.find((o) => o.id === Number(id)) ?? null
  const [preguntando, setPreguntando] = useState(false)

  useEffect(() => {
    if (!orden) {
      dispatch(fetchOrden(id))
    }
  }, [id, orden, dispatch])

  if (error && !orden) {
    return (
      <div className="contenedor pagina">
        <Mensaje>{error}</Mensaje>
        <Link to="/mis-compras">← Volver a mis compras</Link>
      </div>
    )
  }

  if (!orden) {
    return <Cargando pagina texto="Cargando compra…" />
  }

  const cancelada = orden.estado === 'CANCELADA'

  const cancelar = () => {
    setPreguntando(false)
    dispatch(cancelarOrden(orden.id))
  }

  return (
    <div className="contenedor pagina orden">
      <EncabezadoOrden orden={orden} />

      {error && <Mensaje>{error}</Mensaje>}
      {cancelada && <Mensaje>Esta compra está cancelada: los asientos se devolvieron al vuelo.</Mensaje>}

      <Boleto orden={orden} />

      <div className="orden-acciones">
        <Link to="/mis-compras" className="boton boton-primario">
          Ver mis compras
        </Link>
        <Link to="/" className="boton boton-secundario">
          Volver al inicio
        </Link>
        <BotonPdf
          ordenId={orden.id}
          url={pdf?.id === orden.id ? pdf.url : null}
          descargando={descargandoPdf}
          onDescargar={() => dispatch(descargarPdf(orden.id))}
        />
        {orden.sePuedeCancelar && (
          <button className="boton boton-peligro" onClick={() => setPreguntando(true)} disabled={cancelando}>
            {cancelando ? 'Cancelando…' : 'Cancelar compra'}
          </button>
        )}
      </div>
      {!cancelada && <p className="texto-suave orden-cancelacion">{textoCancelacion(orden)}</p>}

      {preguntando && (
        <Confirmacion
          titulo={`¿Cancelar la compra #${orden.id}?`}
          mensaje="Se liberan los asientos y no se puede deshacer."
          textoConfirmar="Sí, cancelar compra"
          peligro
          onConfirmar={cancelar}
          onCancelar={() => setPreguntando(false)}
        />
      )}
    </div>
  )
}

export default DetalleOrden
