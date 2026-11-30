import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

// Al cambiar de página, vuelve arriba
function VolverArriba() {
  const { pathname } = useLocation()
  const tope = useRef(null)

  useEffect(() => {
    tope.current.scrollIntoView()
  }, [pathname])

  return <span ref={tope} />
}

export default VolverArriba
