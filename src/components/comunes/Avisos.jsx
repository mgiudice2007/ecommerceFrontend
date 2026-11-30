import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { cerrarAviso } from '../../redux/avisosSlice'
import './Avisos.css'

const SEGUNDOS_VISIBLE = 6
// Los errores quedan más tiempo, para que se alcancen a leer
const SEGUNDOS_VISIBLE_ERROR = 10

// Cada aviso se cierra solo a los pocos segundos, o antes si se toca la cruz
function Aviso({ aviso }) {
  const dispatch = useDispatch()
  const cerrar = () => dispatch(cerrarAviso(aviso.id))
  const segundos = aviso.error ? SEGUNDOS_VISIBLE_ERROR : SEGUNDOS_VISIBLE

  useEffect(() => {
    const timer = setTimeout(() => dispatch(cerrarAviso(aviso.id)), segundos * 1000)
    return () => clearTimeout(timer)
  }, [aviso.id, segundos, dispatch])

  return (
    <div className={`aviso ${aviso.error ? 'aviso-error' : ''}`.trim()} role={aviso.error ? 'alert' : 'status'}>
      <span className="aviso-icono" aria-hidden="true">
        {aviso.error ? (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3 2 20h20L12 3z" />
            <path d="M12 10v4M12 17h.01" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z" />
            <path d="M16 9a3 3 0 0 1 0 6M19 6a7 7 0 0 1 0 12" />
          </svg>
        )}
      </span>
      <div className="aviso-texto">
        <small>{aviso.error ? 'Atención' : 'Anuncio BCA'}</small>
        <p>{aviso.texto}</p>
        {/* Si el aviso lleva un enlace, al tocarlo se va y el aviso se cierra */}
        {aviso.enlace && (
          <Link to={aviso.enlace.a} className="aviso-enlace" onClick={cerrar}>
            {aviso.enlace.texto} →
          </Link>
        )}
      </div>
      <button type="button" className="aviso-cerrar" onClick={cerrar} aria-label="Cerrar aviso">
        ×
      </button>
      {/* Barra que se vacia en el mismo tiempo en que el aviso se cierra solo */}
      <span className="aviso-tiempo" style={{ animationDuration: `${segundos}s` }} aria-hidden="true" />
    </div>
  )
}

// Los avisos los agrega el slice `avisos` cuando el back confirma un cambio: acá solo se leen del store
function Avisos() {
  const avisos = useSelector((state) => state.avisos.lista)

  return (
    <div className="avisos" aria-live="polite">
      {avisos.map((aviso) => (
        <Aviso key={aviso.id} aviso={aviso} />
      ))}
    </div>
  )
}

export default Avisos
